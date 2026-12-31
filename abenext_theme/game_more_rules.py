"""Server rules of Carrom, Cricket, Connect 4 and Pakki Paanch.

Mirrors public/games/game-more.js. The browser sends only a move; this module
owns the discs, coins, cards, runs and the winner. No Frappe dependency.
"""
import math

GAMES = ("carrom", "cricket", "four", "paanch")


def whole(v):
    return type(v) is int


# ---- Connect 4 ----
FOUR_LINES = [[(r+a*k)*7+q+b*k for k in range(4)]
              for r in range(6) for q in range(7) for a, b in ((0,1),(1,0),(1,1),(1,-1))
              if r+a*3 <= 5 and 0 <= q+b*3 <= 6]


def four_initial():
    return {"cells": [0]*42, "turn": 1, "winner": None, "last": None, "line": None,
            "message": "Drop a disc in any column", "reason": ""}


def four_apply(b, seat, a):
    col = a.get("col")
    if a.get("type") != "drop" or not whole(col) or not 0 <= col <= 6:
        raise ValueError("Invalid column")
    row = next((r for r in range(5, -1, -1) if not b["cells"][r*7+col]), None)
    if row is None:
        raise ValueError("That column is full")
    b["last"] = row*7+col
    b["cells"][b["last"]] = seat
    b["line"] = next((w for w in FOUR_LINES if all(b["cells"][i] == seat for i in w)), None)
    if b["line"]:
        b.update(winner=seat, reason="four in a row", message="Four in a row!")
    elif all(b["cells"]):
        b.update(winner=0, reason="board full", message="Board full")
    else:
        b.update(turn=3-seat, message="Drop a disc in any column")


# ---- Pakki Paanch ----
CORNER = {0, 9, 90, 99}
LAYOUT = [None]*100
_path = [i for r in range(5) for i in (r*10+(9-k if r % 2 else k) for k in range(10)) if i not in CORNER]
for _i, _card in zip(_path, [r+s for s in "SDCH" for r in "23456789TQKA"]):
    LAYOUT[_i] = LAYOUT[99-_i] = _card
AT = [[] for _ in range(100)]
for _r in range(10):
    for _q in range(10):
        for _a, _b in ((0,1),(1,0),(1,1),(1,-1)):
            if _r+_a*4 <= 9 and 0 <= _q+_b*4 <= 9:
                _w = [(_r+_a*k)*10+_q+_b*k for k in range(5)]
                for _i in _w:
                    AT[_i].append(_w)
REMOVE, ANY = ("JS", "JH"), ("JD", "JC")


def shuffle(cards, rng):
    for i in range(len(cards)-1, 0, -1):
        j = rng(i+1)
        cards[i], cards[j] = cards[j], cards[i]
    return cards


def paanch_initial(rng, need=2):
    deck = shuffle([r+s for _ in range(2) for s in "SHDC" for r in "A23456789TQKJ"], rng)
    hands = [deck[:7], deck[7:14]]
    return {"need": need, "turn": 1, "deck": deck[14:], "gone": [], "hands": hands,
            "chips": [0]*100, "locked": [0]*100, "lines": [], "swapped": 0, "winner": None,
            "moves": 0, "last": None, "reason": "",
            "message": "Make "+str(need)+(" lines" if need > 1 else " line")+" of five"}


def spots(b, seat, card):
    if card in REMOVE:
        return [i for i in range(100) if b["chips"][i] == 3-seat and not b["locked"][i]]
    return [i for i in range(100) if i not in CORNER and not b["chips"][i] and (card in ANY or LAYOUT[i] == card)]


def _completes(b, w, seat):
    old = fresh = 0
    for i in w:
        if i in CORNER:
            continue
        if b["chips"][i] != seat:
            return False
        if b["locked"][i]:
            old += 1
        else:
            fresh += 1
    return old <= 2 and fresh >= 3


def _new_lines(b, cell, seat):
    best = []
    for w in AT[cell]:
        if not _completes(b, w, seat):
            continue
        mine = [i for i in w if i not in CORNER and not b["locked"][i]]
        for i in mine:
            b["locked"][i] = 1
        got = [w] + _new_lines(b, cell, seat)
        for i in mine:
            b["locked"][i] = 0
        if len(got) > len(best):
            best = got
    return best


def line_count(b, seat):
    return sum(v["seat"] == seat for v in b["lines"])


def _take(b, seat, rng):
    if not b["deck"]:
        b["deck"], b["gone"] = shuffle(b["gone"], rng), []
    if b["deck"]:
        b["hands"][seat-1].append(b["deck"].pop())


def _drop(b, seat, card):
    b["hands"][seat-1].remove(card)
    b["gone"].append(card)


def card_name(card):
    return ("10" if card[0] == "T" else card[0]) + {"S": "\u2660", "H": "\u2665", "D": "\u2666", "C": "\u2663"}[card[1]]


