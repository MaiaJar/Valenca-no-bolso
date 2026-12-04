"""Print the body of each given URL (official open-data APIs), for maintenance
runs of the Ferramentas workflow. Output: ##URL <url> / body / ##END."""
import sys
import urllib.request

for url in sys.argv[1:]:
    print(f"##URL {url}", flush=True)
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)"})
        with urllib.request.urlopen(req, timeout=60) as r:
            print(r.read().decode("utf-8", "replace"))
    except Exception as e:  # noqa: BLE001 - report and go on to the next URL
        print(f"##ERROR {e}")
    print("##END", flush=True)
