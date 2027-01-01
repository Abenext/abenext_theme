"""Regression tests for the one-file consolidated Desk design."""
import re
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from abenext_theme.desk_engines import (
    CLASSIC_JS, THEME_CSS, FAST_SWITCHER, FAST_GAME,
    DESIGN_EVENTS, STUDIO, NOTICE, LITE_CSS, _selected_context, _versioned, switch_assets,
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
            self.assertEqual(result["include_js"], self.context["include_js"] + [DESIGN_EVENTS, STUDIO, NOTICE])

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
        self.assertEqual(self.select("classic")["include_js"], self.context["include_js"] + [DESIGN_EVENTS, STUDIO, NOTICE])
        self.context["desk_theme"] = "test"
        result = self.select("classic")
        self.assertEqual(result["include_css"], self.context["include_css"] + [THEME_CSS["test"]])
        self.assertEqual(result["include_js"], self.context["include_js"] + [DESIGN_EVENTS, STUDIO] + CLASSIC_JS + [NOTICE])

    def test_lite_override(self):
        result = self.select("classic", abenext_engine="lite")
        self.assertEqual(result["include_css"], self.context["include_css"] + [LITE_CSS])
        self.assertEqual(result["include_js"], self.context["include_js"] + [NOTICE])

    def test_request_local_and_no_duplicates(self):
        result = self.select()
        again = _selected_context(dict(self.context, **result), self.request(), "user@example.test", "fast")
        self.assertEqual(result, again)
        self.assertNotIn(STUDIO, self.context["include_js"])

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

    def test_stylesheet_url_changes_with_the_file(self):
        url = _versioned(THEME_CSS["abenext"])
        self.assertRegex(url, r"^/assets/abenext_theme/css/desk/abenext\.css\?v=[0-9a-f]+$")
        self.assertEqual(_versioned(url), url)
        self.assertEqual(_versioned("/assets/other/style.css"), "/assets/other/style.css")
        self.assertEqual(_versioned("desk.bundle.css"), "desk.bundle.css")

    def test_switcher_gets_every_theme_and_versioned_files(self):
        # The plain function, without Frappe's request wrapper.
        plain = getattr(switch_assets, "__wrapped__", switch_assets)
        with patch("abenext_theme.desk_engines.frappe") as fake:
            fake.conf = {}
            result = plain()
            self.assertEqual(set(result["css"]), set(THEME_CSS))
            for url in [*result["css"].values(), *result["js"]]:
                self.assertIn("?v=", url)
            fake.conf = {"abenext_desk_engine": "lite"}
            self.assertEqual(plain(), {})

    def test_no_page_wide_has_or_class_substring_selectors(self):
        """These made the browser re-check the whole Desk on every small change.
        See "Selectors that slow down the Desk" in docs/fast-desk.md."""
        slow = re.compile(
            r"\.page-container:has\(|\.layout-main:has\(|\.layout-main-section(?:\.[\w-]+)*:has\("
            r"|:has\(\s*\.(?:frappe-list|report-view|std-form-layout)\b|\[class[*^$]="
        )
        public = Path(__file__).parent / "public"
        for theme, url in THEME_CSS.items():
            css = (public / url.split("/assets/abenext_theme/")[1]).read_text(encoding="utf-8")
            css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
            with self.subTest(theme=theme):
                self.assertEqual(slow.findall(css), [])


if __name__ == "__main__":
    unittest.main()
