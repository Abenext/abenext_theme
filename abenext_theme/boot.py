"""Optional branding information for the desk splash screen.

This hook runs while Frappe builds bootinfo, so the company title is available
before the initial splash is removed. It must never block desk startup.
"""

import frappe


def set_splash_company(bootinfo):
    """Expose the active user's default Company name/logo to desk boot JS."""
    bootinfo.abenext_splash = {}

    try:
        if frappe.session.user == "Guest" or "erpnext" not in frappe.get_installed_apps():
            return

        import erpnext

        company_id = erpnext.get_default_company()
        if not company_id:
            return

        details = frappe.db.get_value(
            "Company", company_id, ["company_name", "company_logo"], as_dict=True
        )
        if not details:
            return

        bootinfo.abenext_splash = {
            "company_name": details.company_name or company_id,
            "company_logo": details.company_logo or None,
        }
    except Exception:
        # Splash branding is optional. A configuration or permissions issue
        # must not prevent a user from opening the ERP desk.
        return
