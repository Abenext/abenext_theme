"""Unit tests for request-local asset selection; no database needed."""
import unittest
from types import SimpleNamespace

from abenext_theme.desk_engines import (
    CLASSIC_CSS, CLASSIC_JS, FAST_CSS, FAST_SWITCHER, FAST_GAME, _classic_context,
)
from abenext_theme.desk_diagnostic import _comparison_context


class TestDeskEngines(unittest.TestCase):
    def setUp(self):
        self.context = {
            "desk_theme": "abenext",
            "include_css": ["desk.bundle.css", FAST_CSS, "/assets/other/style.css"],
            "include_js": ["desk.bundle.js", FAST_SWITCHER, FAST_GAME, "/assets/other/script.js"],
            "boot": {"desk_theme": "abenext"},
        }

    def request(self, **args):
        return SimpleNamespace(method="GET", path="/app/sales-invoice", args=args)

    def test_default_fast(self):
        self.assertIsNone(_classic_context(self.context, self.request(), "user@example.test", "fast"))

    def test_classic(self):
        result = _classic_context(self.context, self.request(abenext_engine="classic"), "user@example.test", "fast")
        self.assertEqual(result["include_css"], ["desk.bundle.css", *CLASSIC_CSS, "/assets/other/style.css"])
        self.assertEqual(result["include_js"], ["desk.bundle.js", *CLASSIC_JS, "/assets/other/script.js"])
        self.assertIn(FAST_CSS, self.context["include_css"])

    def test_site_preference_and_override(self):
        self.assertIsNotNone(_classic_context(self.context, self.request(), "user@example.test", "classic"))
        self.assertIsNone(_classic_context(self.context, self.request(abenext_engine="fast"), "user@example.test", "classic"))

    def test_native_and_guest(self):
        self.assertIsNone(_classic_context(self.context, self.request(), "Guest", "classic"))
        for theme in ("Light", "Dark", "Automatic"):
            context = dict(self.context, desk_theme=theme)
            self.assertIsNone(_classic_context(context, self.request(), "user@example.test", "classic"))

    def test_native_comparison_after_classic(self):
        context = dict(self.context)
        request = self.request(abenext_engine="classic", abenext_test="native")
        context.update(_classic_context(context, request, "user@example.test", "fast"))
        result = _comparison_context(context, request, "user@example.test")
        self.assertEqual(result["include_css"], ["desk.bundle.css", "/assets/other/style.css"])
        self.assertEqual(result["include_js"], ["desk.bundle.js", "/assets/other/script.js"])
        self.assertEqual(result["boot"]["desk_theme"], "Light")


if __name__ == "__main__":
    unittest.main()
