frappe.ui.ThemeSwitcher = class AbenextThemeSwitcher extends frappe.ui.ThemeSwitcher {
    fetch_themes() {
        return Promise.resolve(this.themes = [
            { name: "water", label: __("Water") },
            { name: "abenext", label: __("Abenext") },
            { name: "amna", label: __("Elastic") },
            { name: "royal", label: __("Royal") },
            { name: "emerald", label: __("Emerald") },
            { name: "titanium", label: __("Titanium") },
        ]);
    }
};
