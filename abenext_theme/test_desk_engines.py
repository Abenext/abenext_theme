"""Unit tests for independent theme CSS selection; no database needed."""
import unittest
from types import SimpleNamespace

from abenext_theme.desk_engines import (
    CLASSIC_CSS, CLASSIC_JS, THEME_CSS, FAST_SWITCHER, FAST_GAME, _selected_context,
)
from abenext_theme.desk_diagnostic import _comparison_context


class TestDeskEngines(unittest.TestCase):
    def setUp(self):
        self.context = {
            "desk_theme": "abenext",
            "include_css": ["desk.bundle.css", "/assets/other/style.css"],
            "include_js": ["desk.bundle.js", FAST_SWITCHER, FAST_GAME, "/assets/other/script.js"],
            "boot": {"desk_theme": "abenext"},
        }

    def request(self, **args):
        return SimpleNamespace(method="GET", path="/app/sales-invoice", args=args)

    def test_one_css_per_theme(self):
        self.assertEqual(len(THEME_CSS), 8)
        for theme, stylesheet in THEME_CSS.items():
            context = dict(self.context, desk_theme=theme)
            result = _selected_context(context, self.request(), "user@example.test", "fast")
            self.assertEqual(result["include_css"], self.context["include_css"] + [stylesheet])
            self.assertNotIn("include_js", result)

    def test_no_duplicates(self):
        context = dict(self.context, include_css=self.context["include_css"] + list(THEME_CSS.values()))
        result = _selected_context(context, self.request(), "user@example.test", "fast")
        self.assertEqual(result["include_css"], self.context["include_css"] + [THEME_CSS["abenext"]])

    def test_classic(self):
        result = _selected_context(self.context, self.request(abenext_engine="classic"), "user@example.test", "fast")
        self.assertEqual(result["include_css"], self.context["include_css"] + CLASSIC_CSS)
        self.assertEqual(result["include_js"], ["desk.bundle.js", *CLASSIC_JS, "/assets/other/script.js"])

    def test_site_preference_and_override(self):
        self.assertEqual(_selected_context(self.context, self.request(), "user@example.test", "classic")["include_css"], self.context["include_css"] + CLASSIC_CSS)
        result = _selected_context(self.context, self.request(abenext_engine="fast"), "user@example.test", "classic")
        self.assertEqual(result["include_css"], self.context["include_css"] + [THEME_CSS["abenext"]])

    def test_native_and_guest(self):
        self.assertIsNone(_selected_context(self.context, self.request(), "Guest", "classic"))
        for theme in ("Light", "Dark", "Automatic"):
            context = dict(self.context, desk_theme=theme)
            self.assertIsNone(_selected_context(context, self.request(), "user@example.test", "classic"))

    def test_diagnostics(self):
        context = dict(self.context)
        request = self.request(abenext_test="native")
        context.update(_selected_context(context, request, "user@example.test", "fast"))
        result = _comparison_context(context, request, "user@example.test")
        self.assertEqual(result["include_css"], self.context["include_css"])
        self.assertEqual(result["include_js"], ["desk.bundle.js", "/assets/other/script.js"])
        self.assertEqual(result["boot"]["desk_theme"], "Light")

    def test_not_desk_or_not_installed(self):
        request = SimpleNamespace(method="GET", path="/login", args={})
        self.assertIsNone(_selected_context(self.context, request, "user@example.test", "fast"))
        context = dict(self.context, include_js=["desk.bundle.js"])
        self.assertIsNone(_selected_context(context, self.request(), "user@example.test", "fast"))


if __name__ == "__main__":
    unittest.main()
