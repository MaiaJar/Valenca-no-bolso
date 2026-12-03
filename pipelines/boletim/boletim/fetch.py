"""Network access, kept in one place so everything else is testable offline."""

from __future__ import annotations

import urllib.request

USER_AGENT = (
    "ValencaNoBolsoBoletim/1.0 (+https://github.com/MaiaJar/Valenca-no-bolso; "
    "reads the public Boletim Oficial)"
)


def get(url: str, timeout: int = 60) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()
