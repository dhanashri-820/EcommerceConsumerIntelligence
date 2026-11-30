"""
Authentication & Security Test Suite for EcommerceConsumerIntelligence.
Tests bcrypt password hashing, JWT token creation/expiry/invalidity,
and FastAPI auth endpoints (/api/auth/register, /login, /me, /logout).
"""

import datetime
import sys
import uuid
import unittest
from pathlib import Path
import requests

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
import auth

BASE_URL = "http://127.0.0.1:8000"


def _server_is_reachable() -> bool:
    try:
        return requests.get(f"{BASE_URL}/api/health", timeout=3).status_code == 200
    except requests.ConnectionError:
        return False


class TestAuthUnitSecurity(unittest.TestCase):
    """Unit tests for password hashing and JWT verification."""

    def test_password_hashing_and_verification(self):
        plain = "StrongPass123!"
        hashed = auth.hash_password(plain)
        self.assertNotEqual(plain, hashed)
        self.assertTrue(auth.verify_password(plain, hashed))
        self.assertFalse(auth.verify_password("WrongPass!", hashed))

    def test_jwt_valid_invalid_and_expired(self):
        token = auth.create_access_token({"sub": "999", "email": "unit@example.com"})
        decoded = auth.decode_access_token(token)
        self.assertIsNotNone(decoded)
        self.assertEqual(decoded["sub"], "999")

        # Invalid token
        self.assertIsNone(auth.decode_access_token("invalid.jwt.token"))

        # Expired token
        expired = auth.create_access_token(
            {"sub": "999"},
            expires_delta=datetime.timedelta(seconds=-5),
        )
        self.assertIsNone(auth.decode_access_token(expired))


@unittest.skipUnless(_server_is_reachable(), "Requires backend running on port 8000")
class TestAuthEndpoints(unittest.TestCase):
    """Integration tests against FastAPI /api/auth/* endpoints."""

    def test_full_auth_lifecycle(self):
        unique_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        password = "TestPassword123!"

        # 1. Protected route without auth should reject (401)
        unauth = requests.get(f"{BASE_URL}/api/auth/me", timeout=5)
        self.assertEqual(unauth.status_code, 401)

        # 2. Invalid bearer token should reject (401)
        bad_tok = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": "Bearer invalid.token.value"},
            timeout=5,
        )
        self.assertEqual(bad_tok.status_code, 401)

        # 3. Successful registration
        session = requests.Session()
        reg = session.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "full_name": "Test User",
                "email": unique_email,
                "password": password,
                "confirm_password": password,
                "terms_accepted": True,
            },
            timeout=10,
        )
        self.assertEqual(reg.status_code, 201)
        self.assertNotIn("password_hash", reg.text)

        # 4. Duplicate registration rejection
        dup = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "full_name": "Test User",
                "email": unique_email,
                "password": password,
                "confirm_password": password,
                "terms_accepted": True,
            },
            timeout=10,
        )
        self.assertIn(dup.status_code, (400, 409))

        # 5. Incorrect password rejection
        bad_login = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": unique_email, "password": "WrongPassword999"},
            timeout=10,
        )
        self.assertEqual(bad_login.status_code, 401)

        # 6. Successful login + protected /api/auth/me
        login_session = requests.Session()
        ok_login = login_session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": unique_email, "password": password},
            timeout=10,
        )
        self.assertEqual(ok_login.status_code, 200)

        me = login_session.get(f"{BASE_URL}/api/auth/me", timeout=5)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["user"]["email"], unique_email)

        # 7. Logout clears cookie session
        out = login_session.post(f"{BASE_URL}/api/auth/logout", timeout=5)
        self.assertEqual(out.status_code, 200)
        me_after = login_session.get(f"{BASE_URL}/api/auth/me", timeout=5)
        self.assertEqual(me_after.status_code, 401)


if __name__ == "__main__":
    unittest.main()
