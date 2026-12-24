import frappe

@frappe.whitelist()
def switch_theme(theme):
    allowed = {"water", "abenext", "amna", "royal", "emerald", "titanium", "channeltek", "test", "light", "dark", "automatic"}
    if not isinstance(theme, str) or theme.lower() not in allowed:
        frappe.throw("Invalid desk theme")
    frappe.db.set_value("User", frappe.session.user, "desk_theme", theme)
    frappe.local.response.message = theme
