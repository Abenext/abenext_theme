"""Retire the Abenext Theme Studio Page without touching unrelated DocTypes."""
import json

import frappe

PAGE = "theme-studio"
MODULE = "Abenext Theme"
APP = "abenext_theme"
URLS = ("/app/theme-studio", "/app/theme-studio/")


def _prune_workspace(workspace):
    links = [row for row in workspace.get("links", [])
             if row.link_type == "Page" and row.link_to == PAGE]
    shortcuts = [row for row in workspace.get("shortcuts", [])
                 if (row.type == "Page" and row.link_to == PAGE)
                 or (row.type == "URL" and row.url in URLS)]
    if not links and not shortcuts:
        return 0

    # Only remove canvas blocks that reference a removed shortcut by its
    # exact label, and never remove a block with a surviving matching label.
    if shortcuts:
        labels = {row.label for row in shortcuts} - {
            row.label for row in workspace.get("shortcuts", []) if row not in shortcuts
        }
        if labels:
            blocks = json.loads(workspace.content or "[]")
            if not isinstance(blocks, list):
                raise ValueError("Invalid Workspace content: " + workspace.name)
            kept = [block for block in blocks if not (
                isinstance(block, dict) and block.get("type") == "shortcut"
                and isinstance(block.get("data"), dict)
                and block["data"].get("shortcut_name") in labels
            )]
            if kept != blocks:
                workspace.content = json.dumps(kept, ensure_ascii=False)

    # Preserve the link counts of existing cards after removing their links.
    card = None
    for row in list(workspace.get("links", [])):
        if row.type == "Card Break":
            card = row
        elif row in links:
            if card and card.link_count:
                card.link_count = max(0, int(card.link_count) - 1)
            workspace.remove(row)
    for row in shortcuts:
        workspace.remove(row)
    workspace.save(ignore_permissions=True)
    return len(links) + len(shortcuts)


def execute():
    """Run during migration or explicitly via bench execute after a backup."""
    if APP not in frappe.get_installed_apps():
        return {"status": "not-installed", "site": frappe.local.site}
    exists = frappe.db.exists("Page", PAGE)
    if exists and frappe.db.get_value("Page", PAGE, "module") != MODULE:
        raise ValueError("Refusing to remove a Page owned by another module")

    parents = set(frappe.get_all("Workspace Link", filters={
        "parenttype": "Workspace", "link_type": "Page", "link_to": PAGE,
    }, pluck="parent"))
    parents.update(frappe.get_all("Workspace Shortcut", filters={
        "parenttype": "Workspace", "type": "Page", "link_to": PAGE,
    }, pluck="parent"))
    parents.update(frappe.get_all("Workspace Shortcut", filters={
        "parenttype": "Workspace", "type": "URL", "url": ["in", list(URLS)],
    }, pluck="parent"))

    removed = 0
    # This is a maintenance operation, not a whitelisted web endpoint.
    # Prevent exporting modified standard Workspace JSON to app source.
    previous = frappe.flags.in_patch
    frappe.flags.in_patch = True
    try:
        for name in sorted(parents):
            removed += _prune_workspace(frappe.get_doc("Workspace", name))
        if exists:
            # Normal link validation remains enabled; unexpected references
            # stop the cleanup rather than leaving a dangling database link.
            frappe.delete_doc("Page", PAGE, ignore_permissions=True)
    finally:
        frappe.flags.in_patch = previous
    return {"site": frappe.local.site, "page_removed": bool(exists),
            "workspace_links_removed": removed, "status": "complete"}
