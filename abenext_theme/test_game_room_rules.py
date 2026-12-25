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

    def test_chess_fools_mate(self):
        b = r.initial("chess")
        for seat, uci in [(1,"f2f3"),(2,"e7e5"),(1,"g2g4"),(2,"d8h4")]:
            r.apply("chess", b, seat, {"type":"move","uci":uci}, lambda: 1)
        self.assertEqual(b["winner"], 2)
        self.assertEqual(b["reason"], "checkmate")

    def test_chess_rejects_illegal_and_wrong_turn(self):
        b = r.initial("chess")
        for seat, uci in [(2,"e7e5"),(1,"e2e5"),(1,"e1e2"),(1,"e2e4q"),(1,"0000")]:
            with self.assertRaises(ValueError):
                r.apply("chess", b, seat, {"type":"move","uci":uci}, lambda: 1)
        self.assertEqual(b["moves"], [])
        r.apply("chess", b, 1, {"type":"move","uci":"e2e4"}, lambda: 1)
        self.assertEqual(b["turn"], 2)

    def test_chess_repetition(self):
        b = r.initial("chess")
        for _ in range(2):
            for seat, uci in [(1,"g1f3"),(2,"g8f6"),(1,"f3g1"),(2,"f6g8")]:
                r.apply("chess", b, seat, {"type":"move","uci":uci}, lambda: 1)
        self.assertEqual(b["winner"], 0)
        self.assertEqual(b["reason"], "threefold repetition")

    def test_chess_castling_and_en_passant(self):
        b = r.initial("chess")
        seq = ["e2e4","a7a6","e4e5","d7d5","e5d6","c7d6","g1f3","g8f6","f1e2","b8c6","e1g1"]
        for i, uci in enumerate(seq):
            r.apply("chess", b, i%2+1, {"type":"move","uci":uci}, lambda: 1)
        g = r._chess().Board(b["fen"])
        self.assertEqual(g.piece_at(r._chess().G1).symbol(), "K")
        self.assertEqual(g.piece_at(r._chess().F1).symbol(), "R")

    def test_chess_promotion(self):
        b = r.initial("chess")
        seq = ["a2a4","h7h5","a4a5","h5h4","a5a6","h4h3","a6b7","h3g2","b7a8n"]
        for i, uci in enumerate(seq):
            r.apply("chess", b, i%2+1, {"type":"move","uci":uci}, lambda: 1)
        g = r._chess().Board(b["fen"])
        self.assertEqual(g.piece_at(r._chess().A8).symbol(), "N")


if __name__ == "__main__":
    unittest.main()
