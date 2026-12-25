"""User-scoped casual game results. All scores are client-reported."""
import hashlib
import json
import re

import frappe
from frappe.sessions import get_csrf_token
from frappe.utils import now_datetime

GAMES = {"snake", "space", "car", "cards", "brick", "fruit", "bubble", "galaxy", "hockey", "fighter", "pinball", "tiles", "tic", "mines", "ludo", "chess", "runner"}  # Keep legacy rounds syncable.
DT = "Abenext Game Round"


def profile_key(user):
    # Namespace only, never an authentication credential.
    return hashlib.sha256((frappe.local.site + "\0" + user).encode()).hexdigest()


def _user():
    user = frappe.session.user
    if not user or user == "Guest" or (user != "Administrator" and frappe.db.get_value("User", user, "user_type") != "System User"):
        frappe.throw("Sign in to ERP to sync game records.", frappe.PermissionError)
    return user


def _summary(user):
    rows = frappe.get_all(DT, filters={"player": user}, fields=["game", "count(name) as played", "sum(seconds) as seconds", "sum(won) as wins", "sum(lost) as losses", "max(score) as best", "max(level) as level"], group_by="game", order_by="game", limit_page_length=0)
    card = frappe.get_all(DT, filters={"player": user, "game": "cards", "won": 1}, fields=["min(score) as best"], order_by="best asc", limit_page_length=1)
    result = {}
    for row in rows:
        result[row.game] = {k: int(row.get(k) or 0) for k in ("played", "seconds", "wins", "losses", "best", "level")}
        if row.game == "cards":
            result[row.game]["best"] = int(card[0].best) if card and card[0].best is not None else None
    return result


@frappe.whitelist(methods=["GET"])
def profile():
    user = _user()
    return {"profile": profile_key(user), "display_name": frappe.db.get_value("User", user, "full_name") or user, "csrf": get_csrf_token(), "stats": _summary(user)}


def _validated(row):
    if not isinstance(row, dict) or not isinstance(row.get("game"), str) or row["game"] not in GAMES:
        raise ValueError("Unknown game")
    rid = row.get("id")
    if not isinstance(rid, str) or not re.fullmatch(r"[0-9a-f]{32}", rid):
        raise ValueError("Invalid round ID")
    score, seconds = row.get("score"), row.get("seconds")
    if type(score) is not int or not 0 <= score <= 100000000 or type(seconds) is not int or not 0 <= seconds <= 86400:
        raise ValueError("Invalid game result")
    outcome = row.get("outcome")
    if outcome not in ("won", "lost", "draw", "abandoned"):
        raise ValueError("Invalid outcome")
    if row["game"] == "cards" and outcome == "won" and not 8 <= score <= 100000:
        raise ValueError("Invalid card score")
    level = row.get("level", 1)
    if type(level) is not int or not 1 <= level <= 10:
        raise ValueError("Invalid level")
    return rid, row["game"], score, seconds, outcome, level


@frappe.whitelist(methods=["POST"])
def sync(profile_id, rounds):
    user = _user()
    if profile_id != profile_key(user):
        frappe.throw("The active ERP account has changed. No scores were synced.", frappe.PermissionError)
    try:
        if not isinstance(rounds, str) or len(rounds) > 40000:
            raise ValueError("Batch too large")
        rows = json.loads(rounds)
        if not isinstance(rows, list) or len(rows) > 100:
            raise ValueError("Batch too large")
        values = [_validated(row) for row in rows]
    except (ValueError, TypeError) as exc:
        frappe.throw("Invalid game batch: " + str(exc))
    ack = []
    for rid, game, score, seconds, outcome, level in values:
        key = hashlib.sha256((user + "\0" + rid).encode()).hexdigest()
        # One deterministic primary key per user and round. Retrying a batch
        # cannot increment totals twice. No arbitrary caller-supplied fields.
        doc = frappe.get_doc({"doctype": DT, "name": key, "player": user, "game": game, "score": score, "seconds": seconds, "level": level, "outcome": outcome, "won": int(outcome == "won"), "lost": int(outcome == "lost")})
        stamp = now_datetime()
        doc.owner = doc.modified_by = user
        doc.creation = doc.modified = stamp
        doc.docstatus = 0
        doc.db_insert(ignore_if_duplicate=True)
        ack.append(rid)
    return {"ack": ack, "stats": _summary(user)}


@frappe.whitelist(methods=["GET"])
def leaderboard(game):
    user = _user()
    if not isinstance(game, str) or game not in GAMES:
        frappe.throw("Unknown game")
    filters = {"game": game}
    if game == "cards":
        filters["won"] = 1
    agg = "min" if game == "cards" else "max"
    rows = frappe.get_all(DT, filters=filters, fields=["player", f"{agg}(score) as best"], group_by="player", order_by="best asc, player asc" if game == "cards" else "best desc, player asc", limit_page_length=20)
    return [{"rank": i + 1, "player": "You" if row.player == user else "Player " + profile_key(row.player)[:8].upper(), "best": int(row.best)} for i, row in enumerate(rows)]
