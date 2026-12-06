from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.apps import apps


class Command(BaseCommand):
    help = "Create two local-only TTMM demo investor accounts for testing."

    DEMO_USERS = [
        ("ttmm_demo_1", "TTMMdemo#2026A", "Demo Investor One"),
        ("ttmm_demo_2", "TTMMdemo#2026B", "Demo Investor Two"),
    ]

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo accounts can only be created when DEBUG=True. Do not enable DEBUG on a public deployment.")

        User = get_user_model()
        Investor = apps.get_model("ttmm_26", "Investor")
        for username, password, investor_name in self.DEMO_USERS:
            user, created = User.objects.get_or_create(username=username)
            user.set_password(password)
            user.is_active = True
            user.save()
            Investor.objects.update_or_create(
                user=user,
                defaults={"name": investor_name},
            )
            status = "created" if created else "reset"
            self.stdout.write(self.style.SUCCESS(f"{status}: {username} / {password}"))

        self.stdout.write(self.style.WARNING("Local testing only. Remove these demo users before any public deployment."))
