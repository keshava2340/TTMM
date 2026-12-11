
from django.db import models
from django.db.models import Sum, Max, Min, Avg, Count
from django.contrib.auth import get_user_model
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.utils import timezone
from django.core.validators import MinValueValidator
from django.db import transaction

User = get_user_model()


def upload_image(instance, filename):
    ext = filename.split(".")[-1]
    filename = "%s-%s.%s" % (instance.__class__.__name__, instance.id, ext)
    return "/".join([filename])


def upload_ppt(instance, filename):
    ext = filename.split(".")[-1]
    filename = "acco-%s.%s" % (instance.id, ext)
    return "/".join([filename])


class Investor(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="ttmm_26_investor"
    )

    name = models.CharField(max_length=300)
    image = models.FileField(upload_to=upload_image, blank=True, null=True)

    def __str__(self):
        return self.name

    @property
    def total_funding(self):
        total = self.funding_set.aggregate(
            Sum("funding")
        )["funding__sum"]

        return total or 0

@property
def total_funding(self):
    total = self.funding_set.aggregate(
        Sum("funding")
    )["funding__sum"]

    return total if total else 0


day_choices = (
    (1, "Day 1"),
    (2, "Day 2"),
)


class Startup(models.Model):

    STATUS_CHOICES = (
        ("REGISTERED", "Registered"),
        ("ON_STAGE", "On Stage"),
        ("COMPLETED", "Completed"),
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="REGISTERED"
    )

    name = models.CharField(max_length=300)

    target_amount = models.IntegerField(
        choices=[
            (24, "24 Lakhs"),
            (35, "35 Lakhs"),
        ],
        default=35
    )

    day = models.IntegerField(choices=day_choices)
    image = models.FileField(upload_to=upload_image, blank=True)
    ppt = models.FileField(upload_to=upload_ppt, blank=True)
    bid_overview = models.TextField(blank=True, max_length=512)

    @property
    def total_bid(self):
        total = Funding.objects.filter(startup=self).aggregate(Sum("funding"))[
            "funding__sum"
        ]
        return total if total else 0

    @property
    def is_funded(self):
        return self.total_bid >= self.target_amount

    def __str__(self):
        return self.name


choices = (
    (0, "none"),
    (1, "bidding"),
    (2, "after_bidding"),
)


class PortalControlManager(models.Manager):
    _ttmm = None
    _total_bid = None

    def get_ttmm(self):
        if self._ttmm is None:
            self._ttmm = self.get(control_name="ttmm")
        return self._ttmm

    def get_total_bid(self):
        if self._total_bid is None:
            curr_startup = self.get_ttmm().current_startup
            self._total_bid = curr_startup.total_bid if curr_startup else None
        return self._total_bid


class PortalControl(models.Model):
    control_name = models.CharField(null=True, blank=True, max_length=30)
    day = models.IntegerField(choices=day_choices)
    current_scene = models.IntegerField(choices=choices)
    current_startup = models.ForeignKey(
        Startup, on_delete=models.RESTRICT, null=True, blank=True
    )
    allow_bids = models.BooleanField(default=False)
    force_reload = models.BooleanField(default=False)
    required_bidding_amount = models.IntegerField(default=35)

    objects = PortalControlManager()

    __str__ = lambda self: self.control_name


@receiver(pre_save, sender=PortalControl, dispatch_uid="portal_control_pre_save_26")
def pre_save_portal_control(sender, instance, **kwargs):
    if instance.control_name == "ttmm":
        if instance.current_scene != 1:
            instance.allow_bids = True




@receiver(post_save, sender=PortalControl, dispatch_uid="portal_control_changed_26")
def portal_control_changed(sender, instance, created, **kwargs):
    if not created:
        if instance.control_name == "ttmm":
            sender.objects._ttmm = instance
            sender.objects._total_bid = (
                instance.current_startup.total_bid if instance.current_startup else None
            )

