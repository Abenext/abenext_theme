"""Select only the saved consolidated Desk stylesheet, or an explicit Lite fallback.

Desk-only, request-local asset lists. No database reads or user setting writes.
Native Frappe themes keep their native CSS.
"""
import os
from urllib.parse import urlsplit

import frappe

FAST_SWITCHER = "/assets/abenext_theme/js/abenext_theme_switcher_v7.js"
FAST_GAME = "/assets/abenext_theme/js/game_launcher_v7.js"
DESIGN_EVENTS = "/assets/abenext_theme/js/desk_design_events.js"
STUDIO = "/assets/abenext_theme/js/theme_studio.js"
NOTICE = "/assets/abenext_theme/js/all_site_notification.js"
LITE_CSS = "/assets/abenext_theme/css/themes/fast-desk-v1.css"

# Explicit Classic mode restores Test-only interactive preferences and sidebar
# enhancements. They still use legacy observers, so are not loaded by default.
CLASSIC_JS = [
    "/assets/abenext_theme/js/test_desk_v8.js",
    "/assets/abenext_theme/js/test_sidebar_modern_v2.js",
    "/assets/abenext_theme/js/test_sidebar_navigator_v2.js",
]

THEME_CSS = {
    "water": "/assets/abenext_theme/css/desk/water.css",
    "abenext": "/assets/abenext_theme/css/desk/abenext.css",
    "amna": "/assets/abenext_theme/css/desk/amna.css",
    "royal": "/assets/abenext_theme/css/desk/royal.css",
    "emerald": "/assets/abenext_theme/css/desk/emerald.css",
    "titanium": "/assets/abenext_theme/css/desk/titanium.css",
    "channeltek": "/assets/abenext_theme/css/desk/channeltek.css",
    "test": "/assets/abenext_theme/css/desk/test.css",
}
CUSTOM_THEMES = frozenset(THEME_CSS)


def _path(value):
    if not isinstance(value, str):
        return ""
    try:
        return urlsplit(value).path
    except ValueError:
        return ""


def _selected_context(context, request, user, configured_engine):
    if request is None or request.method != "GET" or not user or user == "Guest":
        return None
    if request.path != "/app" and not request.path.startswith("/app/"):
        return None
    theme = str(context.get("desk_theme") or "").lower()
    if theme not in THEME_CSS:
        return None
    scripts = context.get("include_js")
    styles = context.get("include_css")
    if not isinstance(scripts, (list, tuple)) or not isinstance(styles, (list, tuple)):
        return None
    if not any(_path(v) == FAST_SWITCHER for v in scripts):
        return None
    requested = request.args.get("abenext_engine")
    mode = requested if requested in ("fast", "classic", "lite") else configured_engine

    # One Abenext stylesheet per Desk. Remove stale paths from older
    # checkouts as well, while leaving Frappe and other apps untouched.
    managed_js = set(CLASSIC_JS) | {DESIGN_EVENTS, STUDIO, NOTICE}
    base_styles = [
        v for v in styles
        if not _path(v).startswith("/assets/abenext_theme/css/")
    ]
    base_scripts = [v for v in scripts if _path(v) not in managed_js]
    selected_css = LITE_CSS if mode == "lite" else THEME_CSS[theme]
    if mode != "lite":
        base_scripts.extend([DESIGN_EVENTS, STUDIO])
        if mode == "classic" and theme == "test":
            base_scripts.extend(CLASSIC_JS)
    base_scripts.append(NOTICE)
    return {
        "no_cache": 1,
        "include_css": base_styles + [selected_css],
        "include_js": base_scripts,
    }


def _versioned(url):
    """Add the file's own version. Bench serves /assets with a one-year browser
    cache, so an unversioned URL keeps giving users the previous file."""
    prefix = "/assets/abenext_theme/"
    if not isinstance(url, str) or not url.startswith(prefix) or "?" in url:
        return url
    try:
        stat = os.stat(os.path.join(os.path.dirname(__file__), "public", url[len(prefix):]))
    except OSError:
        return url
    return f"{url}?v={int(stat.st_mtime):x}{stat.st_size:x}"


def apply_selected_desk(context):
    request = getattr(frappe.local, "request", None)
    selected = _selected_context(
        context, request, frappe.session.user, frappe.conf.get("abenext_desk_engine", "fast")
    )
    if selected:
        for key in ("include_css", "include_js"):
            selected[key] = [_versioned(url) for url in selected[key]]
    return selected


@frappe.whitelist()
def switch_assets():
    """Files the theme picker needs to change the theme without reloading the Desk.

    Asked for when the picker opens, so the versions are always current. Lite and
    Classic load other files; there the picker reloads the Desk as before."""
    if frappe.conf.get("abenext_desk_engine", "fast") != "fast":
        return {}
    return {
        "css": {theme: _versioned(url) for theme, url in THEME_CSS.items()},
        "js": [_versioned(DESIGN_EVENTS), _versioned(STUDIO), _versioned(FAST_GAME)],
    }
