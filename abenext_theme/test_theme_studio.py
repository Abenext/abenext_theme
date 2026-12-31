import json
import unittest
from unittest.mock import patch

from abenext_theme import theme_studio


class TestThemeStudio(unittest.TestCase):
    def test_only_valid_values_are_kept(self):
        self.assertEqual(theme_studio.clean({
            "accent": "#AA00ff", "navStart": "red;}body{display:none", "navEnd": "#12345",
            "fieldHeight": 36, "radius": 99, "rowHeight": "40", "motion": "off",
            "stripes": "x", "other": 1,
        }), {"accent": "#aa00ff", "fieldHeight": 36, "motion": "off"})
        for bad in (None, [], "x", {"fieldHeight": True}):
            self.assertEqual(theme_studio.clean(bad), {})

    def test_damaged_or_unknown_saved_data(self):
        with patch.object(theme_studio, "frappe") as fake:
            for raw, expected in (
                (None, {}), ("not json", {}), ("[1]", {}),
                (json.dumps({"water": {"radius": 4}, "dark": {"radius": 4}, "royal": {}}), {"water": {"radius": 4}}),
            ):
                fake.defaults.get_user_default.return_value = raw
                self.assertEqual(theme_studio._saved("a@example.test"), expected)


if __name__ == "__main__":
    unittest.main()
