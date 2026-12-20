
from dotenv import load_dotenv
from services.nextcloud import NextcloudService
import requests
import xml.etree.ElementTree as ET

load_dotenv()

# Initialize Nextcloud service
cloud = NextcloudService()

# Build WebDAV URL for the target file
url = cloud._build_path_url("test_upload.txt")

# Request headers
headers = {
    "Content-Type": "application/xml",
    "Depth": "0"
}

# PROPFIND XML body

body = """<?xml version="1.0"?>
<d:propfind
    xmlns:d="DAV:"
    xmlns:nc="http://nextcloud.org/ns">
    <d:prop>
        <nc:lock/>
        <nc:lock-owner/>
        <nc:lock-owner-type/>
        <nc:lock-owner-displayname/>
        <nc:lock-time/>
        <nc:lock-timeout/>
    </d:prop>
</d:propfind>"""

try:
    # Send PROPFIND request
    response = requests.request(
        method="PROPFIND",
        url=url,
        auth=cloud.auth,
        headers=headers,
        data=body,
        timeout=15
    )

    print("=" * 50)
    print("NEXTCLOUD DAV LOCK DIAGNOSTICS")
    print("=" * 50)

    print("HTTP Status:", response.status_code)
    print("Response URL:", response.url)

    response.raise_for_status()

    # Display raw XML response
    print("\nRAW XML RESPONSE:")
    print("-" * 50)
    print(response.text)

    # Parse XML
    
    namespace = {
    "d": "DAV:",
    "nc": "http://nextcloud.org/ns"
    }

    root = ET.fromstring(response.content)

    rop = root.find(".//d:prop", namespace)

    if prop is None:
        print("No lock properties returned.")
        raise SystemExit(1)

    properties = [
        "lock",
        "lock-owner",
        "lock-owner-type",
        "lock-owner-displayname",
        "lock-time",
        "lock-timeout"
    ]

    for name in properties:
        value = prop.findtext(f"nc:{name}", default="Not available",
                            namespaces=namespace)
        print(f"{name}: {value}")

    # Inspect DAV response and property status
    responses = root.findall(".//d:response", namespace)

    print("\nWEBDAV RESPONSE DETAILS:")
    print("-" * 50)

    for item in responses:

        href = item.findtext(
            "d:href",
            default="Unknown",
            namespaces=namespace
        )

        print("Resource:", href)

        propstats = item.findall(
            "d:propstat",
            namespace
        )

        properties = [
            "lock",
            "lock-owner",
            "lock-owner-type",
            "lock-owner-displayname",
            "lock-time",
            "lock-timeout"
        ]

        found = False

        for propstat in propstats:

            status = propstat.findtext(
                "d:status",
                default="",
                namespaces=namespace
            )

            print("\nProperty Status:", status)

            prop = propstat.find(
                "d:prop",
                namespace
            )

            if prop is None:
                continue

            for name in properties:

                element = prop.find(
                    f"nc:{name}",
                    namespace
                )

                if element is not None:

                    value = "".join(
                        element.itertext()
                    ).strip()

                    print(
                        f"{name}:",
                        value if value else "Present but empty"
                    )

                    found = True

        if not found:
            print(
                "\nNo requested Nextcloud lock properties "
                "were returned."
            )

    # Inspect standard DAV active locks
    active_locks = root.findall(
        ".//d:activelock",
        namespace
    )

    print("\nSTANDARD DAV ACTIVE LOCKS:")
    print("-" * 50)

    print("Active locks found:", len(active_locks))

    def child_name(element):

        if element is None or len(element) == 0:
            return "Unknown"

        return element[0].tag.split("}")[-1]

    for index, lock in enumerate(active_locks, start=1):

        scope = lock.find(
            "d:lockscope",
            namespace
        )

        lock_type = lock.find(
            "d:locktype",
            namespace
        )

        depth = lock.findtext(
            "d:depth",
            default="Unknown",
            namespaces=namespace
        )

        timeout = lock.findtext(
            "d:timeout",
            default="Unknown",
            namespaces=namespace
        )

        lock_root = lock.find(
            "d:lockroot/d:href",
            namespace
        )

        owner = lock.find(
            "d:owner",
            namespace
        )

        print(f"\nLock {index}")
        print("Scope:", child_name(scope))
        print("Type:", child_name(lock_type))
        print("Depth:", depth)
        print("Timeout:", timeout)

        print(
            "Lock Root:",
            lock_root.text
            if lock_root is not None
            else "Unknown"
        )

        print(
            "Owner:",
            "".join(owner.itertext()).strip()
            if owner is not None
            else "Not specified"
        )

    if not active_locks:
        print("No standard DAV active locks were reported.")

    print("\n" + "=" * 50)
    print("DIAGNOSTICS COMPLETED")
    print("=" * 50)

except requests.exceptions.HTTPError as error:
    print("HTTP Error:", error)
    print("Response:", response.text)

except requests.exceptions.RequestException as error:
    print("Request Error:", type(error).__name__, error)

except ET.ParseError as error:
    print("XML Parsing Error:", error)

except Exception as error:
    print("Diagnostic Failed:", type(error).__name__, error)
