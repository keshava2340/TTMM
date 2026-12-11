from rest_framework.permissions import BasePermission


class IsAdminUser(BasePermission):
    """
    Allow access only to authenticated Django staff administrators.
    """

    message = "You do not have administrator privileges."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )