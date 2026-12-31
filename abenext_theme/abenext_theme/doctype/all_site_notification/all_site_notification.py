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
        image = self.get("image")
        if image and not IMAGE.fullmatch(image.replace("/private/files/", "/files/", 1)):
            frappe.throw("Upload the image here as a PNG, JPG, WEBP or GIF file.")
        if self.end_date and self.date and getdate(self.end_date) < getdate(self.date):
            frappe.throw("End Date cannot be before Start Date.")
        if self.status not in ("Active", "Inactive"):
            frappe.throw("Select Active or Inactive.")

    def on_update(self):
        # A notice is public by design, so its picture must be too.
        image = self.get("image")
        if image and image.startswith("/private/files/"):
            name = frappe.db.get_value("File", {"file_url": image, "is_private": 1}, "name", order_by="creation desc")
            if name:
                private = frappe.get_doc("File", name)
                public = frappe.get_doc({"doctype": "File", "file_name": private.file_name, "content": private.get_content(),
                                         "is_private": 0, "attached_to_doctype": self.doctype, "attached_to_name": self.name,
                                         "attached_to_field": "image"}).insert()
                self.db_set("image", public.file_url)

    def on_trash(self):
        require_publisher()
