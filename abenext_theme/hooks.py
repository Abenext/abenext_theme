app_name = "abenext_theme"
app_title = "Abenext Theme"
app_publisher = "Abenext"
app_description = "Abenext ERP Desk Themes"
app_email = "shahrukh@ventureforceglobal.com"
app_license = "MIT"

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# Frappe v15's PostCSS/RTL pass relocates bundle entrypoints into temporary
# directories, where relative imports fail. Keep the original cascade order
# using direct static asset URLs until a self-contained bundle is validated.
# Generated Desk-only styles exclude the native Frappe Child Table subtree.
# Regenerate variants with: node tools/generate_native_ct_css.js
# Source styles remain available for login, other surfaces and rollback.
app_include_css = [
    "/assets/abenext_theme/css/themes/water-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/abenext-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/amna-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/royal-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/emerald-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/titanium-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/channeltek-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/navbar-sizing-native-ct-v1.css",
    "/assets/abenext_theme/css/workspace-editor-fix-native-ct-v1.css",
    "/assets/abenext_theme/css/sidebar-filter-boxes-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/navbar-drip-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/form-status-badges-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/splash-image-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/company-splash-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/workspace-premium-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-form-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-form-v4-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-form-v5-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/form-section-icons-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/connection-plus-v2-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/navbar-identity-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-desk-v6-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-sidebar-refined-v2-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-sidebar-navigator-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-sidebar-hover-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/workspace-shortcut-badges-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/form-tab-sizing-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/form-sidebar-plus-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/dialog-theme-v1-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/connection-plus-v3-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/list-header-toolbar-colors-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/status-motion-v2-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/link-field-save-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/test-list-premium-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/list-icon-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/filter-report-polish-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/filter-dropdown-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/filter-popup-premium-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/desk-popup-unified-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/section-arrow-motion-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/desk-premium-final-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/desk-final-refinements-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/theme-switcher-v2-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/theme-input-fields-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/game-launcher-v3-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/workspace-sidebar-bold-v2-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/performance-mode-v3-native-ct-v1.css",
    "/assets/abenext_theme/css/themes/native-child-table-v1.css",
]
app_include_js = [
    "/assets/abenext_theme/js/abenext_theme_switcher_v5.js",
    # Temporary performance isolation: Studio and central notification runtime paused.
    "/assets/abenext_theme/js/performance_fast_only_v1.js",
    "/assets/abenext_theme/js/company_splash.js",
    "/assets/abenext_theme/js/form_section_icons_v2.js",
    "/assets/abenext_theme/js/test_desk_v8.js",
    "/assets/abenext_theme/js/test_sidebar_modern_v2.js",
    "/assets/abenext_theme/js/test_sidebar_navigator_v2.js",
    "/assets/abenext_theme/js/filter_popup_premium.js",
    "/assets/abenext_theme/js/game_launcher_v6.js",
]

# Add the user's active Company display name/logo to the serialized desk boot.
boot_session = "abenext_theme.boot.set_splash_company"
# Optional: Override the whitelisted method to ensure the theme saves correctly to the User DocType
override_whitelisted_methods = {
    "frappe.core.doctype.user.user.switch_theme": "abenext_theme.utils.switch_theme"
}
# app_include_css = "/assets/abenext_theme/css/abenext_theme.css"
# app_include_js = "/assets/abenext_theme/js/abenext_theme.js"

# include js, css files in header of web template
web_include_css = [
    "/assets/abenext_theme/css/themes/splash-image-motion.css",
]
# Actual login HTML may use a custom base that ignores web_include hooks.
after_request = ["abenext_theme.login_response.include_login_assets"]

# Opt-in native/CSS-only Desk comparison; no effect on normal requests.
update_website_context = ["abenext_theme.desk_diagnostic.apply_desk_comparison", "abenext_theme.desk_diagnostic.apply_native_desk_assets"]

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "abenext_theme/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "abenext_theme.utils.jinja_methods",
# 	"filters": "abenext_theme.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "abenext_theme.install.before_install"
# after_install = "abenext_theme.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "abenext_theme.uninstall.before_uninstall"
# after_uninstall = "abenext_theme.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "abenext_theme.utils.before_app_install"
# after_app_install = "abenext_theme.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "abenext_theme.utils.before_app_uninstall"
# after_app_uninstall = "abenext_theme.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "abenext_theme.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# DocType Class
# ---------------
# Override standard doctype classes

# override_doctype_class = {
# 	"ToDo": "custom_app.overrides.CustomToDo"
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"abenext_theme.tasks.all"
# 	],
# 	"daily": [
# 		"abenext_theme.tasks.daily"
# 	],
# 	"hourly": [
# 		"abenext_theme.tasks.hourly"
# 	],
# 	"weekly": [
# 		"abenext_theme.tasks.weekly"
# 	],
# 	"monthly": [
# 		"abenext_theme.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "abenext_theme.install.before_tests"

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "abenext_theme.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "abenext_theme.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["abenext_theme.utils.before_request"]
# after_request = ["abenext_theme.utils.after_request"]

# Job Events
# ----------
# before_job = ["abenext_theme.utils.before_job"]
# after_job = ["abenext_theme.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"abenext_theme.auth.validate"
# ]
# This runs on every request/server start
# Add this hook to ensure the property setter is applied automatically
before_request = "abenext_theme.patch_utils.ensure_custom_themes_allowed"

has_permission = {
    "All Site Notification": "abenext_theme.all_site_notification.has_permission"
}