def paanch_apply(b, seat, a, rng):
    kind, card, cell = a.get("type"), a.get("card"), a.get("cell")
    hand = b["hands"][seat-1]
    if kind == "pass":
        if not b["swapped"] or any(spots(b, seat, c) for c in hand):
            raise ValueError("You still have a move")
        b.update(last={"kind": "pass", "seat": seat}, message="No move left, turn passed",
                 turn=3-seat, swapped=0, moves=b["moves"]+1)
        return
    if not isinstance(card, str) or card not in hand:
        raise ValueError("That card is not in your hand")
    places = spots(b, seat, card)
    if kind == "swap":
        if b["swapped"] or places:
            raise ValueError("This card still has a place")
        _drop(b, seat, card)
        _take(b, seat, rng)
        b.update(swapped=1, last={"kind": "swap", "seat": seat, "card": card}, message="Card changed")
        return
    if kind != "play" or not whole(cell) or cell not in places:
        raise ValueError("That card can't go there")
    _drop(b, seat, card)
    if card in REMOVE:
        b["chips"][cell] = 0
        b["message"] = card_name(card)+" removed a chip"
    else:
        b["chips"][cell] = seat
        made = _new_lines(b, cell, seat)
        for w in made:
            for i in w:
                if i not in CORNER:
                    b["locked"][i] = 1
            b["lines"].append({"seat": seat, "cells": list(w)})
        b["message"] = "Pakki paanch! A line is locked" if made else "Played "+card_name(card)
        if line_count(b, seat) >= b["need"]:
            b.update(winner=seat, reason=str(b["need"])+(" lines" if b["need"] > 1 else " line")+" of five")
        elif all(v or i in CORNER for i, v in enumerate(b["chips"])):
            x, y = line_count(b, 1), line_count(b, 2)
            b.update(winner=0 if x == y else 1 if x > y else 2, reason="board full")
    _take(b, seat, rng)
    b.update(last={"kind": "play", "seat": seat, "card": card, "cell": cell},
             turn=3-seat, swapped=0, moves=b["moves"]+1)


# ---- Carrom ----
CX0, CX1, CY0, CY1, CR, SR = 160, 560, 40, 440, 9.5, 13
DT, SLOW, MASS = 1/120, 2.6, 2.6
POCKETS = ((174,54),(546,54),(174,426),(546,426))


def side(n):
    return 0 if n == 0 else 3 if n == 1 else 1 if n < 11 else 2


def base_y(seat):
    return 382 if seat == 1 else 98


def left_of(b, seat):
    return sum(side(p["n"]) == seat and not p["out"] for p in b["pieces"])


def carrom_initial():
    def piece(n, x, y, out=False):
        return {"n": n, "x": x, "y": y, "vx": 0, "vy": 0, "out": out}
    white, black, d = [], [], 2*CR+.4
    for k in range(6):
        (black if k % 2 else white).append((math.cos(k*math.pi/3)*d, math.sin(k*math.pi/3)*d))
    for k in range(12):
        z = math.sqrt(3)*d if k % 2 else 2*d
        (black if k % 2 else white).append((math.cos(k*math.pi/6)*z, math.sin(k*math.pi/6)*z))
    pieces = [piece(0, 360, 382, True), piece(1, 360, 240)]
    pieces += [piece(i+2, round(360+x, 3), round(240+y, 3)) for i, (x, y) in enumerate(white+black)]
    return {"pieces": pieces, "turn": 1, "queen": 0, "due": 0, "winner": None, "shots": 0,
            "last_shot": None, "message": "Break the coins", "reason": ""}


def _open_spot(b, p):
    def free(x, y):
        return all(q is p or q["out"] or math.hypot(q["x"]-x, q["y"]-y) >= 2*CR+.4 for q in b["pieces"])
    x = y = None
    for ring in range(9):
        steps = max(1, ring*6)
        for k in range(steps):
            a = k*2*math.pi/steps
            x, y = 360+math.cos(a)*ring*20, 240+math.sin(a)*ring*20
            if free(x, y):
                p.update(x=x, y=y, vx=0, vy=0, out=False)
                return
    p.update(x=360, y=240, vx=0, vy=0, out=False)


def clear_at(b, seat, x):
    return all(not q["n"] or q["out"] or math.hypot(q["x"]-x, q["y"]-base_y(seat)) >= CR+SR+.2 for q in b["pieces"])


