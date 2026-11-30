"""
Test suite for FastAPI backend endpoints.
Requires the backend server running on http://127.0.0.1:8000.
Run with: python -m pytest tests/test_api_endpoints.py -v
"""

import unittest
import requests


BASE_URL = "http://127.0.0.1:8000"

SKIP_MSG = "Requires backend running on port 8000"


def _server_is_reachable() -> bool:
    """Check if the backend server is reachable."""
    try:
        resp = requests.get(f"{BASE_URL}/api/health", timeout=3)
        return resp.status_code == 200
    except requests.ConnectionError:
        return False


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestHealthEndpoint(unittest.TestCase):
    """Tests for the /api/health endpoint."""

    def test_health_returns_200(self):
        """GET /api/health should return HTTP 200."""
        resp = requests.get(f"{BASE_URL}/api/health", timeout=5)
        self.assertEqual(resp.status_code, 200)

    def test_health_has_status_key(self):
        """GET /api/health response body should contain a 'status' key."""
        resp = requests.get(f"{BASE_URL}/api/health", timeout=5)
        data = resp.json()
        self.assertIn("status", data)


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestPredictLiveEndpoint(unittest.TestCase):
    """Tests for the /api/predict/live endpoint."""

    def test_predict_live_valid_text(self):
        """POST /api/predict/live with valid text should return models and aspects lists."""
        payload = {"text": "This product is absolutely wonderful, great quality!"}
        resp = requests.post(f"{BASE_URL}/api/predict/live", json=payload, timeout=30)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("models", data)
        self.assertIn("aspects", data)
        self.assertIsInstance(data["models"], list)
        self.assertIsInstance(data["aspects"], list)

    def test_predict_live_empty_text_returns_422(self):
        """POST /api/predict/live with empty text should return HTTP 422 (validation error)."""
        payload = {"text": ""}
        resp = requests.post(f"{BASE_URL}/api/predict/live", json=payload, timeout=10)
        self.assertEqual(resp.status_code, 422)


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestOverviewEndpoint(unittest.TestCase):
    """Tests for the /api/overview endpoint."""

    def test_overview_returns_total_reviews(self):
        """GET /api/overview should return a response containing 'total_reviews'."""
        resp = requests.get(f"{BASE_URL}/api/overview", timeout=10)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("total_reviews", data)


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestModelsMetricsEndpoint(unittest.TestCase):
    """Tests for the /api/models/metrics endpoint."""

    def test_models_metrics_returns_comparison_list(self):
        """GET /api/models/metrics should return a 'comparison' list."""
        resp = requests.get(f"{BASE_URL}/api/models/metrics", timeout=10)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("comparison", data)
        self.assertIsInstance(data["comparison"], list)


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestAspectsSummaryEndpoint(unittest.TestCase):
    """Tests for the /api/aspects/summary endpoint."""

    def test_aspects_summary_returns_breakdown(self):
        """GET /api/aspects/summary should return 'aspect_breakdown'."""
        resp = requests.get(f"{BASE_URL}/api/aspects/summary", timeout=10)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("aspect_breakdown", data)


@unittest.skipUnless(_server_is_reachable(), SKIP_MSG)
class TestPredictEnhancedEndpoint(unittest.TestCase):
    """Tests for the /api/predict/enhanced endpoint."""

    def test_predict_enhanced_valid(self):
        """POST /api/predict/enhanced returns models, probabilities, aspects, warnings."""
        payload = {
            "text": "The build quality is outstanding and shipping was fast, though a bit pricey.",
            "category": "Home & Kitchen",
        }
        resp = requests.post(f"{BASE_URL}/api/predict/enhanced", json=payload, timeout=30)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["category"], "Home & Kitchen")
        self.assertIn("models", data)
        self.assertGreaterEqual(len(data["models"]), 1)
        self.assertIn("probabilities", data["models"][0])
        self.assertIn("aspects", data)
        self.assertIn("warnings", data)
        self.assertIn("timestamp", data)

    def test_predict_enhanced_empty_returns_422(self):
        """POST /api/predict/enhanced with empty text returns HTTP 422."""
        resp = requests.post(f"{BASE_URL}/api/predict/enhanced", json={"text": ""}, timeout=10)
        self.assertEqual(resp.status_code, 422)


if __name__ == "__main__":
    unittest.main()
