frappe.listview_settings["All Site Notification"] = {
    add_fields: ["status", "date", "end_date"],
    has_indicator_for_draft: true,
    get_indicator(doc) {
        const today = frappe.datetime.get_today();
        if (doc.status === "Active" && doc.end_date && doc.end_date < today) {
            return [__("Expired"), "gray", "end_date,<," + today + "|status,=,Active"];
        }
        return [__(doc.status || "Inactive"), doc.status === "Active" ? "green" : "gray", "status,=," + (doc.status || "Inactive")];
    }
};
