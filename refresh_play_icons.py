"""Read the icon address that each Google Play listing publishes for its own package. No image is saved."""
from pathlib import Path
import datetime
import html
import json
import re
import ssl
import time
import urllib.error
import urllib.request

root = Path(__file__).resolve().parent
target = root / "play-icons.json"
apps = json.loads((root / "dist" / "data.json").read_text())["apps"]
found = json.loads(target.read_text()) if target.exists() else {}
page = "https://play.google.com/store/apps/details?id="
first = True
tls = ssl.create_default_context(cafile="/etc/ssl/cert.pem")
for app in apps:
    package = app["package"]
    if not re.fullmatch(r"[A-Za-z]\w*(\.\w+)+", package) or package in found or app["origin"] in ("AOSP", "Aether"):
        continue
    if app.get("icon") and app.get("iconSource") != "Google Play listing":
        continue
    if not first:
        time.sleep(4)
    first = False
    entry = {"checked": datetime.date.today().isoformat()}
    try:
        request = urllib.request.Request(page + package + "&hl=en", headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(request, timeout=30, context=tls) as response:
            text = response.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
        entry["error"] = f"HTTP {error.code}"
        if error.code != 404:
            print(package, entry["error"], "stopping")
            break
    except OSError as error:
        print(package, "network error, stopping:", error)
        break
    else:
        meta = {k: html.unescape(v) for k, v in re.findall(r'<meta property="og:(\w+)" content="([^"]*)"', text)}
        # The page must be the listing of this same package.
        if not re.search(r"[?&]id=" + re.escape(package) + r"(&|$)", meta.get("url", "")):
            entry["error"] = "The page is not for this package"
        elif not re.match(r"https://play-lh\.googleusercontent\.com/[\w/-]+(=[\w-]+)?$", meta.get("image", "")):
            entry["error"] = "No icon address on the page"
        else:
            entry |= {"title": meta["title"].removesuffix(" - Apps on Google Play"), "icon": meta["image"].split("=")[0] + "=s128"}
    found[package] = entry
    target.write_text(json.dumps(found, indent=2, ensure_ascii=False) + "\n")
    print(package, entry.get("title") or entry["error"], flush=True)