def _slide(b, s):
    s["ticks"] += 1
    pieces = b["pieces"]
    for p in pieces:
        if p["out"]:
            continue
        p["x"] += p["vx"]*DT
        p["y"] += p["vy"]*DT
        r = CR if p["n"] else SR
        for axis, vel, lo, hi in (("x","vx",CX0+r,CX1-r), ("y","vy",CY0+r,CY1-r)):
            if p[axis] < lo:
                p[axis] = lo
                if p[vel] < 0:
                    p[vel] *= -.78
            if p[axis] > hi:
                p[axis] = hi
                if p[vel] > 0:
                    p[vel] *= -.78
    for i, a in enumerate(pieces):
        if a["out"]:
            continue
        ra = CR if a["n"] else SR
        for j in range(i+1, len(pieces)):
            q = pieces[j]
            if q["out"]:
                continue
            dx, dy = q["x"]-a["x"], q["y"]-a["y"]
            m = ra+CR
            if dx > m or dx < -m or dy > m or dy < -m:
                continue
            d = math.sqrt(dx*dx+dy*dy)
            if d >= m:
                continue
            if d < 1e-8:
                dx, dy, d = 1, 0, 1
            nx, ny, sep = dx/d, dy/d, (m-d+.001)/2
            a["x"] -= nx*sep
            a["y"] -= ny*sep
            q["x"] += nx*sep
            q["y"] += ny*sep
            rel = (a["vx"]-q["vx"])*nx+(a["vy"]-q["vy"])*ny
            if rel <= 0:
                continue
            ma = 1 if a["n"] else MASS
            t = rel*1.92/(1/ma+1)
            a["vx"] -= nx*t/ma
            a["vy"] -= ny*t/ma
            q["vx"] += nx*t
            q["vy"] += ny*t
    moving = False
    for p in pieces:
        if p["out"]:
            continue
        if any((p["x"]-x)*(p["x"]-x)+(p["y"]-y)*(p["y"]-y) < 196 for x, y in POCKETS):
            p.update(out=True, vx=0, vy=0)
            s["pots"].append(p["n"])
            continue
        speed = math.sqrt(p["vx"]*p["vx"]+p["vy"]*p["vy"])
        v = max(0, speed-SLOW)
        f = v/speed if speed > 0 else 0
        p["vx"] *= f
        p["vy"] *= f
        if v < 4:
            p["vx"] = p["vy"] = 0
        else:
            moving = True
    s["quiet"] = 0 if moving else s["quiet"]+1
    return s["quiet"] >= 8 or s["ticks"] >= 1200


def carrom_settle(b, s):
    seat, other, pots = s["seat"], 3-s["seat"], s["pots"]
    own = [n for n in pots if side(n) == seat]
    queen, foul, keep = 1 in pots, 0 in pots, False
    pieces = b["pieces"]
    for p in pieces:
        p["vx"] = p["vy"] = 0
    pieces[0]["out"] = True
    b["shots"] += 1
    b["last_shot"] = s["a"]
    if foul:
        for n in own:
            _open_spot(b, pieces[n])
        debt = next((p for p in pieces if side(p["n"]) == seat and p["out"]), None)
        if debt:
            _open_spot(b, debt)
        if queen or b["due"] == seat:
            _open_spot(b, pieces[1])
            b["due"] = 0
        note = "Striker pocketed, a coin comes back"
    elif queen:
        keep = True
        if own:
            b["queen"], note = seat, "Queen covered!"
        else:
            b["due"], note = seat, "Queen! Now cover it with your own coin"
    elif b["due"] == seat:
        b["due"] = 0
        if own:
            b["queen"], keep, note = seat, True, "Queen covered!"
        else:
            _open_spot(b, pieces[1])
            note = "Queen not covered, it comes back"
    elif own:
        keep, note = True, "Coin pocketed, play again"
    else:
        note = "Opponent's coin pocketed" if pots else "Turn changed"
    for p in (seat, other):
        if b["winner"] is not None or left_of(b, p):
            continue
        if b["queen"]:
            b["winner"], b["reason"], note = p, "all coins pocketed", "All coins pocketed!"
        else:
            _open_spot(b, next(q for q in pieces if side(q["n"]) == p))
            if p == seat and b["due"] != seat:
                keep, note = False, "Take the queen before your last coin"
    b["turn"], b["message"] = seat if keep else other, note
    if b["winner"] is None and b["shots"] >= 160:
        x, y = left_of(b, 1), left_of(b, 2)
        b.update(winner=0 if x == y else 1 if x < y else 2, reason="shot limit", message="Shot limit reached")


def carrom_apply(b, seat, a):
    x, angle, power = a.get("x"), a.get("angle"), a.get("power")
    if (a.get("type") != "shot" or not whole(x) or not whole(angle) or not whole(power)
            or not 230 <= x <= 490 or not 0 <= angle < 3600 or not 10 <= power <= 100):
        raise ValueError("Invalid shot")
    if not clear_at(b, seat, x) and any(clear_at(b, seat, v) for v in range(230, 491)):
        raise ValueError("The striker touches a coin")
    q, v = angle*math.pi/1800, power*11
    b["pieces"][0].update(x=x, y=base_y(seat), vx=math.cos(q)*v, vy=math.sin(q)*v, out=False)
    s = {"seat": seat, "pots": [], "ticks": 0, "quiet": 0,
         "a": {"type": "shot", "x": x, "angle": angle, "power": power}}
    while not _slide(b, s):
        pass
    carrom_settle(b, s)


