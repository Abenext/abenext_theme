"""Regression tests for the one-file consolidated Desk design."""
import unittest
from types import SimpleNamespace

from abenext_theme.desk_engines import (
    CLASSIC_JS, THEME_CSS, FAST_SWITCHER, FAST_GAME,
    DESIGN_EVENTS, LITE_CSS, _selected_context,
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

    def select(self, mode="fast", **kwargs):
        return _selected_context(self.context, self.request(**kwargs), "user@example.test", mode)

    def test_all_eight_complete_themes(self):
        self.assertEqual(len(THEME_CSS), 8)
        for theme, stylesheet in THEME_CSS.items():
            self.context["desk_theme"] = theme
            result = self.select()
            self.assertEqual(result["include_css"], self.context["include_css"] + [stylesheet])
            self.assertEqual(result["include_js"], self.context["include_js"] + [DESIGN_EVENTS])

    def test_old_stack_is_never_loaded(self):
        original = self.context["include_css"][:]
        # Simulate stale asset URLs from a cached pre-consolidation Desk.
        stale = [
            "/assets/abenext_theme/css/themes/obsolete-overlay.css",
            "/assets/abenext_theme/css/obsolete-desk.css",
        ]
        self.context["include_css"] += stale + list(THEME_CSS.values()) + [LITE_CSS]
        self.assertEqual(self.select()["include_css"], original + [THEME_CSS["abenext"]])
        self.assertEqual(self.select("classic")["include_css"], original + [THEME_CSS["abenext"]])

    def test_classic_runtime_only_on_test(self):
        self.assertEqual(self.select("classic")["include_js"], self.context["include_js"] + [DESIGN_EVENTS])
        self.context["desk_theme"] = "test"
        result = self.select("classic")
        self.assertEqual(result["include_css"], self.context["include_css"] + [THEME_CSS["test"]])
        self.assertEqual(result["include_js"], self.context["include_js"] + [DESIGN_EVENTS] + CLASSIC_JS)

    def test_lite_override(self):
        result = self.select("classic", abenext_engine="lite")
        self.assertEqual(result["include_css"], self.context["include_css"] + [LITE_CSS])
        self.assertEqual(result["include_js"], self.context["include_js"])

    def test_request_local_and_no_duplicates(self):
        result = self.select()
        again = _selected_context(dict(self.context, **result), self.request(), "user@example.test", "fast")
        self.assertEqual(result, again)
        self.assertNotIn(DESIGN_EVENTS, self.context["include_js"])

    def test_native_guest_and_login(self):
        for theme in ("Light", "Dark", "Automatic"):
            self.context["desk_theme"] = theme
            self.assertIsNone(self.select())
        self.context["desk_theme"] = "abenext"
        self.assertIsNone(_selected_context(self.context, self.request(), "Guest", "fast"))
        self.assertIsNone(_selected_context(self.context, SimpleNamespace(method="GET", path="/login", args={}), "user@example.test", "fast"))

    def test_native_diagnostic(self):
        request = self.request(abenext_test="native")
        context = dict(self.context, **self.select())
        result = _comparison_context(context, request, "user@example.test")
        self.assertEqual(result["include_css"], self.context["include_css"])
        self.assertEqual(result["include_js"], ["desk.bundle.js", "/assets/other/script.js"])
        self.assertEqual(result["boot"]["desk_theme"], "Light")


if __name__ == "__main__":
    unittest.main()
