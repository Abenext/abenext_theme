"""Bounded, server-clocked casual live games. No client scores or time."""
import math
import random

GAMES = ("car", "hockey")
PER_PLAYER_INTERVAL = 0.20
HEARTBEAT = 2.0
ROAD_LENGTH = 1200.0


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def initial(game, seed):
    b = {"mode": "live", "phase": "ready", "winner": None, "reason": "",
         "turn": 0, "clock": 0.0, "last": 0.0, "start": 0.0,
         "seen": [0.0, 0.0], "points": [0, 0], "limit": 90 if game == "car" else 180}
    if game == "car":
        rng = random.Random(seed)
        b["road"] = [{"d": d, "lane": rng.randrange(3)} for d in range(65, 1160, 41)]
        b["players"] = [{"lane": 1.0, "target": 1, "d": 0.0, "slow": 0.0,
                         "hits": 0, "next": 0} for _ in range(2)]
        b["length"] = ROAD_LENGTH
    elif game == "hockey":
        b["players"] = [{"x": 170.0, "y": 240.0, "tx": 170.0, "ty": 240.0, "vx": 0.0, "vy": 0.0},
                        {"x": 550.0, "y": 240.0, "tx": 550.0, "ty": 240.0, "vx": 0.0, "vy": 0.0}]
        b["puck"] = {"x": 360.0, "y": 240.0, "vx": -230.0, "vy": 55.0}
        b["serve"] = 0.7
    else:
        raise ValueError("Unsupported live game")
    return b


def number(v, lo, hi):
    if type(v) not in (int, float) or not lo <= v <= hi or not math.isfinite(v):
        raise ValueError("Invalid control")
    return float(v)


def validate(game, seat, command):
    if type(seat) is not int or seat not in (1, 2) or not isinstance(command, dict):
        raise ValueError("Invalid live control")
    if game == "car":
        lane = command.get("lane")
        if type(lane) is not int or not 0 <= lane <= 2:
            raise ValueError("Invalid lane")
        return {"lane": lane}
    if game == "hockey":
        return {"x": number(command.get("x"), 0, 720),
                "y": number(command.get("y"), 0, 480)}
    raise ValueError("Unsupported live game")


def finish(b, winner, reason):
    b["winner"], b["reason"], b["phase"] = winner, reason, "over"


def compare(a, b, tolerance=0.001):
    return 0 if abs(a-b) <= tolerance else 1 if a > b else 2


def race_step(b, dt):
    for p in b["players"]:
        delta = p["target"] - p["lane"]
        p["lane"] += clamp(delta, -3.8*dt, 3.8*dt)
        p["slow"] = max(0.0, p["slow"]-dt)
        p["d"] = min(ROAD_LENGTH, p["d"] + (17.0 if p["slow"] else 37.0)*dt)
        while p["next"] < len(b["road"]) and b["road"][p["next"]]["d"] <= p["d"]:
            obstacle = b["road"][p["next"]]
            p["next"] += 1
            if abs(p["lane"]-obstacle["lane"]) < 0.43:
                p["hits"] += 1
                p["slow"] = 1.4
    b["points"] = [int(p["d"]) for p in b["players"]]
    a, z = [p["d"] for p in b["players"]]
    if max(a, z) >= ROAD_LENGTH:
        finish(b, compare(a, z), "finish line")


def hockey_step(b, dt):
    for i, p in enumerate(b["players"]):
        lo, hi = (50, 337) if i == 0 else (383, 670)
        dx = clamp(p["tx"], lo, hi)-p["x"]
        dy = clamp(p["ty"], 50, 430)-p["y"]
        scale = min(1.0, 620*dt/max(0.001, math.hypot(dx, dy)))
        p["vx"], p["vy"] = dx*scale/dt, dy*scale/dt
        p["x"] += dx*scale
        p["y"] += dy*scale
    if b["serve"] > 0:
        b["serve"] = max(0, b["serve"]-dt)
        return
    q = b["puck"]
    q["x"] += q["vx"]*dt
    q["y"] += q["vy"]*dt
    damping = 0.997**(dt*120)
    q["vx"] *= damping
    q["vy"] *= damping
    if q["y"] < 38:
        q["y"], q["vy"] = 38, abs(q["vy"])
    elif q["y"] > 442:
        q["y"], q["vy"] = 442, -abs(q["vy"])
    goal = abs(q["y"]-240) < 60
    if q["x"] < 38 and not goal:
        q["x"], q["vx"] = 38, abs(q["vx"])
    elif q["x"] > 682 and not goal:
        q["x"], q["vx"] = 682, -abs(q["vx"])
    for i, p in enumerate(b["players"]):
        dx, dy = q["x"]-p["x"], q["y"]-p["y"]
        dist = math.hypot(dx, dy)
        if dist >= 34:
            continue
        nx, ny = (dx/dist, dy/dist) if dist > 0.001 else (1.0 if i == 0 else -1.0, 0.0)
        q["x"], q["y"] = p["x"]+nx*34.2, p["y"]+ny*34.2
        rel = (q["vx"]-p["vx"])*nx+(q["vy"]-p["vy"])*ny
        if rel < 0:
            q["vx"] -= 1.85*rel*nx
            q["vy"] -= 1.85*rel*ny
        speed = math.hypot(q["vx"], q["vy"])
        if speed > 720:
            q["vx"] *= 720/speed
            q["vy"] *= 720/speed
    if goal and (q["x"] <= 8 or q["x"] >= 712):
        winner = 2 if q["x"] <= 8 else 1
        b["points"][winner-1] += 1
        if b["points"][winner-1] >= 5:
            finish(b, winner, "five goals")
            return
        b["puck"] = {"x": 360.0, "y": 240.0, "vx": 220.0 if winner == 1 else -220.0,
                     "vy": 70.0 if sum(b["points"]) % 2 else -70.0}
        b["serve"] = 0.9
    elif math.hypot(q["vx"], q["vy"]) < 35:
        q["vx"] += (1 if q["x"] < 360 else -1)*95*dt
        q["vy"] += 20*dt


def update(game, b, seat, command, now):
    """Called under a room row lock. Return False for rate-limited ticks."""
    command = validate(game, seat, command)
    i = seat-1
    if b["winner"] is not None or now-b["seen"][i] < PER_PLAYER_INTERVAL:
        return False
    b["seen"][i] = now
    both = all(t > 0 and 0 <= now-t <= HEARTBEAT for t in b["seen"])
    if not both:
        b["phase"] = "ready" if not b["clock"] else "paused"
        b["start"] = 0.0
    elif b["phase"] in ("ready", "paused") or now-b["last"] > 0.8:
        b["phase"], b["start"] = "countdown", now+3.0
    elif b["phase"] == "countdown" and now >= b["start"]:
        b["phase"] = "playing"
    elif b["phase"] == "playing":
        remaining = min(0.35, max(0.0, now-b["last"]), b["limit"]-b["clock"])
        while remaining > 1e-8 and b["winner"] is None:
            dt = min(1/120, remaining)
            b["clock"] += dt
            remaining -= dt
            if game == "car":
                race_step(b, dt)
            else:
                hockey_step(b, dt)
        if b["winner"] is None and b["clock"] >= b["limit"]-1e-6:
            finish(b, compare(*b["points"]), "time limit")
    b["last"] = now
    p = b["players"][i]
    if game == "car":
        p["target"] = command["lane"]
    else:
        p["tx"], p["ty"] = command["x"], command["y"]
    return True
