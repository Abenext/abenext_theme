/* Theme Studio temporarily paused for Desk performance isolation.
 * Do not load the Studio runtime or Login Designer from this page. */
(function(){
    "use strict";
    frappe.pages["theme-studio"].on_page_load=function(wrapper){
        const page=frappe.ui.make_app_page({parent:wrapper,title:__("ABE Theme Studio"),single_column:true});
        const message=document.createElement("p");
        message.className="text-muted";
        message.textContent=__("Theme Studio is temporarily disabled for performance testing. Your saved designs have not been deleted.");
        page.main[0].append(message);
    };
})();
