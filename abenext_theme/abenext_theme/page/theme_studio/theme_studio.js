frappe.pages["theme-studio"].on_page_load = function (wrapper) {
    const page = frappe.ui.make_app_page({parent: wrapper, title: __("ABE Theme Studio"), single_column: true});
    wrapper.abtsHost = page.main[0];
    if (window.abenextThemeStudio) window.abenextThemeStudio.mount(wrapper.abtsHost);
    else frappe.msgprint(__("Theme Studio assets are missing. Reload Desk after updating the app."));
};
frappe.pages["theme-studio"].on_page_show = function (wrapper) {
    if (wrapper.abtsHost) window.abenextThemeStudio?.refresh(wrapper.abtsHost);
};
