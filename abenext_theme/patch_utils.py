import frappe

def ensure_custom_themes_allowed():
    if not frappe.request:
        return

    # Standardized lowercase list to match JS and CSS
    theme_options = 'Light\nDark\nAutomatic\nwater\nabenext\namna\nroyal\nemerald\ntitanium\nchanneltek\ntest'
    
    existing_ps = frappe.db.get_value("Property Setter", 
        {"doc_type": "User", "field_name": "desk_theme", "property": "options"}, "name")
    
    if not existing_ps:
        ps = frappe.get_doc({
            "doctype": "Property Setter",
            "doctype_or_field": "DocField",
            "doc_type": "User",
            "field_name": "desk_theme",
            "property": "options",
            "value": theme_options,
            "property_type": "Select"
        })
        ps.insert(ignore_permissions=True)
        frappe.db.commit()
        frappe.clear_cache(doctype="User")
    elif frappe.db.get_value("Property Setter", existing_ps, "value") != theme_options:
        # Update existing to make sure lowercase names are authorized
        frappe.db.set_value("Property Setter", existing_ps, "value", theme_options)
        frappe.db.commit()
        frappe.clear_cache(doctype="User")