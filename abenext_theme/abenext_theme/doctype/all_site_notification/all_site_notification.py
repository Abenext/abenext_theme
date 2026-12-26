import frappe
from frappe.model.document import Document

from abenext_theme.all_site_notification import MAX_TEXT, require_publisher


class AllSiteNotification(Document):
    def validate(self):
        require_publisher()
        self.notification = (self.notification or "").strip()
        if not self.notification or len(self.notification) > MAX_TEXT:
            frappe.throw("Notification must contain 1 to 500 characters.")
        if self.status not in ("Active", "Inactive"):
            frappe.throw("Select Active or Inactive.")

    def on_trash(self):
        require_publisher()
