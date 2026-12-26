frappe.listview_settings["All Site Notification"] = {
    add_fields: ["status", "date"],
    has_indicator_for_draft: true,
    get_indicator(doc) {
        return [__(doc.status || "Inactive"), doc.status === "Active" ? "green" : "gray", "status,=," + (doc.status || "Inactive")];
    }
};
