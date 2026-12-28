"""Select only the saved consolidated Desk stylesheet, or an explicit Lite fallback.

Desk-only, request-local asset lists. No database reads or user setting writes.
Native Frappe themes keep their native CSS.
"""
from urllib.parse import urlsplit

import frappe

FAST_SWITCHER = "/assets/abenext_theme/js/abenext_theme_switcher_v7.js"
FAST_GAME = "/assets/abenext_theme/js/game_launcher_v7.js"
DESIGN_EVENTS = "/assets/abenext_theme/js/desk_design_events.js"
LITE_CSS = "/assets/abenext_theme/css/themes/fast-desk-v1.css"

CLASSIC_CSS = [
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
    "/assets/abenext_theme/css/themes/native-child-table-v1.css"
]
# Explicit Classic mode restores Test-only interactive preferences and sidebar
# enhancements. They still use legacy observers, so are not loaded by default.
CLASSIC_JS = [
    "/assets/abenext_theme/js/test_desk_v8.js",
    "/assets/abenext_theme/js/test_sidebar_modern_v2.js",
    "/assets/abenext_theme/js/test_sidebar_navigator_v2.js",
]

THEME_CSS = {
    "water": "/assets/abenext_theme/css/desk/water.css",
    "abenext": "/assets/abenext_theme/css/desk/abenext.css",
    "amna": "/assets/abenext_theme/css/desk/amna.css",
    "royal": "/assets/abenext_theme/css/desk/royal.css",
    "emerald": "/assets/abenext_theme/css/desk/emerald.css",
    "titanium": "/assets/abenext_theme/css/desk/titanium.css",
    "channeltek": "/assets/abenext_theme/css/desk/channeltek.css",
    "test": "/assets/abenext_theme/css/desk/test.css",
}
CUSTOM_THEMES = frozenset(THEME_CSS)


def _path(value):
    if not isinstance(value, str):
        return ""
    try:
        return urlsplit(value).path
    except ValueError:
        return ""


def _selected_context(context, request, user, configured_engine):
    if request is None or request.method != "GET" or not user or user == "Guest":
        return None
    if request.path != "/app" and not request.path.startswith("/app/"):
        return None
    theme = str(context.get("desk_theme") or "").lower()
    if theme not in THEME_CSS:
        return None
    scripts = context.get("include_js")
    styles = context.get("include_css")
    if not isinstance(scripts, (list, tuple)) or not isinstance(styles, (list, tuple)):
        return None
    if not any(_path(v) == FAST_SWITCHER for v in scripts):
        return None
    requested = request.args.get("abenext_engine")
    mode = requested if requested in ("fast", "classic", "lite") else configured_engine

    # Retain legacy files in the repository for rollback, but never load the
    # old 48-file stack. Fast and Classic use the same one-file full design.
    managed_css = set(THEME_CSS.values()) | set(CLASSIC_CSS) | {LITE_CSS}
    managed_js = set(CLASSIC_JS) | {DESIGN_EVENTS}
    base_styles = [v for v in styles if _path(v) not in managed_css]
    base_scripts = [v for v in scripts if _path(v) not in managed_js]
    selected_css = LITE_CSS if mode == "lite" else THEME_CSS[theme]
    if mode != "lite":
        base_scripts.append(DESIGN_EVENTS)
        if mode == "classic" and theme == "test":
            base_scripts.extend(CLASSIC_JS)
    return {
        "no_cache": 1,
        "include_css": base_styles + [selected_css],
        "include_js": base_scripts,
    }


def apply_selected_desk(context):
    request = getattr(frappe.local, "request", None)
    return _selected_context(
        context, request, frappe.session.user, frappe.conf.get("abenext_desk_engine", "fast")
    )
