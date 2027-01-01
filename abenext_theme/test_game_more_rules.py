import copy
import random
import unittest

from abenext_theme import game_more_rules as m


def rng(seed):
    return random.Random(seed).randrange


class MoreGameTests(unittest.TestCase):
    def refuse(self, game, b, seat, action):
        before = copy.deepcopy(b)
        with self.assertRaises(ValueError):
            m.apply(game, b, seat, action, rng(1))
        self.assertEqual(b, before)

    def test_turn_and_shape(self):
        for game in m.GAMES:
            b = m.initial(game, rng(3))
            self.assertEqual((b["turn"], b["winner"]), (1, None))
            self.refuse(game, b, 2, {"type": "drop", "col": 0})
            for bad in (None, [], {}, {"type": "x"}, {"type": "drop", "col": True}, {"type": "ball", "error": 1.5, "dir": 0},
                        {"type": "ball", "error": 0, "dir": True}, {"type": "shot", "x": 360, "angle": 0, "power": 101},
                        {"type": "play", "card": ["2S"], "cell": 1}):
                self.refuse(game, b, 1, bad)

    def test_four(self):
        b = m.initial("four", rng(1))
        for col in (0, 1, 0, 1, 0, 1, 0):
            m.apply("four", b, b["turn"], {"type": "drop", "col": col}, rng(1))
        self.assertEqual((b["winner"], b["line"]), (1, [14, 21, 28, 35]))
        self.assertEqual((m.points("four", b, 1), m.points("four", b, 2)), (300, 0))

    def test_paanch_hides_cards_and_locks_line(self):
        b = m.initial("paanch", rng(5))
        seen = m.public("paanch", b, 1)
        self.assertEqual(seen["hands"][0], b["hands"][0])
        self.assertEqual(seen["hands"][1], ["??"]*7)
        self.assertEqual((seen["deck"], len(b["deck"])), ([], 90))
        for i in (1, 2, 3):
            b["chips"][i] = 1
        b["hands"][0][0] = m.LAYOUT[4]
        m.apply("paanch", b, 1, {"type": "play", "card": m.LAYOUT[4], "cell": 4}, rng(1))
        self.assertEqual((m.line_count(b, 1), b["locked"][4], len(b["hands"][0])), (1, 1, 7))
        b["hands"][1][0] = "JS"
        self.refuse("paanch", b, 2, {"type": "play", "card": "JS", "cell": 4})

    def test_carrom_queen_needs_cover(self):
        def shot(b, pots):
            for n in pots:
                b["pieces"][n]["out"] = True
            m.carrom_settle(b, {"seat": b["turn"], "pots": pots, "a": {}})
        b = m.initial("carrom", rng(1))
        shot(b, [1])
        self.assertEqual((b["turn"], b["due"], b["queen"]), (1, 1, 0))
        shot(b, [])
        self.assertEqual((b["turn"], b["due"], b["pieces"][1]["out"]), (2, 0, False))
        shot(b, [1, 11])
        self.assertEqual((b["turn"], b["queen"]), (2, 2))
        shot(b, [0, 12])
        self.assertEqual((b["turn"], m.left_of(b, 2)), (1, 9))
        shot(b, list(range(2, 11)))
        self.assertEqual(b["winner"], 1)

    def test_carrom_last_coin_waits_for_queen(self):
        b = m.initial("carrom", rng(1))
        for n in range(2, 11):
            b["pieces"][n]["out"] = True
        m.carrom_settle(b, {"seat": 1, "pots": [2], "a": {}})
        self.assertEqual((b["winner"], m.left_of(b, 1), b["turn"]), (None, 1, 2))

    def test_cricket_match(self):
        r = rng(2)
        b = m.initial("cricket", r)
        for _ in range(12):
            m.apply("cricket", b, 1, {"type": "ball", "error": 0, "dir": b["next"]["gap"]}, r)
        self.assertEqual((b["innings"][0]["runs"], b["target"], b["turn"]), (72, 73, 2))
        while b["winner"] is None:
            m.apply("cricket", b, 2, {"type": "ball", "error": None, "dir": 1}, r)
        self.assertEqual((b["winner"], b["reason"]), (1, "target defended"))
        self.assertEqual(m.points("cricket", b, 1), 820)


if __name__ == "__main__":
    unittest.main()
