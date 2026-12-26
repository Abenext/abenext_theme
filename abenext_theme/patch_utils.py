import frappe

THEME_OPTIONS = "Light\nDark\nAutomatic\nwater\nabenext\namna\nroyal\nemerald\ntitanium\nchanneltek\ntest"
# Frappe's cache keys are site-scoped. A versioned, expiring marker avoids
# querying Property Setter on every authenticated and guest request.
CACHE_KEY = "abenext:desk-theme-options:v2"
CACHE_TTL = 300


def ensure_custom_themes_allowed():
    if not frappe.request:
        return

    cache = None
    try:
        cache = frappe.cache()
        if cache.get_value(CACHE_KEY, expires=True) == THEME_OPTIONS:
            return
    except Exception:
        # If Redis is temporarily unavailable, retain the original DB check.
        cache = None

    existing = frappe.db.get_value(
        "Property Setter",
        {"doc_type": "User", "field_name": "desk_theme", "property": "options"},
        ["name", "value"],
        as_dict=True,
    )
    if not existing:
        ps = frappe.get_doc({
            "doctype": "Property Setter",
            "doctype_or_field": "DocField",
            "doc_type": "User",
            "field_name": "desk_theme",
            "property": "options",
            "value": THEME_OPTIONS,
            "property_type": "Select",
        })
        ps.insert(ignore_permissions=True)
        frappe.db.commit()
        frappe.clear_cache(doctype="User")
    elif existing.value != THEME_OPTIONS:
        frappe.db.set_value("Property Setter", existing.name, "value", THEME_OPTIONS)
        frappe.db.commit()
        frappe.clear_cache(doctype="User")

    # Mark only after the check or repair succeeds. A later cache expiry
    # rechecks the property setter in case another app has changed it.
    if cache is not None:
        try:
            cache.set_value(CACHE_KEY, THEME_OPTIONS, expires_in_sec=CACHE_TTL)
        except Exception:
            pass
