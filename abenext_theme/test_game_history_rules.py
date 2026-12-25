import unittest
from datetime import datetime
from abenext_theme.game_history_rules import filters_for, public_row, PAGE_SIZE


class TestHistoryRules(unittest.TestCase):
    def test_scope_and_pagination(self):
        filters, page, offset = filters_for("alice", {"chess", "car"}, "chess", "won", "2")
        self.assertEqual(filters, {"player": "alice", "game": "chess", "outcome": "won"})
        self.assertEqual((page, offset), (2, PAGE_SIZE))
        self.assertEqual(filters_for("alice", {"chess"}, "all", "all", 1)[0], {"player": "alice"})

    def test_reject_bad_filters(self):
        for game, outcome, page in [("secret", "all", 1), ("all", "other", 1), ("all", "all", -1),
                                     ("all", "all", 1001), ("all", "all", True), ("all", "all", 1.5),
                                     ("all", "all", "1 OR 1=1"), ([], "all", 1), ("all", {}, 1)]:
            with self.assertRaises(ValueError):
                filters_for("alice", {"chess"}, game, outcome, page)

    def test_public_fields_and_match(self):
        row = {"name": "r1", "player": "alice@example.com", "game": "chess", "score": 500,
               "seconds": 62, "level": 2, "outcome": "won", "creation": datetime(2026, 12, 26, 11, 2, 3)}
        solo = public_row(row)
        online = public_row(row, "Player ABC")
        self.assertEqual((solo["mode"], online["mode"]), ("solo", "online"))
        self.assertEqual(online["opponent"], "Player ABC")
        self.assertEqual(online["recorded_at"], "2026-12-26 11:02:03")
        self.assertNotIn("player", online)


if __name__ == "__main__":
    unittest.main()
