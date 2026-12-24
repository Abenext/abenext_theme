"""Route-specific appearance assets, without replacing authentication."""
import re

import frappe

from abenext_theme.login_design import _read

MARKER = b'id="abe-login-live-v2"'
CSS = b'\n<link rel="stylesheet" href="/assets/abenext_theme/css/themes/login-live-v2.css">\n'
SCRIPTS = (
    b'\n<script src="/assets/abenext_theme/js/login_designer_v6.js" defer></script>\n'
    b'<script id="abe-login-live-v2" src="/assets/abenext_theme/js/login_live_v2.js" defer></script>\n'
)


def include_login_assets(request=None, response=None):
    # Frappe v15 after_request receives the actual Werkzeug response.
    if request is None or response is None or request.method != "GET":
        return
    if request.path.rstrip("/") != "/login" or frappe.session.user != "Guest":
        return
    if request.args.get("abenext_login_default") == "1":
        return
    if response.status_code != 200 or response.mimetype != "text/html":
        return
    if response.direct_passthrough or response.is_streamed or response.headers.get("Content-Encoding"):
        return
    if not _read() and request.args.get("abenext_login_debug") != "1":
        return
    original = response.get_data()
    if MARKER in original:
        return
    heads = list(re.finditer(rb"</head\s*>", original, re.I))
    bodies = list(re.finditer(rb"</body\s*>", original, re.I))
    if not heads or not bodies:
        return
    head, body = heads[-1].start(), bodies[-1].start()
    if head >= body:
        return
    response.set_data(original[:head] + CSS + original[head:body] + SCRIPTS + original[body:])
    response.headers["Cache-Control"] = "private, no-store"
    response.headers.pop("ETag", None)
    response.headers.pop("Content-MD5", None)
    response.headers["X-ABE-Login-Design"] = "loader-included"