# ---- Cricket ----
BALLS, WICKETS = 12, 3


def new_ball(rng, pace=1000):
    return {"time": pace+rng(6)*60, "line": rng(3)-1, "stumps": 1 if rng(100) < 60 else 0,
            "gap": rng(3), "luck": rng(100)}


def cricket_initial(rng):
    return {"innings": [{"runs": 0, "balls": 0, "out": 0, "log": []} for _ in range(2)],
            "turn": 1, "target": None, "next": new_ball(rng), "winner": None, "last": None,
            "count": 0, "message": "Two overs, three wickets", "reason": ""}


def ball_result(n, error, way):
    a = 999 if error is None else abs(error)
    is_open, k = way == n["gap"], n["luck"]
    if a > 170:
        return (0, 1, "BOWLED!") if n["stumps"] else (0, 0, "Missed")
    if a <= 35:
        return (6, 0, "SIX!") if is_open or k < 60 else (4, 0, "FOUR!")
    if a <= 75:
        if is_open:
            return 4, 0, "FOUR!"
        return (2, 0, "Two runs") if k < 45 else (1, 0, "One run") if k < 92 else (0, 1, "CAUGHT!")
    if a <= 120:
        if is_open:
            return (2, 0, "Two runs") if k < 60 else (1, 0, "One run")
        return (1, 0, "One run") if k < 55 else (0, 0, "Straight to the fielder") if k < 85 else (0, 1, "CAUGHT!")
    return (1, 0, "Edged, one run") if k < 30 else (0, 0, "Edged") if k < 65 else (0, 1, "CAUGHT!")


def cricket_apply(b, seat, a, rng):
    error, way = a.get("error"), a.get("dir")
    if (a.get("type") != "ball" or not (error is None or whole(error) and -900 <= error <= 900)
            or not whole(way) or way not in (0, 1, 2)):
        raise ValueError("Invalid stroke")
    runs, out, text = ball_result(b["next"], error, way)
    i = b["innings"][seat-1]
    i["runs"] += runs
    i["balls"] += 1
    i["out"] += out
    i["log"].append("W" if out else str(runs))
    b["last"] = {"runs": runs, "out": out, "text": text, "seat": seat, "dir": way, "error": error, "ball": b["next"]}
    b["count"] += 1
    b["message"] = text
    if b["target"] is not None and i["runs"] >= b["target"]:
        b.update(winner=seat, reason="target reached")
    elif i["balls"] >= BALLS or i["out"] >= WICKETS:
        if b["target"] is None:
            b["target"], b["turn"] = i["runs"]+1, 3-seat
            b["message"] = "Innings over. Target "+str(b["target"])
        else:
            b["winner"] = 0 if i["runs"] == b["target"]-1 else 3-seat
            b["reason"] = "target defended" if b["winner"] else "scores level"
    b["next"] = new_ball(rng)


# ---- shared entry points ----
def initial(game, rng):
    if game == "four":
        return four_initial()
    if game == "carrom":
        return carrom_initial()
    if game == "paanch":
        return paanch_initial(rng)
    if game == "cricket":
        return cricket_initial(rng)
    raise ValueError("Unsupported online game")


def apply(game, b, seat, action, rng):
    if b["winner"] is not None or b["turn"] != seat:
        raise ValueError("Not your turn")
    if not isinstance(action, dict):
        raise ValueError("Invalid action")
    if game == "four":
        four_apply(b, seat, action)
    elif game == "carrom":
        carrom_apply(b, seat, action)
    elif game == "paanch":
        paanch_apply(b, seat, action, rng)
    elif game == "cricket":
        cricket_apply(b, seat, action, rng)
    else:
        raise ValueError("Unsupported online game")


def points(game, b, seat):
    won = b["winner"] == seat
    if game == "four":
        return 300 if won else 100 if b["winner"] == 0 else 0
    if game == "carrom":
        return (9-left_of(b, seat))*50 + (150 if b["queen"] == seat else 0) + (300 if won else 0)
    if game == "paanch":
        return line_count(b, seat)*200 + (300 if won else 0)
    return b["innings"][seat-1]["runs"]*10 + (100 if won else 0)


def public(game, b, seat):
    """What one player may see: never the other hand, nor the cards still to come."""
    if game != "paanch":
        return b
    seen = dict(b, deck=[], gone=[], hands=list(b["hands"]))
    seen["hands"][2-seat] = ["??"]*len(b["hands"][2-seat])
    return seen
