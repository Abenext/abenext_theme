import unittest
from abenext_theme import game_live as g


class TestLiveGames(unittest.TestCase):
    def test_race_same_track_and_server_progress(self):
        b = g.initial("car", 42)
        self.assertEqual(b["road"], g.initial("car", 42)["road"])
        for i in range(42):
            t = 100+i*0.25
            g.update("car", b, 1, {"lane": 0, "score": 999999}, t)
            g.update("car", b, 2, {"lane": 2}, t+0.02)
        self.assertEqual(b["phase"], "playing")
        self.assertGreater(b["clock"], 5)
        self.assertLess(b["players"][0]["d"], 400)
        self.assertLess(b["points"][0], 999999)

    def test_heartbeat_pause_and_rate_limit(self):
        b = g.initial("car", 1)
        g.update("car", b, 1, {"lane": 0}, 100)
        self.assertFalse(g.update("car", b, 1, {"lane": 2}, 100.1))
        self.assertEqual(b["players"][0]["target"], 0)
        for i in range(1, 30):
            g.update("car", b, 1, {"lane": 0}, 100+i*.25)
            g.update("car", b, 2, {"lane": 2}, 100+i*.25+.02)
        elapsed = b["clock"]
        g.update("car", b, 1, {"lane": 1}, 111)
        self.assertEqual(b["phase"], "paused")
        self.assertEqual(b["clock"], elapsed)

    def test_race_finish_and_collision(self):
        b = g.initial("car", 12)
        b["players"][0]["d"] = g.ROAD_LENGTH-0.1
        b["players"][0]["next"] = len(b["road"])
        g.race_step(b, .01)
        self.assertEqual(b["winner"], 1)
        b = g.initial("car", 3)
        a = b["road"][0]
        p = b["players"][0]
        p.update(d=a["d"]-.1, lane=a["lane"], target=a["lane"])
        g.race_step(b, .01)
        self.assertEqual(p["hits"], 1)
        self.assertGreater(p["slow"], 0)

    def test_hockey_goals_and_own_half(self):
        b = g.initial("hockey", 1)
        b["serve"] = 0
        b["points"][0] = 4
        b["puck"].update(x=711, y=240, vx=600, vy=0)
        g.hockey_step(b, .01)
        self.assertEqual(b["winner"], 1)
        b = g.initial("hockey", 2)
        b["players"][0].update(tx=720, ty=480)
        for _ in range(240):
            g.hockey_step(b, 1/120)
        self.assertLessEqual(b["players"][0]["x"], 337.00001)
        self.assertLessEqual(b["players"][0]["y"], 430.00001)

    def test_invalid_control(self):
        for value in (None, True, "1", 3, -1):
            with self.assertRaises(ValueError):
                g.validate("car", 1, {"lane": value})
        for value in (float("nan"), float("inf"), 721, -1, True):
            with self.assertRaises(ValueError):
                g.validate("hockey", 1, {"x": value, "y": 200})


if __name__ == "__main__":
    unittest.main()