@receiver(
    post_save,
    sender=Startup,
    dispatch_uid="startup_controls_active_portal_26"
)
def sync_startup_with_portal(sender, instance, **kwargs):

    with transaction.atomic():

        portal = PortalControl.objects.filter(
            control_name="ttmm"
        ).first()

        if portal is None:
            return

        # If a startup becomes ON_STAGE,
        # automatically make it the active startup.
        if instance.status == "ON_STAGE":

            # Only one startup can be ON_STAGE.
            Startup.objects.filter(
                status="ON_STAGE"
            ).exclude(
                pk=instance.pk
            ).update(
                status="COMPLETED"
            )

            # Update the selected startup.
            PortalControl.objects.filter(
                control_name="ttmm"
            ).update(
                current_startup_id=instance.pk
            )

        # If the selected startup is no longer ON_STAGE,
        # select another ON_STAGE startup if one exists.
        elif portal.current_startup_id == instance.pk:

            next_startup = Startup.objects.filter(
                status="ON_STAGE"
            ).exclude(
                pk=instance.pk
            ).first()

            PortalControl.objects.filter(
                control_name="ttmm"
            ).update(
                current_startup_id=(
                    next_startup.pk if next_startup else None
                )
            )

        # Clear cached PortalControl data.
        PortalControl.objects._ttmm = None
        PortalControl.objects._total_bid = None
class FundingManager(models.Manager):
    _funded_investors = None

    def get_funded_investors(self):
        if self._funded_investors is None:
            portal_control = PortalControl.objects.get_ttmm()
            if portal_control.current_startup is not None:
                fundings = self.filter(startup=portal_control.current_startup)
                self._funded_investors = fundings.values_list("investor", flat=True)
        return self._funded_investors


class Funding(models.Model):
    investor = models.ForeignKey(Investor, on_delete=models.CASCADE)
    startup = models.ForeignKey(Startup, on_delete=models.CASCADE)
    funding = models.IntegerField(blank=True, default=0)
    final_submit = models.BooleanField(blank=True, default=False)

    objects = FundingManager()

    __str__ = lambda self: f"{self.investor.name} -> {self.startup.name}"


class BidHistory(models.Model):
    """Track every bid change with timestamp and context"""

    ACTION_CHOICES = [
        ("CREATE", "Initial Bid"),
        ("UPDATE", "Bid Updated"),
        ("INCREASE", "Bid Increased"),
        ("DECREASE", "Bid Decreased"),
        ("WITHDRAW", "Bid Withdrawn"),
        ("FINAL", "Final Submit"),
    ]

    investor = models.ForeignKey(Investor, on_delete=models.CASCADE, related_name="bid_history")
    startup = models.ForeignKey(Startup, on_delete=models.CASCADE, related_name="bid_history")
    funding = models.ForeignKey(Funding, on_delete=models.CASCADE, related_name="history")

    previous_amount = models.IntegerField(default=0)
    new_amount = models.IntegerField(validators=[MinValueValidator(0)])
    amount_change = models.IntegerField(default=0)
    action = models.CharField(max_length=10, choices=ACTION_CHOICES)

    timestamp = models.DateTimeField(auto_now_add=True)
    session_id = models.CharField(max_length=100, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)

    portal_scene = models.IntegerField(choices=choices, null=True)
    total_startup_bids_at_time = models.IntegerField(default=0)
    investor_rank_at_time = models.IntegerField(null=True)

    class Meta:
        ordering = ["-timestamp"]
        indexes = [
            models.Index(fields=["investor", "startup", "-timestamp"]),
            models.Index(fields=["startup", "-timestamp"]),
            models.Index(fields=["-timestamp"]),
        ]

    def __str__(self):
        return f"{self.investor.name} -> {self.startup.name}: {self.get_action_display()} (₹{self.new_amount})"


