
from dotenv import load_dotenv
from services.nextcloud import NextcloudService
import requests
import xml.etree.ElementTree as ET

load_dotenv()

cloud = NextcloudService()

file_path = "test_upload.txt"
url = cloud._build_path_url(file_path)

body = """<?xml version="1.0"?>
<d:propfind xmlns:d="DAV:">
    <d:prop>
        <d:lockdiscovery/>
    </d:prop>
</d:propfind>"""

response = requests.request(
    "PROPFIND",
    url,
    auth=cloud.auth,
    headers={
        "Depth": "0",
        "Content-Type": "application/xml"
    },
    data=body,
    timeout=15
)

response.raise_for_status()

namespace = {"d": "DAV:"}
root = ET.fromstring(response.content)

locks = root.findall(".//d:activelock", namespace)

if not locks:
    print("No active lock found. Nothing to release.")
    raise SystemExit(0)

if len(locks) != 1:
    print("Multiple locks found. Stopping for safety.")
    raise SystemExit(1)

lock = locks[0]

lock_root = lock.findtext(
    "d:lockroot/d:href",
    default="",
    namespaces=namespace
)

expected_root = (
    "/remote.php/dav/files/cloudadmin/test_upload.txt"
)

if lock_root != expected_root:
    print("Lock root does not match the expected test file.")
    print("Stopping without changing anything.")
    raise SystemExit(1)

lock_token = lock.findtext(
    "d:locktoken/d:href",
    default="",
    namespaces=namespace
)

if not lock_token:
    print("No lock token found. Stopping safely.")
    raise SystemExit(1)

print("Verified lock belongs to test_upload.txt.")
print("Releasing this specific WebDAV lock...")

unlock_response = requests.request(
    "UNLOCK",
    url,
    auth=cloud.auth,
    headers={
        "Lock-Token": f"<{lock_token}>"
    },
    timeout=15
)

print("UNLOCK HTTP status:", unlock_response.status_code)

if unlock_response.status_code == 204:
    print("SUCCESS: WebDAV lock released.")
else:
    print("Lock release was not confirmed.")
    print("Response:", unlock_response.text[:500])
