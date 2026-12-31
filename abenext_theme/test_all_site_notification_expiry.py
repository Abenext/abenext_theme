"""Unit tests for central announcement expiry (no database writes)."""
from unittest import TestCase
from unittest.mock import MagicMock, patch

from abenext_theme import all_site_notification as notices


class TestAllSiteNotificationExpiry(TestCase):
    @patch.object(notices, "today", return_value="2026-12-26")
    @patch.object(notices.frappe, "get_all")
    def test_feed_requires_active_and_inclusive_dates(self, get_all, _today):
        db = patch.object(notices.frappe, "db", new=MagicMock()).start()
        self.addCleanup(patch.stopall)
        db.has_column.return_value = False
        get_all.side_effect = [[{"name": "N1", "notification": "Test", "date": "2026-12-25"}], [{"attached_to_name": "N1", "file_url": "/files/a.pdf"}, {"attached_to_name": "N1", "file_url": "/files/b.png"}]]
        self.assertEqual(notices._local_feed(), [{"notification": "Test", "date": "2026-12-25", "image": "https://abenext.com/files/b.png"}])
        self.assertEqual(get_all.call_args.kwargs["filters"]["is_private"], 0)
        args = get_all.call_args_list[0].kwargs
        self.assertEqual(args["filters"], {"status": "Active", "date": ["<=", "2026-12-26"]})
        self.assertEqual(args["or_filters"], [
            ["end_date", "is", "not set"],
            ["end_date", ">=", "2026-12-26"],
        ])
        self.assertEqual(args["fields"], ["name", "notification", "date"])
        self.assertEqual(args["limit_page_length"], notices.MAX_NOTICES)

    def test_only_a_public_picture_of_the_publisher_passes(self):
        def image(value):
            return notices._clean_rows([{"notification": "Hi", "date": "2027-01-01", "image": value}])[0].get("image")
        self.assertEqual(image("/files/new year.png"), "https://abenext.com/files/new%20year.png")
        self.assertEqual(image("https://abenext.com/files/a.JPG"), "https://abenext.com/files/a.JPG")
        for bad in (None, 5, "", "/private/files/a.png", "https://evil.com/files/a.png", "//evil.com/files/a.png",
                    "/files/a.svg", "/files/../a.png", "/files/a.png?x=1", "/files/a\"onerror=.png", "https://abenext.com.evil.com/files/a.png"):
            self.assertIsNone(image(bad), bad)
