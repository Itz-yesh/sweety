"""Check that the development server serves the current homepage."""
import sys
from pathlib import Path
from urllib.request import urlopen

host = sys.argv[1] if len(sys.argv) > 1 else "127.0.0.1"
expected = Path(__file__).with_name("public").joinpath("index.html").read_bytes()
with urlopen(f"http://{host}:3000/", timeout=5) as response:
    if response.status != 200 or response.headers.get_content_type() != "text/html":
        sys.exit("Expected an HTML page with HTTP 200")
    if not expected or response.read() != expected:
        sys.exit("Homepage differs from public/index.html")
print("Homepage passed")