class BidSession(models.Model):
    """Track bidding sessions for analytics"""

    investor = models.ForeignKey(Investor, on_delete=models.CASCADE, related_name="bid_sessions")
    startup = models.ForeignKey(Startup, on_delete=models.CASCADE, related_name="bid_sessions")

    session_start = models.DateTimeField(auto_now_add=True)
    session_end = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.IntegerField(null=True, blank=True)

    initial_bid = models.IntegerField(default=0)
    final_bid = models.IntegerField(default=0)
    total_bid_changes = models.IntegerField(default=0)
    max_bid_reached = models.IntegerField(default=0)

    page_views = models.IntegerField(default=1)
    time_spent_viewing = models.IntegerField(default=0)
    bid_hesitation_time = models.IntegerField(default=0)

    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-session_start"]
        unique_together = ["investor", "startup", "session_start"]

    def save(self, *args, **kwargs):
        if self.session_end and self.session_start:
            self.duration_seconds = (self.session_end - self.session_start).seconds
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.investor.name} session on {self.startup.name}"


class BidAnalytics(models.Model):
    """Aggregated analytics for startups and investors"""

    startup = models.OneToOneField(Startup, on_delete=models.CASCADE, related_name="analytics")

    total_unique_bidders = models.IntegerField(default=0)
    total_bid_changes = models.IntegerField(default=0)
    average_bid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    median_bid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    highest_single_bid = models.IntegerField(default=0)
    lowest_bid = models.IntegerField(default=0)

    first_bid_time = models.DateTimeField(null=True, blank=True)
    last_bid_time = models.DateTimeField(null=True, blank=True)
    peak_bidding_hour = models.IntegerField(null=True, blank=True)
    average_session_duration = models.IntegerField(default=0)

    total_page_views = models.IntegerField(default=0)
    bounce_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    conversion_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    bid_velocity = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    competitive_intensity = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Analytics for {self.startup.name}"


class InvestorAnalytics(models.Model):
    """Analytics for individual investors"""

    investor = models.OneToOneField(Investor, on_delete=models.CASCADE, related_name="analytics")

    total_startups_viewed = models.IntegerField(default=0)
    total_startups_bid_on = models.IntegerField(default=0)
    total_bid_changes = models.IntegerField(default=0)
    average_bid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount_invested = models.IntegerField(default=0)

    average_time_to_first_bid = models.IntegerField(default=0)
    average_session_duration = models.IntegerField(default=0)
    bid_change_frequency = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    successful_investments = models.IntegerField(default=0)
    investment_success_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    preferred_bid_range_min = models.IntegerField(default=0)
    preferred_bid_range_max = models.IntegerField(default=0)
    most_active_day = models.IntegerField(choices=day_choices, null=True, blank=True)

    risk_profile = models.CharField(
        max_length=20,
        choices=[
            ("CONSERVATIVE", "Conservative"),
            ("MODERATE", "Moderate"),
            ("AGGRESSIVE", "Aggressive"),
        ],
        default="MODERATE"
    )

    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Analytics for {self.investor.name}"


@receiver(post_save, sender=Funding, dispatch_uid="funding_post_save_26")
def funding_post_save(sender, instance, created, **kwargs):
    portal_control = PortalControl.objects.get(control_name="ttmm")

    if instance.startup != portal_control.current_startup:
        return

    fundings = sender.objects.filter(startup=instance.startup)
    sender.objects._funded_investors = fundings.values_list("investor", flat=True)

    PortalControl.objects._total_bid = (
        instance.startup.total_bid if instance.startup is not None else None
    )


