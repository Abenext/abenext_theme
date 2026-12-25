import unittest
from abenext_theme import game_room_rules as r

class TestRoomRules(unittest.TestCase):
    def test_tic(self):
        b = r.initial("tic")
        for seat, i in [(1,0),(2,3),(1,1),(2,4),(1,2)]:
            r.apply("tic", b, seat, {"type":"move","index":i}, lambda: 1)
        self.assertEqual(b["winner"], 1)
        with self.assertRaises(ValueError):
            r.apply("tic", b, 2, {"type":"move","index":5}, lambda: 1)

    def test_ludo_server_roll_and_capture(self):
        b = r.initial("ludo")
        r.apply("ludo", b, 1, {"type":"roll","dice":1}, lambda: 6)
        self.assertEqual(b["dice"], 6)
        r.apply("ludo", b, 1, {"type":"move","index":0}, lambda: 1)
        self.assertEqual(b["tokens"][0][0], 0)
        b["tokens"] = [[2,-1,-1,-1],[30,-1,-1,-1]]
        # global cell 4 (not safe): player two progress 30.
        r.apply("ludo", b, 1, {"type":"roll"}, lambda: 2)
        r.apply("ludo", b, 1, {"type":"move","index":0}, lambda: 1)
        self.assertEqual(b["tokens"][1][0], -1)
        self.assertEqual(b["turn"], 1)

    def test_wrong_turn_and_exact_finish(self):
        b = r.initial("ludo")
        with self.assertRaises(ValueError):
            r.apply("ludo", b, 2, {"type":"roll"}, lambda: 6)
        b["tokens"][0] = [57,57,57,56]
        r.apply("ludo", b, 1, {"type":"roll"}, lambda: 1)
        r.apply("ludo", b, 1, {"type":"move","index":3}, lambda: 1)
        self.assertEqual(b["winner"], 1)

if __name__ == "__main__":
    unittest.main()
