"""Print the images of official pages as base64, for transcription.

Some Prefeitura pages publish tables only as images (the waste collection
schedule, for example). The workspace that maintains this site cannot reach
the Prefeitura's servers, so this runs in GitHub Actions (tools.yml) and the
images travel through the job log. Delete the run after use.

    python3 tools/page_images.py <page-url> [...]
"""

from __future__ import annotations

import base64
import re
import sys
import urllib.request

UA = "ValencaNoBolso/1.0 (+https://github.com/MaiaJar/Valenca-no-bolso)"
IMG = re.compile(r"https://gestor\.valenca\.rj\.gov\.br/uploads/files/[A-Za-z0-9_\-/]+\.(?:jpe?g|png|webp)")


def get(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
        return r.read()


def main(urls: list[str]) -> None:
    for page in urls:
        html = get(page).decode("utf-8", "replace")
        images = list(dict.fromkeys(IMG.findall(html)))
        print(f"##PAGE {page} {len(images)}")
        for image in images:
            data = base64.b64encode(get(image)).decode()
            print(f"##IMG {page} {image}")
            for i in range(0, len(data), 4000):
                print("##B64 " + data[i : i + 4000])
            print("##END")


if __name__ == "__main__":
    main(sys.argv[1:])
