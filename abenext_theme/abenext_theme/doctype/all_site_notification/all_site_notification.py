import frappe
from frappe.model.document import Document
from frappe.utils import getdate

from abenext_theme.all_site_notification import IMAGE, MAX_TEXT, require_publisher


class AllSiteNotification(Document):
    def validate(self):
        require_publisher()
        self.notification = (self.notification or "").strip()
        if not self.notification or len(self.notification) > MAX_TEXT:
            frappe.throw("Notification must contain 1 to 500 characters.")
        if self.get("image") and not IMAGE.fullmatch(self.image):
            frappe.throw("Upload the image as a public file (PNG, JPG, WEBP or GIF), not private.")
        if self.end_date and self.date and getdate(self.end_date) < getdate(self.date):
            frappe.throw("End Date cannot be before Start Date.")
        if self.status not in ("Active", "Inactive"):
            frappe.throw("Select Active or Inactive.")

    def on_trash(self):
        require_publisher()
