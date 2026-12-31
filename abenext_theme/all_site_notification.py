"""Central, deliberately public announcements; remote sites fetch only the feed.

Only a site explicitly configured as publisher can publish. Do not use this
channel for confidential or individual notices. No ERP cookies, tokens, user
IDs, or transaction data are forwarded to the central site.
"""
import json
import re
from datetime import date
from urllib.parse import quote

import frappe
import requests
from frappe.utils import today

DOCTYPE = "All Site Notification"
CENTRAL_URL = "https://abenext.com/api/method/abenext_theme.all_site_notification.published"
PUBLISHER_CONFIG = "abenext_notification_publisher"
CACHE_KEY = "abenext:all-site-notification:v1"
MAX_NOTICES = 10
CACHE_SECONDS = 300  # one request to the publisher per site in five minutes
MAX_TEXT = 500
MAX_BYTES = 65536
IMAGE_HOST = "https://abenext.com"
IMAGE = re.compile(r"/files/[^\"'<>\\?#\r\n]{1,180}\.(?:png|jpe?g|webp|gif)", re.I)


def is_publisher():
    return frappe.conf.get(PUBLISHER_CONFIG) in (1, "1", True)


def require_publisher():
    if not is_publisher():
        frappe.throw("Manage All Site Notification on the central Abenext publisher site.", frappe.PermissionError)
    frappe.only_for("System Manager")


def has_permission(doc=None, user=None, ptype=None, **kwargs):
    # False denies document access on consumers; None defers to role permissions.
    if not is_publisher():
        return False
    return None


def _clean_rows(rows):
    if not isinstance(rows, list):
        raise ValueError("Invalid notification list")
    clean = []
    for row in rows[:MAX_NOTICES]:
        if not isinstance(row, dict):
            raise ValueError("Invalid notification")
        notification, day = row.get("notification"), row.get("date")
        if not isinstance(notification, str) or not notification.strip() or len(notification) > MAX_TEXT:
            raise ValueError("Invalid notification text")
        day = str(day)
        if len(day) != 10 or date.fromisoformat(day).isoformat() != day:
            raise ValueError("Invalid notification date")
        item = {"notification": notification.strip(), "date": day}
        # Only a public file of the publisher; anything else is left out, the words stay.
        image = row.get("image")
        if isinstance(image, str):
            path = image[len(IMAGE_HOST):] if image.startswith(IMAGE_HOST + "/") else image
            if IMAGE.fullmatch(path) and ".." not in path:
                item["image"] = IMAGE_HOST + quote(path, safe="/%")
        clean.append(item)
    return clean


def _local_feed():
    day = today()
    # The Image field arrives with the DocType; before that an attached picture is used.
    fields = ["name", "notification", "date"] + (["image"] if frappe.db.has_column(DOCTYPE, "image") else [])
    rows = frappe.get_all(
        DOCTYPE,
        filters={"status": "Active", "date": ["<=", day]},
        or_filters=[["end_date", "is", "not set"], ["end_date", ">=", day]],
        fields=fields,
        order_by="date desc, modified desc, name desc",
        limit_page_length=MAX_NOTICES,
    )
    missing = [row["name"] for row in rows if not row.get("image")]
    if missing:
        attached = _attached_pictures(missing)
        for row in rows:
            row["image"] = row.get("image") or attached.get(row["name"])
    return _clean_rows(rows)


def _attached_pictures(names):
    """The newest public picture in each notice's Attachments. Private files are never used."""
    files = frappe.get_all("File", filters={"attached_to_doctype": DOCTYPE, "attached_to_name": ["in", names], "is_private": 0},
                           fields=["attached_to_name", "file_url"], order_by="creation asc", limit_page_length=0)
    return {f["attached_to_name"]: f["file_url"] for f in files if IMAGE.fullmatch(f["file_url"] or "")}


@frappe.whitelist(allow_guest=True, methods=["GET"])
def published():
    """Public read-only feed. Return no private fields, even for administrators."""
    if not is_publisher():
        return {"available": False, "notices": []}
    return {"available": True, "notices": _local_feed()}


def _download():
    # Fixed HTTPS destination, TLS verified, no redirects, no netrc credentials,
    # no caller-provided URLs, bounded response, and no forwarding of ERP data.
    with requests.Session() as session:
        session.trust_env = False
        with session.get(
            CENTRAL_URL,
            headers={"Accept": "application/json", "User-Agent": "Abenext-Announcement/1"},
            timeout=(2, 3),
            allow_redirects=False,
            stream=True,
        ) as response:
            if response.status_code != 200 or "json" not in response.headers.get("Content-Type", "").lower():
                raise ValueError("Publisher unavailable")
            data = bytearray()
            for chunk in response.iter_content(chunk_size=4096):
                data.extend(chunk)
                if len(data) > MAX_BYTES:
                    raise ValueError("Publisher response too large")
            message = json.loads(data).get("message")
            if not isinstance(message, dict) or message.get("available") is not True:
                raise ValueError("Publisher not enabled")
            return {"available": True, "notices": _clean_rows(message.get("notices"))}


def _unavailable():
    return {"available": False, "notices": []}


def _remote_feed():
    # Site-local Redis TTL and short lock avoid one external request per user.
    # expires=True avoids caching a miss for the rest of this Frappe request.
    try:
        cache = frappe.cache()
        cached = cache.get_value(CACHE_KEY, expires=True)
        if cached is not None:
            return cached
        with cache.lock(cache.make_key(CACHE_KEY + ":refresh"), timeout=10, blocking_timeout=0.15):
            cached = cache.get_value(CACHE_KEY, expires=True)
            if cached is not None:
                return cached
            try:
                result = _download()
            except (requests.RequestException, ValueError, TypeError, AttributeError):
                result = _unavailable()
            cache.set_value(CACHE_KEY, result, expires_in_sec=CACHE_SECONDS)
            return result
    except Exception:
        # Notification availability must never interfere with normal Desk use.
        return _unavailable()


@frappe.whitelist(methods=["GET"])
def current():
    """Authenticated same-origin endpoint for Desk users on each site."""
    user = frappe.session.user
    if not user or user == "Guest":
        frappe.throw("ERP sign-in required.", frappe.PermissionError)
    if user != "Administrator" and frappe.db.get_value("User", user, "user_type") != "System User":
        frappe.throw("Desk access required.", frappe.PermissionError)
    if is_publisher():
        try:
            return {"available": True, "notices": _local_feed()}
        except Exception:
            return _unavailable()
    return _remote_feed()
