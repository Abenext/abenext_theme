import frappe


@frappe.whitelist()
def switch_theme(theme):
    native = {"light": "Light", "dark": "Dark", "automatic": "Automatic"}
    custom = {"water", "abenext", "amna", "royal", "emerald", "titanium", "channeltek", "test"}
    if not isinstance(theme, str):
        frappe.throw("Invalid desk theme")
    key = theme.lower()
    if key not in native and key not in custom:
        frappe.throw("Invalid desk theme")
    # Keep Frappe's original Select values for the native themes.
    theme = native.get(key, key)
    user = frappe.session.user
    frappe.db.set_value("User", user, "desk_theme", theme)
    # The next Desk render must see this preference, not a cached bootinfo.
    frappe.clear_cache(user=user)
    frappe.local.response.message = theme
    return theme
