import copy
import math
import unittest
from abenext_theme import game_pool_rules as p


class PoolTests(unittest.TestCase):
    def test_break_and_validation(self):
        b = p.initial()
        self.assertEqual(len(b["balls"]),16)
        original = copy.deepcopy(b)
        for a in [{"type":"shot","angle":3600,"power":100},
                  {"type":"shot","angle":0,"power":True},
                  {"type":"shot","angle":0,"power":101}]:
            with self.assertRaises(ValueError):
                p.apply(b,1,a)
            self.assertEqual(b,original)
        p.apply(b,1,{"type":"shot","angle":0,"power":100})
        self.assertEqual(b["shots"],1)
        self.assertNotEqual(b["balls"],original["balls"])
        self.assertTrue(all(math.isfinite(q[k]) for q in b["balls"] for k in ("x","y","vx","vy")))
        self.assertTrue(all(q["vx"]==q["vy"]==0 for q in b["balls"]))
        with self.assertRaises(ValueError):
            p.apply(b,3-b["turn"],{"type":"shot","angle":0,"power":100})

    def test_group_and_eight(self):
        def board():
            b=p.initial()
            b["shots"]=1
            return b
        def settle(b,first,pots,before=7,rail=True):
            p.settle(b,{"seat":1,"first":first,"pots":pots,"before":before,
                        "open":not b["groups"][0],"rail":rail,"angle":0,"power":50})
        b=board()
        p.ball(b,1)["out"]=True
        settle(b,1,[1])
        self.assertEqual(b["groups"],["solid","stripe"])
        self.assertEqual(b["turn"],1)
        settle(b,8,[8])
        self.assertEqual(b["winner"],2)
        b=board()
        b["groups"]=["solid","stripe"]
        for q in b["balls"]:
            if p.group(q["n"])=="solid":
                q["out"]=True
        settle(b,8,[8],0)
        self.assertEqual(b["winner"],1)
        self.assertEqual(p.points(b,1),1200)
        b=board()
        b["groups"]=["solid","stripe"]
        settle(b,8,[0,8],0)
        self.assertEqual(b["winner"],2)

    def test_scratch_replaces_cue(self):
        b=p.initial()
        b["shots"]=1
        p.ball(b,0)["out"]=True
        p.settle(b,{"seat":1,"first":1,"pots":[0],"before":7,"open":True,
                    "rail":True,"angle":0,"power":50})
        self.assertFalse(p.ball(b,0)["out"])
        self.assertEqual(b["fouls"],[1,0])
        self.assertEqual(b["turn"],2)


if __name__ == "__main__":
    unittest.main()
