from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("ttmm26/", include("ttmm_26.urls")),
]
