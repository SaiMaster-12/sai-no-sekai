import os
import requests
import xml.etree.ElementTree as ET
from requests.auth import HTTPBasicAuth
from urllib.parse import quote, unquote, urlparse

class NextcloudService:
    def __init__(self):
        self.base_url = os.getenv("NEXTCLOUD_URL", "").rstrip("/")
        self.username = os.getenv("NEXTCLOUD_USERNAME")
        self.password = os.getenv("NEXTCLOUD_APP_PASSWORD")

        if not all([self.base_url, self.username, self.password]):
            raise ValueError("Missing Nextcloud environment configuration.")

        encoded_username = quote(self.username, safe="")

        self.webdav_url = (
            f"{self.base_url}/remote.php/dav/files/{encoded_username}/"
        )

        self.auth = HTTPBasicAuth(self.username, self.password)

    
    
    def list_directory(self, directory=""):
        directory_url = (
            self.webdav_url
            if not directory
            else self._build_path_url(directory) + "/"
        )

        headers = {
            "Depth": "1",
            "Content-Type": "application/xml"
        }

        body = """<?xml version="1.0"?>
        <d:propfind xmlns:d="DAV:">
            <d:prop>
                <d:resourcetype/>
                <d:getcontentlength/>
                <d:getlastmodified/>
            </d:prop>
        </d:propfind>"""

        response = requests.request(
            "PROPFIND",
            directory_url,
            auth=self.auth,
            headers=headers,
            data=body,
            timeout=15
        )

        response.raise_for_status()

        if response.status_code != 207:
            raise RuntimeError(
                f"Unexpected WebDAV response: {response.status_code}"
            )

        namespace = {"d": "DAV:"}
        root = ET.fromstring(response.content)

        base_path = unquote(urlparse(directory_url).path)
        files = []

        for item in root.findall("d:response", namespace):
            href = item.findtext(
                "d:href",
                default="",
                namespaces=namespace
            )

            if not href:
                continue

            href_path = unquote(urlparse(href).path)

            if not href_path.startswith(base_path):
                continue

            relative_path = href_path[len(base_path):].strip("/")

            # Ignore the directory itself.
            if not relative_path:
                continue

            properties = item.find(".//d:prop", namespace)

            if properties is None:
                continue

            name = relative_path.split("/")[-1]

            resource_type = properties.find(
                "d:resourcetype",
                namespace
            )

            is_directory = (
                resource_type is not None
                and resource_type.find("d:collection", namespace) is not None
            )

            files.append({
                "name": name,
                "type": "folder" if is_directory else "file",
                "size": properties.findtext(
                    "d:getcontentlength",
                    default="0",
                    namespaces=namespace
                ),
                "last_modified": properties.findtext(
                    "d:getlastmodified",
                    default="",
                    namespaces=namespace
                )
            })

        return files

    def list_root_files(self):
        return self.list_directory()

    def download_file(self, file_path):
        url = self._build_path_url(file_path)

        response = requests.get(
            url,
            auth=self.auth,
            stream=True,
            timeout=(15, 120)
        )

        response.raise_for_status()
        return response

    def delete_item(self, item_path):
        url = self._build_path_url(item_path)

        response = requests.delete(
            url,
            auth=self.auth,
            timeout=30
        )

        response.raise_for_status()
        return True


    def _build_path_url(self, relative_path):
        if not isinstance(relative_path, str) or not relative_path.strip():
            raise ValueError("A valid file or folder path is required.")

        if "\\" in relative_path:
            raise ValueError("Invalid path.")

        parts = relative_path.strip("/").split("/")

        if any(part in ("", ".", "..") for part in parts):
            raise ValueError("Invalid path.")

        encoded_path = "/".join(
            quote(part, safe="") for part in parts
        )

        return self.webdav_url + encoded_path

    def create_folder(self, folder_path):
        url = self._build_path_url(folder_path)

        response = requests.request(
            "MKCOL",
            url,
            auth=self.auth,
            timeout=15
        )

        if response.status_code == 201:
            return True

        if response.status_code == 405:
            raise FileExistsError("A folder or file with this name already exists.")

        response.raise_for_status()
        raise RuntimeError(
            f"Unexpected folder creation response: {response.status_code}"
        )

    def upload_file(self, file_path, file_stream):
        url = self._build_path_url(file_path)

        response = requests.put(
            url,
            data=file_stream,
            auth=self.auth,
            headers={"If-None-Match": "*"},
            timeout=(15, 120)
        )

        if response.status_code == 412:
            raise FileExistsError("A file with this name already exists.")

        response.raise_for_status()

        if response.status_code not in (200, 201, 204):
            raise RuntimeError(
                f"Unexpected upload response: {response.status_code}"
            )

        return True
