"""Site-local, opt-in login appearance. Never handles authentication."""
import base64
import binascii
import io
import json
import os
import re
import tempfile

import frappe
from PIL import Image

PRESETS = {"corporate", "glass", "neural", "aurora", "liquid", "immersive", "minimal", "business", "modern"}
ENUMS = {"position": {"left", "center", "right"}, "layout": {"split", "full"}, "mode": {"ai", "image", "both", "solid"}, "effect": {"none", "neural", "aurora", "waves", "particles", "pixels"}, "card": {"light", "dark", "glass"}, "direction": {"normal", "reverse"}}
LIMITS = {"overlay": (0, 85), "opacity": (70, 100), "width": (280, 480), "radius": (0, 32), "logoSize": (70, 240), "blur": (0, 14), "speed": (25, 200), "intensity": (0, 100), "buttonRadius": (0, 24)}
TEXT = {"heading": 90, "subheading": 180, "footer": 100, "buttonText": 32, "serviceTitle": 70, "serviceText": 90, "feature1": 60, "feature2": 60, "feature3": 60, "feature4": 60}
MAX_JSON = 3500000
IMAGE_PATTERN = re.compile(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})\Z")


def _path():
    # Private per-site file; not a public /files attachment or shared app asset.
    return frappe.get_site_path("private", "files", "abenext-login-design-v1.json")


def _can_publish():
    user = frappe.session.user
    return user == "Administrator" or (user != "Guest" and "System Manager" in frappe.get_roles(user))


def _require_admin():
    if not _can_publish():
        frappe.throw("Only Administrator or System Manager can publish login designs.", frappe.PermissionError)


def _image(value, logo, reencode):
    if value == "":
        return ""
    if not isinstance(value, str) or len(value) > 1600000:
        raise ValueError("Image too large.")
    match = IMAGE_PATTERN.fullmatch(value)
    if not match:
        raise ValueError("Only PNG, JPEG and WebP raster images are allowed.")
    if not reencode:
        return value
    try:
        data = base64.b64decode(match.group(2), validate=True)
        with Image.open(io.BytesIO(data)) as im:
            if im.format != {"png": "PNG", "jpeg": "JPEG", "webp": "WEBP"}[match.group(1)]:
                raise ValueError("Image format mismatch.")
            if im.width * im.height > 4000000:
                raise ValueError("Image dimensions exceed the limit.")
            im.load()
            im.thumbnail((512, 512) if logo else (1440, 1440))
            out = io.BytesIO()
            im.convert("RGBA" if logo else "RGB").save(out, format="WEBP", quality=85)
        result = "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode("ascii")
        if len(result) > 1600000:
            raise ValueError("Processed image too large.")
        return result
    except (OSError, binascii.Error, Image.DecompressionBombError) as exc:
        raise ValueError("Invalid raster image.") from exc


def _validate(v, reencode=False):
    if not isinstance(v, dict) or v.get("preset") not in PRESETS:
        raise ValueError("Invalid login preset.")
    out = {"preset": v["preset"]}
    for k, options in ENUMS.items():
        value = v.get(k)
        if not isinstance(value, str) or value not in options:
            raise ValueError("Invalid " + k)
        out[k] = value
    for k in ("accent", "secondary", "highlight"):
        value = v.get(k)
        if not isinstance(value, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            raise ValueError("Invalid color.")
        out[k] = value.lower()
    for k, (lo, hi) in LIMITS.items():
        value = v.get(k)
        if type(value) is not int or not lo <= value <= hi:
            raise ValueError("Invalid " + k)
        out[k] = value
    for k in ("showLogo", "showHeroLogo"):
        if type(v.get(k)) is not bool:
            raise ValueError("Invalid " + k)
        out[k] = v[k]
    for k, limit in TEXT.items():
        value = v.get(k)
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError("Invalid " + k)
        out[k] = value
    for k in ("photo", "customLogo"):
        out[k] = _image(v.get(k, ""), k == "customLogo", reencode)
    return out


def _read():
    try:
        with open(_path(), "r", encoding="utf-8") as f:
            raw = f.read(MAX_JSON + 1)
        if len(raw) > MAX_JSON:
            return None
        saved = json.loads(raw)
        if saved.get("version") != 1:
            return None
        return _validate(saved.get("settings"))
    except (OSError, ValueError, TypeError, AttributeError):
        # A missing or damaged design never blocks native login.
        return None


@frappe.whitelist(allow_guest=True, methods=["GET"])
def public_design():
    """Only deliberately published visual settings are public."""
    return {"settings": _read()}


@frappe.whitelist(methods=["POST"])
def publish(settings):
    _require_admin()
    try:
        if not isinstance(settings, str) or len(settings) > MAX_JSON:
            raise ValueError("Design is too large.")
        value = _validate(json.loads(settings), reencode=True)
    except (ValueError, TypeError) as exc:
        frappe.throw("Cannot publish login design: " + str(exc))
    path = _path()
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    temp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=folder, delete=False) as f:
            temp = f.name
            json.dump({"version": 1, "settings": value}, f, ensure_ascii=True)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temp, path)
    finally:
        if temp and os.path.exists(temp):
            os.unlink(temp)
    return {"published": True}


@frappe.whitelist(methods=["POST"])
def restore_default():
    _require_admin()
    try:
        os.unlink(_path())
    except FileNotFoundError:
        pass
    return {"published": False}
