"""Opt-in arcade presence and private, same-site challenges.
No employee directory, emails, other ERP activity, or external messaging.
"""
import re
import secrets
from datetime import timedelta

import frappe
from frappe.utils import now_datetime, get_datetime
from abenext_theme.game_zone import _user, profile_key
from abenext_theme import game_rooms as rooms
from abenext_theme import game_social_rules as logic

PRESENCE = "Abenext Arcade Presence"
INVITE = "Abenext Game Challenge"
TTL = 75
INVITE_MINUTES = 10


def _identity(profile_id=None):
    user = _user()
    if not _enabled(user):
        frappe.throw("An enabled ERP user is required.", frappe.PermissionError)
    if profile_id is not None and profile_id != profile_key(user):
        frappe.throw("ERP account changed.", frappe.PermissionError)
    return user


def _enabled(user):
    if not user or user == "Guest":
        return False
    row = frappe.db.get_value("User", user, ["enabled", "user_type"], as_dict=True)
    return bool(row and row.enabled and (user == "Administrator" or row.user_type == "System User"))


def _require_profile(profile_id):
    if not isinstance(profile_id, str) or not re.fullmatch(r"[a-f0-9]{64}", profile_id):
        frappe.throw("Invalid ERP profile.", frappe.PermissionError)
    return _identity(profile_id)


def _presence(user):
    return frappe.db.get_value(PRESENCE, profile_key(user), ["player", "available_until"], as_dict=True)


def _available(user, now):
    row = _presence(user)
    return bool(row and row.player == user and get_datetime(row.available_until) > now)


def _challenge(code, lock=False):
    if not isinstance(code, str) or not re.fullmatch(r"[A-F0-9]{24}", code):
        frappe.throw("Invalid challenge.")
    rows = frappe.db.sql(
        "select name, sender, recipient, game, status, expires_at, room"
        " from `tabAbenext Game Challenge` where name=%s" + (" for update" if lock else ""),
        (code,), as_dict=True)
    if not rows:
        frappe.throw("Challenge not found.", frappe.DoesNotExistError)
    return rows[0]


def _participant(row, user):
    if row.sender == user:
        return "sender"
    if row.recipient == user:
        return "recipient"
    frappe.throw("Not your challenge.", frappe.PermissionError)


def _invite_view(row, user, now):
    role = _participant(row, user)
    other = row.recipient if role == "sender" else row.sender
    status = "Expired" if row.status == "Pending" and get_datetime(row.expires_at) <= now else row.status
    return {"id": row.name, "direction": "outgoing" if role == "sender" else "incoming",
            "player": rooms._display_name(other), "game": row.game, "status": status,
            "room": row.room if status == "Accepted" else None}


def _snapshot(user):
    now = now_datetime()
    available = _available(user, now)
    players = []
    if available:
        rows = frappe.db.sql(
            "select p.name, u.full_name from `tabAbenext Arcade Presence` p"
            " join `tabUser` u on u.name=p.player"
            " where p.available_until > %s and p.player != %s and u.enabled=1"
            " and (u.user_type='System User' or u.name='Administrator')"
            " order by p.available_until desc, p.name limit 50", (now, user), as_dict=True)
        players = [{"id": r.name, "name": (r.full_name or "Player "+r.name[:8].upper())[:120]} for r in rows]
    rows = frappe.db.sql(
        "select name, sender, recipient, game, status, expires_at, room"
        " from `tabAbenext Game Challenge`"
        " where (sender=%s or recipient=%s)"
        " and ((status='Pending' and expires_at>%s) or modified>%s)"
        " order by case when status='Pending' and expires_at>%s then 0 else 1 end, modified desc limit 40",
        (user, user, now, now-timedelta(hours=12), now), as_dict=True)
    return {"profile": profile_key(user), "available": available, "players": players,
            "challenges": [_invite_view(r, user, now) for r in rows]}


@frappe.whitelist(methods=["GET"])
def snapshot():
    return _snapshot(_identity())


@frappe.whitelist(methods=["POST"])
def availability(profile_id, available):
    user = _require_profile(profile_id)
    if available not in ("0", "1"):
        frappe.throw("Invalid availability.")
    now = now_datetime()
    name = profile_key(user)
    # Serialize one player's opt-in updates, including first creation.
    frappe.db.sql("select name from `tabUser` where name=%s for update", (user,))
    row = _presence(user)
    expiry = now+timedelta(seconds=TTL) if available == "1" else now
    if row:
        if available == "0" or get_datetime(row.available_until) < now+timedelta(seconds=45):
            frappe.db.set_value(PRESENCE, name, "available_until", expiry)
    elif available == "1":
        frappe.get_doc({"doctype": PRESENCE, "name": name, "player": user,
                        "available_until": expiry}).insert(ignore_permissions=True, set_name=name)
    return _snapshot(user)


