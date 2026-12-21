from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile, ZIP_DEFLATED
import json
import subprocess

here = Path(__file__).resolve().parent
site = here.parent
stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
target = Path.home() / "Downloads" / ("OK-Parking-Figma-" + stamp + ".zip")

class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with TemporaryDirectory() as tmp, ThreadingHTTPServer(
    ("127.0.0.1", 0), partial(Preview, directory=str(site))
) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        subprocess.run(["node", here / "capture.cjs", tmp,
                        f"http://127.0.0.1:{server.server_port}/"],
                       cwd=site.parents[1], check=True)
    finally:
        server.shutdown()
    data = (Path(tmp) / "design-data.js").read_text(encoding="utf8")
    screens = json.loads(data.split("=", 1)[1].strip().rstrip(";"))["screens"]
    expected = {(f.stem, w, mode) for f in site.glob("*.html")
                for w in (1512, 768, 390) for mode in ("light", "dark")}
    if {(s["route"], s["width"], s["theme"]) for s in screens} != expected:
        raise ValueError("Incomplete export")
    code = Path(tmp) / "code.js"
    code.write_text(data + (here / "plugin.js").read_text(encoding="utf8").replace("_BUILD_ID", stamp), encoding="utf8")
    subprocess.run(["node", "--check", code], check=True)
    manifest = json.loads((here / "manifest.json").read_text(encoding="utf8"))
    manifest["name"] = f"OK Parking - Import {len(screens)}"
    target.parent.mkdir(exist_ok=True)
    with ZipFile(target, "x", ZIP_DEFLATED) as archive:
        archive.write(code, "code.js")
        archive.writestr("manifest.json", json.dumps(manifest))
    with ZipFile(target) as archive:
        if archive.testzip():
            raise ValueError("Invalid ZIP")
    print(f"Exported {len(screens)} frames to {target}")
