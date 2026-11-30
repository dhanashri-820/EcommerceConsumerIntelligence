"""
Test suite for prediction accuracy and correctness.
Validates that models produce expected sentiments for known reviews
and that numeric outputs (confidence, probabilities) are well-formed.

Run with: python -m pytest tests/test_predictions.py -v
"""

import sys
import unittest
from pathlib import Path

# Ensure the src directory is importable
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from sentiment_predictor import SentimentPredictor
from aspect_extraction import AspectSentimentAnalyzer


class TestDistilBERTSentimentAccuracy(unittest.TestCase):
    """Tests that DistilBERT returns expected sentiments on clear-cut reviews."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.predictor = SentimentPredictor()
        except Exception:
            cls.predictor = None

    def setUp(self):
        if self.predictor is None:
            self.skipTest("SentimentPredictor failed to load")
        if self.predictor.distilbert_model is None:
            self.skipTest("DistilBERT model not available")

    def test_positive_review_classified_positive(self):
        """A clearly positive review should be classified as 'positive' by DistilBERT."""
        result = self.predictor.predict_distilbert(
            "Absolutely love this product, amazing quality!"
        )
        self.assertEqual(
            result["sentiment"], "positive",
            f"Expected 'positive' but got '{result['sentiment']}'"
        )

    def test_negative_review_classified_negative(self):
        """A clearly negative review should be classified as 'negative' by DistilBERT."""
        result = self.predictor.predict_distilbert(
            "Terrible product, broke on first use, complete waste of money"
        )
        self.assertEqual(
            result["sentiment"], "negative",
            f"Expected 'negative' but got '{result['sentiment']}'"
        )


class TestConfidenceValues(unittest.TestCase):
    """Tests that confidence values are well-formed floats in [0, 1]."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.predictor = SentimentPredictor()
        except Exception:
            cls.predictor = None

    def setUp(self):
        if self.predictor is None:
            self.skipTest("SentimentPredictor failed to load")

    def _assert_confidence_range(self, result: dict):
        """Helper: assert confidence is between 0.0 and 1.0."""
        conf = result["confidence"]
        self.assertIsInstance(conf, float)
        self.assertGreaterEqual(conf, 0.0, f"Confidence {conf} < 0.0")
        self.assertLessEqual(conf, 1.0, f"Confidence {conf} > 1.0")

    def test_distilbert_confidence_range(self):
        """DistilBERT confidence should be between 0.0 and 1.0."""
        if self.predictor.distilbert_model is None:
            self.skipTest("DistilBERT model not available")
        result = self.predictor.predict_distilbert("Decent product overall")
        self._assert_confidence_range(result)

    def test_svm_confidence_range(self):
        """SVM pseudo-probability confidence should be between 0.0 and 1.0."""
        if self.predictor.svm_model is None:
            self.skipTest("SVM model not available")
        result = self.predictor.predict_svm("Decent product overall")
        self._assert_confidence_range(result)

    def test_logistic_regression_confidence_range(self):
        """Logistic Regression confidence should be between 0.0 and 1.0."""
        if self.predictor.lr_model is None:
            self.skipTest("Logistic Regression model not available")
        result = self.predictor.predict_logistic_regression("Decent product overall")
        self._assert_confidence_range(result)


class TestProbabilitySums(unittest.TestCase):
    """Tests that probabilities sum to approximately 1.0 for each model."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.predictor = SentimentPredictor()
        except Exception:
            cls.predictor = None

    def setUp(self):
        if self.predictor is None:
            self.skipTest("SentimentPredictor failed to load")

    def _assert_probs_sum_to_one(self, result: dict, tolerance: float = 0.01):
        """Helper: assert probabilities dict values sum to ~1.0."""
        probs = result["probabilities"]
        total = sum(probs.values())
        self.assertAlmostEqual(
            total, 1.0, delta=tolerance,
            msg=f"Probabilities sum to {total}, expected ~1.0 (tolerance={tolerance})"
        )

    def test_distilbert_probabilities_sum_to_one(self):
        """DistilBERT probabilities should sum to approximately 1.0."""
        if self.predictor.distilbert_model is None:
            self.skipTest("DistilBERT model not available")
        result = self.predictor.predict_distilbert("Good value for money")
        self._assert_probs_sum_to_one(result)

    def test_svm_probabilities_sum_to_one(self):
        """SVM pseudo-probabilities should sum to approximately 1.0."""
        if self.predictor.svm_model is None:
            self.skipTest("SVM model not available")
        result = self.predictor.predict_svm("Good value for money")
        self._assert_probs_sum_to_one(result)

    def test_logistic_regression_probabilities_sum_to_one(self):
        """Logistic Regression probabilities should sum to approximately 1.0."""
        if self.predictor.lr_model is None:
            self.skipTest("Logistic Regression model not available")
        result = self.predictor.predict_logistic_regression("Good value for money")
        self._assert_probs_sum_to_one(result)


class TestAspectExtractionAccuracy(unittest.TestCase):
    """Tests that aspect extraction finds the expected aspects in targeted reviews."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.analyzer = AspectSentimentAnalyzer()
        except Exception:
            cls.analyzer = None

    def setUp(self):
        if self.analyzer is None:
            self.skipTest("AspectSentimentAnalyzer failed to load")

    def test_quality_aspect_detected(self):
        """'Quality' aspect should be found in a review mentioning build quality."""
        result = self.analyzer.analyze_review("The build quality is outstanding")
        aspects = result["aspects"]
        self.assertIn(
            "Quality", aspects,
            f"Expected 'Quality' aspect but found: {list(aspects.keys())}"
        )

    def test_delivery_aspect_detected(self):
        """'Delivery' aspect should be found in a review about shipping and packaging."""
        result = self.analyzer.analyze_review(
            "Shipping was fast and packaging was great"
        )
        aspects = result["aspects"]
        self.assertIn(
            "Delivery", aspects,
            f"Expected 'Delivery' aspect but found: {list(aspects.keys())}"
        )

    def test_price_aspect_detected(self):
        """'Price' aspect should be found in a review mentioning value for money."""
        result = self.analyzer.analyze_review(
            "Great value for the price, very affordable"
        )
        aspects = result["aspects"]
        self.assertIn(
            "Price", aspects,
            f"Expected 'Price' aspect but found: {list(aspects.keys())}"
        )

    def test_usability_aspect_detected(self):
        """'Usability' aspect should be found in a review about ease of use."""
        result = self.analyzer.analyze_review(
            "Very easy to use and convenient for daily cooking"
        )
        aspects = result["aspects"]
        self.assertIn(
            "Usability", aspects,
            f"Expected 'Usability' aspect but found: {list(aspects.keys())}"
        )


if __name__ == "__main__":
    unittest.main()
