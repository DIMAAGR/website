"""Export original APK launcher assets; link the signed F-Droid catalog, then the Google Play listing, for the rest."""
from pathlib import Path
import hashlib
import json
import urllib.parse
import zipfile

root = Path(__file__).resolve().parent
cache = root.parent / "target" / "compat"
dist = root / "dist"
out = dist / "assets" / "app-icons"
out.mkdir(exist_ok=True)
data = json.loads((dist / "data.json").read_text())
play = json.loads((root / "play-icons.json").read_text())
catalog = json.loads((cache / "index-v2.json").read_text())
source = catalog["repo"]["address"].rstrip("/")
# Resource paths from aapt2 dump badging and dump resources, inspected from the cached Android 15 APKs.
raster = {
    "DeskClock": "res/mipmap-xxxhdpi-v4/ic_launcher_alarmclock.png",
    "Calendar": "res/mipmap-xxhdpi-v4/ic_launcher_calendar.png",
    "Contacts": "res/mipmap-xxxhdpi-v4/ic_contacts_launcher.png",
    "Dialer": "res/mipmap-xxxhdpi-v4/ic_launcher_phone.png",
    "Messaging": "res/drawable-xxxhdpi-v4/ic_launcher.png",
    "LatinIME": "res/drawable-xxxhdpi-v4/ic_launcher_keyboard.png",
    "Settings": "res/mipmap-xxxhdpi-v4/ic_launcher_settings.png",
}
# Raster launcher icons of the third-party APKs that carry one. The others only have vectors.
third_party = {
    "org.solovyev.android.calculator": "res/5p1.png",
    "de.justquitstudios.fluttermcsweepy": "res/tP.png",
}
raster |= third_party
# Original foreground PNG and exact background color resolved from adaptive-icon resource XML.
adaptive = {
    "DocumentsUI": ("res/mipmap-xxxhdpi-v4/ic_launcher_icon_foreground.png", "#4688f2"),
    "Gallery2": ("res/mipmap-xxxhdpi-v4/ic_launcher_gallery_foreground.png", "#4285f4"),
    "Camera2": ("res/mipmap-xxxhdpi-v4/logo_camera_color_foreground.png", "#4285f4"),
    "Launcher3": ("res/mipmap-xxhdpi-v4/ic_launcher_home_foreground.png", "#e0e0e0"),
}
manifest = []
for app in data["apps"]:
    app_id = app["id"]
    if app_id in raster or app_id in adaptive:
        resource, bg = (raster[app_id], None) if app_id in raster else adaptive[app_id]
        with zipfile.ZipFile(cache / f"{app_id}.apk") as apk:
            contents = apk.read(resource)
        if not contents.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Invalid PNG {app_id}")
        f = out / f"{app_id}.png"
        f.write_bytes(contents)
        app["icon"] = f"assets/app-icons/{f.name}"
        app["iconSource"] = "Original APK launcher resource" if app_id in third_party else "Original AOSP APK launcher resource"
        for key in ("iconPage", "iconSha256"):
            app.pop(key, None)
        if bg:
            app["iconBackground"] = bg
            app["iconAdaptive"] = True
        manifest.append(dict(id=app_id, source=app["iconSource"], resource=resource, apkSha256=app.get("sha256"), imageSha256=hashlib.sha256(contents).hexdigest(), background=bg, path=app["icon"]))
    elif item := (lambda icons: icons.get("en-US") or next(iter(icons.values()), None))(catalog["packages"].get(app["package"], {}).get("metadata", {}).get("icon", {})):
        # Exact icon path from the validated repository catalog, not a third-party search image.
        app["icon"] = source + urllib.parse.quote(item["name"], safe="/")
        app["iconSource"] = "F-Droid official app listing"
        app["iconPage"] = "https://f-droid.org/packages/" + app["package"] + "/"
        app["iconSha256"] = item["sha256"]
        manifest.append(dict(id=app_id, source=app["iconSource"], page=app["iconPage"], url=app["icon"], imageSha256=item["sha256"]))
    elif play.get(app["package"], {}).get("icon"):
        # Address published by the Google Play listing of this same package. See refresh_play_icons.py.
        app["icon"] = play[app["package"]]["icon"]
        app["iconSource"] = "Google Play listing"
        app["iconPage"] = "https://play.google.com/store/apps/details?id=" + app["package"]
        manifest.append(dict(id=app_id, source=app["iconSource"], page=app["iconPage"], url=app["icon"], checked=play[app["package"]]["checked"]))
    elif app["kind"] in ("Controlled fixture", "Planned fixture"):
        app["icon"] = "assets/aether-mark.png"
        app["iconSource"] = "Aether project mark (controlled fixture identifier)"
        manifest.append(dict(id=app_id, source=app["iconSource"], path=app["icon"]))
    else:
        app["iconSource"] = "No verified icon available"
(dist / "data.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
(dist / "data.js").write_text("window.AETHER_DATA = " + json.dumps(data, indent=2, ensure_ascii=False) + ";\n")
(dist / "icon-provenance.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"{len(manifest)} authentic icon/mark records; {len(data['apps']) - len(manifest)} entries without verified icons")
