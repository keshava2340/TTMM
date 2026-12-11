import json

from django.contrib.auth.models import User
from django.test import TestCase, override_settings

from .models import Investor


@override_settings(DEBUG=True)
class LocalDemoLoginTests(TestCase):
    def setUp(self):
        self.demo_user = User.objects.create_user(
            username="ttmm_demo_1",
            password="test-password",
        )
        Investor.objects.create(user=self.demo_user, name="Demo Investor")

    def test_lists_only_available_demo_investors(self):
        response = self.client.get("/ttmm26/local_demo_login")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"usernames": ["ttmm_demo_1"]})

    def test_selected_demo_investor_receives_tokens(self):
        response = self.client.post(
            "/ttmm26/local_demo_login",
            data=json.dumps({"username": "ttmm_demo_1"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())

    def test_non_demo_investor_cannot_use_demo_login(self):
        other_user = User.objects.create_user(
            username="investor@example.com",
            password="test-password",
        )
        Investor.objects.create(user=other_user, name="Other Investor")

        response = self.client.post(
            "/ttmm26/local_demo_login",
            data=json.dumps({"username": "investor@example.com"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 401)

    @override_settings(DEBUG=False)
    def test_demo_login_is_disabled_when_debug_is_off(self):
        response = self.client.get("/ttmm26/local_demo_login")

        self.assertEqual(response.status_code, 404)
