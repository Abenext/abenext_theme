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
    # Frappe reads this field again for every Desk load, so clearing the user's
    # whole cache is not needed; it only made the next page load slow.
    frappe.clear_document_cache("User", user)
    frappe.local.response.message = theme
    return theme
