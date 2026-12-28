"""Desk boot metadata for game profiles and login branding."""

import frappe


def set_desk_metadata(bootinfo):
    """Preserve game profile and login branding without Company splash queries."""
    bootinfo.abenext_login_brand = {}

    # Opaque local game namespace; not a login or API credential.
    try:
        if frappe.session.user != "Guest":
            from abenext_theme.game_zone import profile_key

            bootinfo.abenext_game_profile = profile_key(frappe.session.user)
    except Exception:
        pass

    # Match the native login page logo, independently of the user Company.
    try:
        if frappe.session.user != "Guest":
            from frappe.core.doctype.navbar_settings.navbar_settings import get_app_logo

            bootinfo.abenext_login_brand = {
                "logo": get_app_logo(),
                "name": frappe.get_website_settings("app_name") or frappe.get_system_settings("app_name") or "ERP",
            }
    except Exception:
        # Optional preview branding must not interrupt Desk boot.
        pass