@receiver(post_save, sender=Funding, dispatch_uid="create_bid_history_26")
def create_bid_history(sender, instance, created, **kwargs):
    """Create bid history entry whenever funding changes"""

    previous_amount = 0

    if not created:
        last_history = BidHistory.objects.filter(
            investor=instance.investor,
            startup=instance.startup
        ).first()

        if last_history:
            previous_amount = last_history.new_amount

    action = "CREATE" if created else "UPDATE"

    if not created:
        if instance.funding > previous_amount:
            action = "INCREASE"
        elif instance.funding < previous_amount:
            action = "DECREASE"
        elif instance.final_submit:
            action = "FINAL"

    try:
        portal = PortalControl.objects.get(control_name="ttmm")
        current_scene = portal.current_scene
        total_bids = portal.current_startup.total_bid if portal.current_startup else 0
    except Exception:
        current_scene = None
        total_bids = 0

    startup_fundings = Funding.objects.filter(startup=instance.startup).order_by("-funding")
    investor_rank = None

    for i, funding in enumerate(startup_fundings, 1):
        if funding.investor == instance.investor:
            investor_rank = i
            break

    BidHistory.objects.create(
        investor=instance.investor,
        startup=instance.startup,
        funding=instance,
        previous_amount=previous_amount,
        new_amount=instance.funding,
        amount_change=instance.funding - previous_amount,
        action=action,
        portal_scene=current_scene,
        total_startup_bids_at_time=total_bids,
        investor_rank_at_time=investor_rank
    )

    session, created = BidSession.objects.get_or_create(
        investor=instance.investor,
        startup=instance.startup,
        is_active=True,
        defaults={
            "initial_bid": instance.funding,
            "final_bid": instance.funding,
            "max_bid_reached": instance.funding,
        }
    )

    if not created:
        session.final_bid = instance.funding
        session.total_bid_changes += 1
        session.max_bid_reached = max(session.max_bid_reached, instance.funding)

        if instance.final_submit:
            session.session_end = timezone.now()
            session.is_active = False

        session.save()


@receiver(post_save, sender=BidHistory, dispatch_uid="update_analytics_26")
def update_analytics(sender, instance, created, **kwargs):
    """Update analytics when new bid history is created"""

    if not created:
        return

    startup_analytics, created = BidAnalytics.objects.get_or_create(
        startup=instance.startup
    )

    startup_fundings = Funding.objects.filter(startup=instance.startup)
    startup_history = BidHistory.objects.filter(startup=instance.startup)

    startup_analytics.total_unique_bidders = startup_fundings.count()
    startup_analytics.total_bid_changes = startup_history.count()

    if startup_fundings.exists():
        amounts = list(startup_fundings.values_list("funding", flat=True))
        startup_analytics.average_bid_amount = sum(amounts) / len(amounts)
        startup_analytics.highest_single_bid = max(amounts)
        positive_amounts = [amount for amount in amounts if amount > 0]
        startup_analytics.lowest_bid = min(positive_amounts) if positive_amounts else 0

    if startup_history.exists():
        startup_analytics.first_bid_time = startup_history.last().timestamp
        startup_analytics.last_bid_time = startup_history.first().timestamp

    startup_analytics.save()

    investor_analytics, created = InvestorAnalytics.objects.get_or_create(
        investor=instance.investor
    )

    investor_fundings = Funding.objects.filter(investor=instance.investor)
    investor_history = BidHistory.objects.filter(investor=instance.investor)

    investor_analytics.total_startups_bid_on = investor_fundings.count()
    investor_analytics.total_bid_changes = investor_history.count()
    investor_analytics.total_amount_invested = sum(
        investor_fundings.values_list("funding", flat=True)
    )

    if investor_fundings.exists():
        amounts = list(investor_fundings.values_list("funding", flat=True))
        investor_analytics.average_bid_amount = sum(amounts) / len(amounts)
        investor_analytics.preferred_bid_range_min = min(amounts)
        investor_analytics.preferred_bid_range_max = max(amounts)

    successful = sum(
        1
        for funding in investor_fundings.select_related("startup")
        if funding.startup.total_bid >= funding.startup.target_amount
    )

    total = investor_fundings.count()

    investor_analytics.successful_investments = successful
    investor_analytics.investment_success_rate = (
        successful / total * 100 if total > 0 else 0
    )

    investor_analytics.save()
