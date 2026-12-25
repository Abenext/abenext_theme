import unittest
from datetime import datetime
from abenext_theme import game_social_rules as r


class TestSocialRules(unittest.TestCase):
    def test_daily_and_weekly_period(self):
        now = datetime(2026, 12, 26, 18, 4, 27)
        self.assertEqual(r.period_start(now, "today"), datetime(2026, 12, 26))
        self.assertEqual(r.period_start(now, "week"), datetime(2026, 12, 21))
        self.assertIsNone(r.period_start(now, "all"))
        with self.assertRaises(ValueError):
            r.period_start(now, "month")

    def test_xp_and_achievements(self):
        rows = [{"game": "car", "played": 5, "wins": 2, "draws": 1, "losses": 2},
                {"game": "chess", "played": 2, "wins": 1, "draws": 0, "losses": 1}]
        p = r.profile(rows)
        self.assertEqual((p["played"], p["wins"], p["xp"]), (7, 3, 410))
        self.assertEqual((p["level"], p["progress"], p["next_level"]), (2, 160, 250))
        badges = {x["name"]: x["unlocked"] for x in p["badges"]}
        self.assertTrue(badges["First Victory"])
        self.assertFalse(badges["Arcade Regular"])
        self.assertEqual(r.profile([])["xp"], 0)

    def test_all_rounder(self):
        p = r.profile([{"game": g, "played": 2, "wins": 2} for g in ("car", "tic", "hockey", "chess", "ludo")])
        self.assertEqual(p["level"], 5)
        self.assertTrue(all(b["unlocked"] for b in p["badges"]))

    def test_invite_roles(self):
        for role, action, target in [("recipient", "accept", "Accepted"),
                                     ("recipient", "decline", "Declined"),
                                     ("sender", "cancel", "Cancelled")]:
            self.assertEqual(r.transition("Pending", False, role, action), target)
            self.assertEqual(r.transition(target, True, role, action), target)
        for role, action in [("sender", "accept"), ("recipient", "cancel"), ("stranger", "accept"), ("sender", "invalid")]:
            with self.assertRaises(ValueError):
                r.transition("Pending", False, role, action)

    def test_expired_and_closed(self):
        with self.assertRaises(ValueError):
            r.transition("Pending", True, "recipient", "accept")
        with self.assertRaises(ValueError):
            r.transition("Declined", False, "recipient", "accept")
        with self.assertRaises(ValueError):
            r.transition("Accepted", False, "sender", "cancel")


if __name__ == "__main__":
    unittest.main()
