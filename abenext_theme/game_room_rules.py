"""Server-authoritative board rules. Pure functions, independent of ERP data."""
SAFE = {0, 8, 13, 21, 26, 34, 39, 47}
LINES = ((0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6))


def initial(game):
    if game == "tic":
        return {"board": [0]*9, "turn": 1, "winner": None}
    if game == "ludo":
        return {"tokens": [[-1]*4, [-1]*4], "turn": 1, "dice": 0,
                "phase": "roll", "winner": None, "message": "Roll the dice"}
    raise ValueError("Unsupported online game")


def legal_tokens(b):
    return [i for i, p in enumerate(b["tokens"][b["turn"]-1])
            if (p == -1 and b["dice"] == 6) or (0 <= p < 57 and p+b["dice"] <= 57)]


def apply(game, b, seat, action, roll):
    if b["winner"] is not None or b["turn"] != seat:
        raise ValueError("Not your turn")
    if not isinstance(action, dict):
        raise ValueError("Invalid action")
    kind, i = action.get("type"), action.get("index")
    if game == "tic":
        if kind != "move" or type(i) is not int or not 0 <= i < 9 or b["board"][i]:
            raise ValueError("Invalid square")
        b["board"][i] = seat
        line = next((a for a in LINES if all(b["board"][j] == seat for j in a)), None)
        if line:
            b["winner"] = seat
            b["line"] = list(line)
        elif all(b["board"]):
            b["winner"] = 0
        else:
            b["turn"] = 3-seat
        return
    if game != "ludo":
        raise ValueError("Unsupported game")
    if kind == "roll" and b["phase"] == "roll":
        d = roll()
        if type(d) is not int or not 1 <= d <= 6:
            raise ValueError("Invalid server die")
        b["dice"], b["phase"] = d, "move"
        if not legal_tokens(b):
            b["turn"], b["phase"] = 3-seat, "roll"
            b["message"] = "No legal move · roll " + str(d)
        else:
            b["message"] = "Choose a token"
        return
    if kind != "move" or b["phase"] != "move" or type(i) is not int or i not in legal_tokens(b):
        raise ValueError("Invalid token move")
    t, other = seat-1, 2-seat
    p = b["tokens"][t][i]
    v = 0 if p == -1 else p+b["dice"]
    b["tokens"][t][i] = v
    captured = False
    if v < 52:
        cell = (v+t*26) % 52
        if cell not in SAFE:
            for j, q in enumerate(b["tokens"][other]):
                if 0 <= q < 52 and (q+other*26) % 52 == cell:
                    b["tokens"][other][j] = -1
                    captured = True
    if all(p == 57 for p in b["tokens"][t]):
        b["winner"], b["phase"], b["message"] = seat, "over", "All tokens home!"
        return
    if b["dice"] != 6 and not captured:
        b["turn"] = 3-seat
    b["phase"] = "roll"
    b["message"] = "Captured! Roll again" if captured else "Six! Roll again" if b["dice"] == 6 else "Roll the dice"