@frappe.whitelist(methods=["POST"])
def challenge(profile_id, target, game):
    user = _require_profile(profile_id)
    if game not in rooms.ONLINE_GAMES or not isinstance(target, str) or not re.fullmatch(r"[a-f0-9]{64}", target):
        frappe.throw("Invalid player or game.")
    rooms._room_gate()
    now = now_datetime()
    target_row = frappe.db.get_value(PRESENCE, target, ["player", "available_until"], as_dict=True)
    if not _available(user, now):
        frappe.throw("Turn on availability before challenging a player.")
    if not target_row or not _enabled(target_row.player) or target_row.player == user or get_datetime(target_row.available_until) <= now:
        frappe.throw("That player is no longer available.")
    other = target_row.player
    # Bound invitation churn and prevent duplicate or reciprocal pending challenges.
    pending = frappe.db.sql(
        "select name, sender, recipient, game from `tabAbenext Game Challenge`"
        " where (sender in (%s,%s) or recipient in (%s,%s)) and status='Pending' and expires_at>%s for update",
        (user, other, user, other, now), as_dict=True)
    if any({r.sender, r.recipient} == {user, other} and r.game == game for r in pending):
        frappe.throw("A challenge for this game is already pending.")
    if sum(r.sender == user for r in pending) >= 3 or sum(r.recipient == other for r in pending) >= 5:
        frappe.throw("Too many pending challenges. Wait for a response or cancel one.")
    if frappe.db.count(INVITE, {"sender": user, "creation": [">=", now-timedelta(days=1)]}) >= 20:
        frappe.throw("Daily challenge limit reached.")
    code = secrets.token_hex(12).upper()
    doc = frappe.get_doc({"doctype": INVITE, "name": code, "sender": user, "recipient": other,
                          "game": game, "status": "Pending", "expires_at": now+timedelta(minutes=INVITE_MINUTES)})
    doc.insert(ignore_permissions=True, set_name=code)
    return _snapshot(user)


@frappe.whitelist(methods=["POST"])
def respond(profile_id, challenge_id, decision):
    user = _require_profile(profile_id)
    rooms._room_gate()
    row = _challenge(challenge_id, lock=True)
    role = _participant(row, user)
    now = now_datetime()
    try:
        status = logic.transition(row.status, get_datetime(row.expires_at) <= now, role, decision)
    except ValueError as exc:
        frappe.throw(str(exc))
    if row.status == "Pending":
        values = {"status": status}
        if status == "Accepted":
            if not _enabled(row.sender):
                frappe.throw("The challenger is no longer an enabled ERP user.")
            room = rooms._create_room(row.game, row.sender, opponent=row.recipient)
            values["room"] = room.name
        frappe.db.set_value(INVITE, row.name, values)
        row.update(values)
    return {"profile": profile_key(user), "challenge": _invite_view(row, user, now)}


def _rank_rows(user=None, game="all", start=None, limit=None):
    # Verify every round against its deterministic server-generated room ID.
    # This includes pre-existing online matches, but excludes client-reported solo scores.
    clauses = ["m.status='Finished'", "r.player=m.{seat}", "r.game=m.game",
               "r.outcome in ('won','lost','draw')"]
    values = []
    if user is not None:
        clauses.append("m.{seat}=%s")
        values.append(user)
    if game != "all":
        clauses.append("m.game=%s")
        values.append(game)
    if start is not None:
        clauses.append("r.creation>=%s")
        values.append(start)
    branches = []
    for i, seat in ((1, "player_one"), (2, "player_two")):
        branches.append(
            "select r.player, r.game, r.outcome from `tabAbenext Game Room` m"
            " join `tabAbenext Game Round` r on r.name=sha2(concat('room:',m.name,':"+str(i)+"'),256)"
            " where " + " and ".join(clauses).format(seat=seat))
    group = "game" if user is not None else "player"
    query = ("select "+group+", count(*) as played,"
             " sum(case when outcome='won' then 1 else 0 end) as wins,"
             " sum(case when outcome='draw' then 1 else 0 end) as draws,"
             " sum(case when outcome='lost' then 1 else 0 end) as losses,"
             " sum(case when outcome='won' then 100 when outcome='draw' then 50 else 20 end) as xp"
             " from ("+" union all ".join(branches)+") ranked group by "+group)
    if limit is not None:
        query += " order by xp desc, wins desc, "+group+" asc limit 20"
    return frappe.db.sql(query, tuple(values+values), as_dict=True)


@frappe.whitelist(methods=["GET"])
def competition(period="week", game="all"):
    user = _identity()
    if game != "all" and game not in rooms.ONLINE_GAMES:
        frappe.throw("Unknown game.")
    try:
        start = logic.period_start(now_datetime(), period)
    except ValueError as exc:
        frappe.throw(str(exc))
    rows = _rank_rows(game=game, start=start, limit=20)
    ranked = [{"rank": i+1, "player": "You" if r.player == user else "Player "+profile_key(r.player)[:8].upper(),
               **{k: int(r.get(k) or 0) for k in ("played", "wins", "draws", "losses", "xp")}}
              for i, r in enumerate(rows)]
    return {"profile": profile_key(user), "period": period, "game": game,
            "rankings": ranked, "progress": logic.profile(_rank_rows(user=user))}
