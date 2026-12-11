from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.http import HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
import csv

from .models import Investor, Startup, Funding, PortalControl
from .permissions import IsAdminUser

User = get_user_model()


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_dashboard(request):
    total_investors = Investor.objects.count()
    total_startups = Startup.objects.count()

    total_funding = Funding.objects.aggregate(
        total=Sum("funding")
    )["total"] or 0

    try:
        portal = PortalControl.objects.get(control_name="ttmm")
        current_startup = (
            portal.current_startup.name
            if portal.current_startup else None
        )
        allow_bids = portal.allow_bids
        current_day = portal.day
        current_scene = portal.current_scene
    except PortalControl.DoesNotExist:
        current_startup = None
        allow_bids = False
        current_day = None
        current_scene = None

    return Response({
        "total_investors": total_investors,
        "total_startups": total_startups,
        "total_funding": total_funding,
        "current_startup": current_startup,
        "allow_bids": allow_bids,
        "current_day": current_day,
        "current_scene": current_scene,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_investors(request):
    if request.method == "GET":
        investors = Investor.objects.select_related("user").all()

        data = []
        for investor in investors:
            data.append({
                "id": investor.id,
                "name": investor.name,
                "username": investor.user.username,
                "image": (
                    request.build_absolute_uri(investor.image.url)
                    if investor.image else None
                ),
                "total_funding": investor.total_funding,
            })

        return Response(data)

    name = request.data.get("name")
    username = request.data.get("username")
    password = request.data.get("password")

    if not name or not username or not password:
        return Response(
            {"error": "Name, username and password are required."},
            status=400
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {"error": "Username already exists."},
            status=400
        )

    user = User.objects.create_user(
        username=username,
        password=password
    )

    investor = Investor.objects.create(
        user=user,
        name=name,
        image=request.FILES.get("image")
    )

    return Response({
        "success": True,
        "id": investor.id,
        "name": investor.name,
    }, status=201)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_investor_detail(request, investor_id):
    try:
        investor = Investor.objects.get(id=investor_id)
    except Investor.DoesNotExist:
        return Response({"error": "Investor not found."}, status=404)

    if request.method == "GET":
        return Response({
            "id": investor.id,
            "name": investor.name,
            "username": investor.user.username,
            "total_funding": investor.total_funding,
        })

    if request.method == "PUT":
        name = request.data.get("name")
        if name:
            investor.name = name

        if request.FILES.get("image"):
            investor.image = request.FILES["image"]

        investor.save()

        return Response({"success": True})

    if Funding.objects.filter(investor=investor).exists():
        return Response({
            "error": "Investor has investment records. Deactivate instead of deleting."
        }, status=400)

    investor.user.is_active = False
    investor.user.save()

    return Response({"success": True})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_startups(request):
    if request.method == "GET":
        startups = Startup.objects.all()

        data = []
        for startup in startups:
            data.append({
                "id": startup.id,
                "name": startup.name,
                "day": startup.day,
                "status": startup.status,
                "target_amount": startup.target_amount,
                "total_bid": startup.total_bid,
                "is_funded": startup.is_funded,
                "image": (
                    request.build_absolute_uri(startup.image.url)
                    if startup.image else None
                ),
            })

        return Response(data)

    name = request.data.get("name")
    day = request.data.get("day")
    target_amount = request.data.get("target_amount", 35)

    if not name or day not in [1, 2, "1", "2"]:
        return Response({"error": "Valid name and day are required."}, status=400)

    startup = Startup.objects.create(
        name=name,
        day=int(day),
        target_amount=int(target_amount),
        image=request.FILES.get("image"),
        ppt=request.FILES.get("ppt"),
        bid_overview=request.data.get("bid_overview", ""),
    )

    return Response({
        "success": True,
        "id": startup.id,
        "name": startup.name,
    }, status=201)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_startup_detail(request, startup_id):
    try:
        startup = Startup.objects.get(id=startup_id)
    except Startup.DoesNotExist:
        return Response({"error": "Startup not found."}, status=404)

    if request.method == "GET":
        return Response({
            "id": startup.id,
            "name": startup.name,
            "day": startup.day,
            "status": startup.status,
            "target_amount": startup.target_amount,
            "total_bid": startup.total_bid,
        })

    if request.method == "PUT":
        if "name" in request.data:
            startup.name = request.data["name"]

        if "day" in request.data:
            startup.day = int(request.data["day"])

        if "target_amount" in request.data:
            startup.target_amount = int(request.data["target_amount"])

        if "status" in request.data:
            valid_statuses = dict(Startup.STATUS_CHOICES)
            if request.data["status"] not in valid_statuses:
                return Response({"error": "Invalid status."}, status=400)
            startup.status = request.data["status"]

        if request.FILES.get("image"):
            startup.image = request.FILES["image"]

        if request.FILES.get("ppt"):
            startup.ppt = request.FILES["ppt"]

        if "bid_overview" in request.data:
            startup.bid_overview = request.data["bid_overview"]

        startup.save()
        return Response({"success": True})

    if Funding.objects.filter(startup=startup).exists():
        return Response({
            "error": "Startup has investment records. It cannot be deleted."
        }, status=400)

    if PortalControl.objects.filter(current_startup=startup).exists():
        return Response({
            "error": "This startup is referenced by event controls."
        }, status=400)

    startup.delete()
    return Response({"success": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_investments(request):
    fundings = Funding.objects.select_related(
        "investor", "startup"
    ).order_by("startup__name", "investor__name")

    return Response([
        {
            "id": funding.id,
            "investor_id": funding.investor.id,
            "investor_name": funding.investor.name,
            "startup_id": funding.startup.id,
            "startup_name": funding.startup.name,
            "amount": funding.funding,
            "final_submit": funding.final_submit,
        }
        for funding in fundings
    ])


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_event_control(request):
    portal = PortalControl.objects.get(control_name="ttmm")

    return Response({
        "day": portal.day,
        "scene": portal.current_scene,
        "current_startup": portal.current_startup_id,
        "allow_bids": portal.allow_bids,
        "force_reload": portal.force_reload,
        "required_bidding_amount": portal.required_bidding_amount,
    })


@api_view(["PUT"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_update_event_control(request):
    portal = PortalControl.objects.get(control_name="ttmm")

    if "day" in request.data:
        portal.day = int(request.data["day"])

    if "scene" in request.data:
        scene = int(request.data["scene"])
        if scene not in [0, 1, 2]:
            return Response({"error": "Invalid scene."}, status=400)
        portal.current_scene = scene

    if "current_startup" in request.data:
        startup_id = request.data["current_startup"]
        if startup_id in [None, ""]:
            portal.current_startup = None
        else:
            try:
                portal.current_startup = Startup.objects.get(id=startup_id)
            except Startup.DoesNotExist:
                return Response({"error": "Startup not found."}, status=404)

    if "allow_bids" in request.data:
        portal.allow_bids = bool(request.data["allow_bids"])

    if "required_bidding_amount" in request.data:
        amount = int(request.data["required_bidding_amount"])
        if amount < 0:
            return Response({"error": "Amount cannot be negative."}, status=400)
        portal.required_bidding_amount = amount

    if "force_reload" in request.data:
        portal.force_reload = bool(request.data["force_reload"])

    portal.save()

    return Response({"success": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_startup_csv(request, startup_id):
    try:
        startup = Startup.objects.get(id=startup_id)
    except Startup.DoesNotExist:
        return Response({"error": "Startup not found."}, status=404)

    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = (
        f'attachment; filename="startup_{startup.id}_investments.csv"'
    )

    writer = csv.writer(response)
    writer.writerow(["Startup Name", "Investor Name", "Investment Amount"])

    fundings = {
        funding.investor_id: funding.funding
        for funding in Funding.objects.filter(startup=startup)
    }

    for investor in Investor.objects.all().order_by("name"):
        writer.writerow([
            startup.name,
            investor.name,
            fundings.get(investor.id, 0),
        ])

    return response
@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_sessions(request):
    startups = Startup.objects.filter(
        status="COMPLETED"
    ).order_by("day", "name")

    sessions = []

    for startup in startups:
        fundings = Funding.objects.filter(
            startup=startup
        ).select_related("investor")

        sessions.append({
            "id": startup.id,
            "startup_name": startup.name,
            "day": startup.day,
            "status": startup.status,
            "total_funding": startup.total_bid,
            "target_amount": startup.target_amount,
            "investor_count": fundings.count(),
        })

    return Response(sessions)


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_session_detail(request, startup_id):
    try:
        startup = Startup.objects.get(
            id=startup_id,
            status="COMPLETED"
        )
    except Startup.DoesNotExist:
        return Response(
            {"error": "Completed startup not found."},
            status=404
        )

    fundings = {
        funding.investor_id: funding.funding
        for funding in Funding.objects.filter(
            startup=startup
        )
    }

    investors = []

    for investor in Investor.objects.all().order_by("name"):
        investors.append({
            "investor_id": investor.id,
            "investor_name": investor.name,
            "image": (
                request.build_absolute_uri(investor.image.url)
                if investor.image else None
            ),
            "amount": fundings.get(investor.id, 0),
        })

    return Response({
        "id": startup.id,
        "startup_name": startup.name,
        "day": startup.day,
        "total_funding": startup.total_bid,
        "target_amount": startup.target_amount,
        "investors": investors,
    })