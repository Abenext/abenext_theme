"""Opt-in Desk performance comparison, without writing user/site settings."""
from urllib.parse import urlsplit

import frappe

from abenext_theme.desk_engines import NOTICE, _versioned


def _is_theme_asset(value):
    if not isinstance(value, str):
        return False
    try:
        return urlsplit(value).path.startswith("/assets/abenext_theme/")
    except ValueError:
        return False


def _comparison_context(context, request, user):
    if request is None or request.method != "GET" or not user or user == "Guest":
        return None
    if request.path != "/app" and not request.path.startswith("/app/"):
        return None
    mode = request.args.get("abenext_test")
    if mode not in ("native", "css"):
        return None
    boot = context.get("boot")
    scripts = context.get("include_js")
    styles = context.get("include_css")
    if not isinstance(boot, dict) or not isinstance(scripts, (list, tuple)) or not isinstance(styles, (list, tuple)):
        return None

    # The v15 website context hook runs after app.get_context and before
    # HTML generation. Copy lists/boot so no cached hooks or settings change.
    result = {
        "no_cache": 1,
        "include_js": [path for path in scripts if not _is_theme_asset(path)],
    }
    if mode == "native":
        result["include_css"] = [path for path in styles if not _is_theme_asset(path)]
        result["desk_theme"] = "Light"
        result["boot"] = dict(boot, desk_theme="Light")
    return result


def apply_desk_comparison(context):
    """Return request-local overrides only for an explicit signed-in Desk test."""
    request = getattr(frappe.local, "request", None)
    if request is None or request.args.get("abenext_test") not in ("native", "css"):
        return None
    return _comparison_context(context, request, frappe.session.user)


NATIVE_THEMES = {"light", "dark", "automatic"}
SWITCHER_PATH = "/assets/abenext_theme/js/abenext_theme_switcher_v7.js"


def apply_native_desk_assets(context):
    """Keep native Desk genuinely lightweight, while retaining the theme picker."""
    request = getattr(frappe.local, "request", None)
    if request is None or request.method != "GET" or frappe.session.user == "Guest":
        return None
    if request.path != "/app" and not request.path.startswith("/app/"):
        return None
    # Explicit comparison modes keep their original behavior.
    if request.args.get("abenext_test") in ("native", "css"):
        return None
    if str(context.get("desk_theme") or "").lower() not in NATIVE_THEMES:
        return None
    scripts = context.get("include_js")
    styles = context.get("include_css")
    if not isinstance(scripts, (list, tuple)) or not isinstance(styles, (list, tuple)):
        return None
    return {
        "no_cache": 1,
        "include_css": [path for path in styles if not _is_theme_asset(path)],
        "include_js": [
            _versioned(path) for path in scripts
            if not _is_theme_asset(path) or urlsplit(path).path == SWITCHER_PATH
        ] + [_versioned(NOTICE)],
    }
