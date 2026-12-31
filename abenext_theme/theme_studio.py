"""Theme Studio: each user's own colours and sizes for the Abenext themes.

Saved per user in Frappe's user defaults, so they follow the user to any
computer. No DocType, no migration. Only checked values are stored or sent to
the browser, which turns them into a few CSS rules.
"""
import json
import re

import frappe

from abenext_theme.desk_engines import CUSTOM_THEMES, _versioned

DEFAULT_KEY = "abenext_theme_studio"
EDITOR = "/assets/abenext_theme/js/theme_studio_editor.js"
COLOURS = ("accent", "navStart", "navEnd")
NUMBERS = {"fieldHeight": (28, 44), "radius": (0, 16), "rowHeight": (32, 56)}
CHOICES = {"motion": ("off", "slow", "fast"), "stripes": ("off",)}
HEX = re.compile(r"#[0-9a-f]{6}")


def clean(settings):
    """Keep known, valid values. A missing value means "as the theme has it"."""
    result = {}
    if not isinstance(settings, dict):
        return result
    for key in COLOURS:
        value = settings.get(key)
        if isinstance(value, str) and HEX.fullmatch(value.lower()):
            result[key] = value.lower()
    for key, (low, high) in NUMBERS.items():
        value = settings.get(key)
        if type(value) is int and low <= value <= high:
            result[key] = value
    for key, allowed in CHOICES.items():
        if settings.get(key) in allowed:
            result[key] = settings[key]
    return result


def _saved(user):
    try:
        data = json.loads(frappe.defaults.get_user_default(DEFAULT_KEY, user) or "{}")
    except (TypeError, ValueError):
        return {}
    if not isinstance(data, dict):
        return {}
    result = {theme: clean(value) for theme, value in data.items() if theme in CUSTOM_THEMES}
    return {theme: value for theme, value in result.items() if value}


def extend_boot(bootinfo):
    """Runs on every Desk load, after Frappe's cached boot data."""
    try:
        user = frappe.session.user
        if user and user != "Guest":
            bootinfo["abenext_studio"] = {"saved": _saved(user), "editor": _versioned(EDITOR)}
    except Exception:
        # Personal colours must never keep a user out of the Desk.
        frappe.logger().warning("Theme Studio settings could not be read", exc_info=True)


@frappe.whitelist(methods=["POST"])
def save(theme, settings=None):
    """Save the signed-in user's own settings for one theme. Empty means reset."""
    user = frappe.session.user
    if not user or user == "Guest":
        frappe.throw("Please sign in.", frappe.PermissionError)
    if theme not in CUSTOM_THEMES:
        frappe.throw("Unknown theme")
    if isinstance(settings, str):
        try:
            settings = json.loads(settings) if len(settings) < 2000 else None
        except ValueError:
            settings = None
    data = _saved(user)
    data.pop(theme, None)
    value = clean(settings)
    if value:
        data[theme] = value
    frappe.defaults.set_user_default(DEFAULT_KEY, json.dumps(data, separators=(",", ":")), user)
    return data
