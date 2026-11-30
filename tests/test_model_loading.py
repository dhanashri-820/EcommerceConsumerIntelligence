"""
Test suite for model loading and basic inference.
Validates that SentimentPredictor and AspectSentimentAnalyzer instantiate
and produce correctly structured outputs.

Run with: python -m pytest tests/test_model_loading.py -v
"""

import sys
import unittest
from pathlib import Path

# Ensure the src directory is importable
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from sentiment_predictor import SentimentPredictor
from aspect_extraction import AspectSentimentAnalyzer


class TestSentimentPredictorLoading(unittest.TestCase):
    """Tests that SentimentPredictor loads without crashing."""

    @classmethod
    def setUpClass(cls):
        """Instantiate the predictor once for all tests in this class."""
        try:
            cls.predictor = SentimentPredictor()
        except Exception as exc:
            cls.predictor = None
            cls.load_error = str(exc)

    def test_predictor_instantiation(self):
        """SentimentPredictor() should instantiate without raising."""
        self.assertIsNotNone(
            self.predictor,
            f"SentimentPredictor failed to instantiate: {getattr(self, 'load_error', 'unknown')}"
        )


class TestPredictSVM(unittest.TestCase):
    """Tests for the SVM prediction path."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.predictor = SentimentPredictor()
        except Exception:
            cls.predictor = None

    def setUp(self):
        if self.predictor is None:
            self.skipTest("SentimentPredictor failed to load")
        if self.predictor.svm_model is None:
            self.skipTest("SVM model is not available")

    def test_predict_svm_returns_dict(self):
        """predict_svm should return a dict."""
        result = self.predictor.predict_svm("Great product, works well")
        self.assertIsInstance(result, dict)

    def test_predict_svm_has_required_keys(self):
        """predict_svm result must contain model, sentiment, and confidence."""
        result = self.predictor.predict_svm("Great product, works well")
        for key in ("model", "sentiment", "confidence"):
            self.assertIn(key, result, f"Missing key: {key}")

    def test_predict_svm_model_name(self):
        """predict_svm should report model as 'Linear SVM'."""
        result = self.predictor.predict_svm("Test review")
        self.assertEqual(result["model"], "Linear SVM")


class TestPredictDistilBERT(unittest.TestCase):
    """Tests for the DistilBERT prediction path."""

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
            self.skipTest("DistilBERT model is not available")

    def test_predict_distilbert_returns_dict(self):
        """predict_distilbert should return a dict."""
        result = self.predictor.predict_distilbert("Excellent quality and fast shipping")
        self.assertIsInstance(result, dict)

    def test_predict_distilbert_has_required_keys(self):
        """predict_distilbert result must contain model, sentiment, confidence, and probabilities."""
        result = self.predictor.predict_distilbert("Excellent quality and fast shipping")
        for key in ("model", "sentiment", "confidence", "probabilities"):
            self.assertIn(key, result, f"Missing key: {key}")

    def test_predict_distilbert_model_name(self):
        """predict_distilbert should report model as 'DistilBERT'."""
        result = self.predictor.predict_distilbert("Test review")
        self.assertEqual(result["model"], "DistilBERT")


class TestPredictAll(unittest.TestCase):
    """Tests for predict_all, which aggregates available models."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.predictor = SentimentPredictor()
        except Exception:
            cls.predictor = None

    def setUp(self):
        if self.predictor is None:
            self.skipTest("SentimentPredictor failed to load")

    def test_predict_all_returns_dict(self):
        """predict_all should return a dict."""
        result = self.predictor.predict_all("Nice product, would buy again")
        self.assertIsInstance(result, dict)

    def test_predict_all_has_at_least_one_model(self):
        """predict_all should contain at least one model's results."""
        result = self.predictor.predict_all("Nice product, would buy again")
        self.assertGreaterEqual(
            len(result), 1,
            "predict_all returned no model results; at least one model should be available"
        )


class TestAspectAnalyzerLoading(unittest.TestCase):
    """Tests for AspectSentimentAnalyzer instantiation."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.analyzer = AspectSentimentAnalyzer()
        except Exception as exc:
            cls.analyzer = None
            cls.load_error = str(exc)

    def test_analyzer_instantiation(self):
        """AspectSentimentAnalyzer() should instantiate without raising."""
        self.assertIsNotNone(
            self.analyzer,
            f"AspectSentimentAnalyzer failed to instantiate: {getattr(self, 'load_error', 'unknown')}"
        )


class TestAnalyzeReview(unittest.TestCase):
    """Tests for the analyze_review method."""

    @classmethod
    def setUpClass(cls):
        try:
            cls.analyzer = AspectSentimentAnalyzer()
        except Exception:
            cls.analyzer = None

    def setUp(self):
        if self.analyzer is None:
            self.skipTest("AspectSentimentAnalyzer failed to load")

    def test_analyze_review_returns_aspects_key(self):
        """analyze_review should return a dict with an 'aspects' key."""
        result = self.analyzer.analyze_review("The product quality is superb")
        self.assertIn("aspects", result)

    def test_empty_string_returns_empty_aspects(self):
        """analyze_review('') should return an empty aspects dict."""
        result = self.analyzer.analyze_review("")
        self.assertEqual(result, {"aspects": {}})

    def test_whitespace_only_returns_empty_aspects(self):
        """analyze_review with whitespace-only input should return empty aspects."""
        result = self.analyzer.analyze_review("   ")
        self.assertEqual(result, {"aspects": {}})

    def test_very_long_input_does_not_crash(self):
        """analyze_review with 1000+ character input should not raise."""
        long_text = "This product is excellent and the quality is great. " * 50  # ~2600 chars
        try:
            result = self.analyzer.analyze_review(long_text)
            self.assertIn("aspects", result)
        except Exception as exc:
            self.fail(f"analyze_review crashed on long input: {exc}")


if __name__ == "__main__":
    unittest.main()
