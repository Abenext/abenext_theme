"""Pure social/competition helpers (no Frappe dependency)."""
from datetime import timedelta

XP_WIN = 100
XP_DRAW = 50
XP_LOSS = 20
XP_LEVEL = 250


def period_start(now, period):
    day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    if period == "today":
        return day
    if period == "week":
        return day-timedelta(days=day.weekday())
    if period == "all":
        return None
    raise ValueError("Unknown ranking period")


def profile(rows):
    totals = {k: sum(int(r.get(k) or 0) for r in rows) for k in ("played", "wins", "draws", "losses")}
    xp = totals["wins"]*XP_WIN + totals["draws"]*XP_DRAW + totals["losses"]*XP_LOSS
    games_won = sum(1 for r in rows if int(r.get("wins") or 0) > 0)
    badges = [
        ("First Match", totals["played"] >= 1),
        ("First Victory", totals["wins"] >= 1),
        ("Arcade Regular", totals["played"] >= 10),
        ("Champion", totals["wins"] >= 10),
        ("All-Rounder", games_won >= 5),
        ("XP Master", xp >= 1000),
    ]
    return dict(totals, xp=xp, level=xp//XP_LEVEL+1, progress=xp % XP_LEVEL,
                next_level=XP_LEVEL, badges=[{"name": n, "unlocked": ok} for n, ok in badges])


def transition(status, expired, role, decision):
    """Only a recipient may accept/decline; only a sender may cancel."""
    if role not in ("sender", "recipient"):
        raise ValueError("Not your challenge")
    allowed = ("accept", "decline") if role == "recipient" else ("cancel",)
    if decision not in allowed:
        raise ValueError("Action not allowed")
    target = {"accept": "Accepted", "decline": "Declined", "cancel": "Cancelled"}[decision]
    if status == target:
        return target
    if expired or status != "Pending":
        raise ValueError("Challenge is closed or expired")
    return target
