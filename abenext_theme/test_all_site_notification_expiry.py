"""Unit tests for central announcement expiry (no database writes)."""
from unittest import TestCase
from unittest.mock import patch

from abenext_theme import all_site_notification as notices


class TestAllSiteNotificationExpiry(TestCase):
    @patch.object(notices, "today", return_value="2026-12-26")
    @patch.object(notices.frappe, "get_all")
    def test_feed_requires_active_and_inclusive_dates(self, get_all, _today):
        get_all.return_value = [{"notification": "Test", "date": "2026-12-25"}]
        self.assertEqual(notices._local_feed(), [{"notification": "Test", "date": "2026-12-25"}])
        args = get_all.call_args.kwargs
        self.assertEqual(args["filters"], {"status": "Active", "date": ["<=", "2026-12-26"]})
        self.assertEqual(args["or_filters"], [
            ["end_date", "is", "not set"],
            ["end_date", ">=", "2026-12-26"],
        ])
        self.assertEqual(args["fields"], ["notification", "date"])
        self.assertEqual(args["limit_page_length"], notices.MAX_NOTICES)
