from flask import Flask, jsonify, request, Response, stream_with_context
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
from requests.exceptions import RequestException, HTTPError

from services.nextcloud import NextcloudService
from urllib.parse import quote


load_dotenv()

app = Flask(__name__)

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": ["http://localhost:5173"]
        }
    }
)

# Maximum upload size: 100 MB
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024 * 1024


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "SAI NO SEKAI backend is running."
    }), 200


@app.route("/api/files", methods=["GET"])
def get_files():
    directory = request.args.get("path", "").strip()

    try:
        cloud = NextcloudService()
        files = cloud.list_directory(directory)

        return jsonify({
            "status": "success",
            "directory": directory or "/",
            "count": len(files),
            "files": files
        }), 200

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except RequestException:
        app.logger.exception("Directory listing failed")

        return jsonify({
            "status": "error",
            "message": "Unable to retrieve this directory."
        }), 502


@app.route("/api/folders", methods=["POST"])
def create_folder():
    data = request.get_json(silent=True) or {}
    folder_name = data.get("name", "").strip()
    parent = data.get("parent", "").strip()

    if not folder_name or "/" in folder_name or "\\" in folder_name:
        return jsonify({
            "status": "error",
            "message": "Please provide a valid folder name."
        }), 400

    folder_path = f"{parent}/{folder_name}" if parent else folder_name

    try:
        cloud = NextcloudService()
        cloud.create_folder(folder_path)

        return jsonify({
            "status": "success",
            "message": "Folder created successfully.",
            "folder": folder_path
        }), 201

    except FileExistsError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 409

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except RequestException:
        app.logger.exception("Folder creation failed")

        return jsonify({
            "status": "error",
            "message": "Unable to create folder in cloud storage."
        }), 502


@app.route("/api/files/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return jsonify({
            "status": "error",
            "message": "No file was provided."
        }), 400

    uploaded_file = request.files["file"]

    if not uploaded_file.filename:
        return jsonify({
            "status": "error",
            "message": "Please select a file."
        }), 400

    filename = secure_filename(uploaded_file.filename)

    if not filename:
        return jsonify({
            "status": "error",
            "message": "Invalid filename."
        }), 400

    folder = request.form.get("folder", "").strip()
    destination = f"{folder}/{filename}" if folder else filename

    try:
        cloud = NextcloudService()
        cloud.upload_file(destination, uploaded_file.stream)

        return jsonify({
            "status": "success",
            "message": "File uploaded successfully.",
            "filename": filename,
            "path": destination
        }), 201

    except FileExistsError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 409

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except RequestException:
        app.logger.exception("File upload failed")

        return jsonify({
            "status": "error",
            "message": "Unable to upload file to cloud storage."
        }), 502


@app.route("/api/files/download", methods=["GET"])
def download_file():
    file_path = request.args.get("path", "").strip()

    if not file_path:
        return jsonify({
            "status": "error",
            "message": "File path is required."
        }), 400

    try:
        cloud = NextcloudService()
        remote_file = cloud.download_file(file_path)

        filename = file_path.rsplit("/", 1)[-1]

        def generate():
            try:
                for chunk in remote_file.iter_content(chunk_size=64 * 1024):
                    if chunk:
                        yield chunk
            finally:
                remote_file.close()

        response = Response(
            stream_with_context(generate()),
            content_type=remote_file.headers.get(
                "Content-Type",
                "application/octet-stream"
            )
        )

        response.headers["Content-Disposition"] = (
            f"attachment; filename*=UTF-8''{quote(filename)}"
        )

        response.headers["X-Content-Type-Options"] = "nosniff"

        if "Content-Length" in remote_file.headers:
            response.headers["Content-Length"] = (
                remote_file.headers["Content-Length"]
            )

        return response

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except HTTPError as error:
        status = error.response.status_code if error.response is not None else 502

        return jsonify({
            "status": "error",
            "message": "File not found or download not permitted."
        }), 404 if status == 404 else 502

    except RequestException:
        app.logger.exception("File download failed")

        return jsonify({
            "status": "error",
            "message": "Unable to download file."
        }), 502



@app.route("/api/files/delete", methods=["DELETE"])
def delete_file():
    data = request.get_json(silent=True) or {}
    item_path = data.get("path", "")

    if not isinstance(item_path, str) or not item_path.strip():
        return jsonify({
            "status": "error",
            "message": "A valid file or folder path is required."
        }), 400

    try:
        cloud = NextcloudService()
        cloud.delete_item(item_path)

        return jsonify({
            "status": "success",
            "message": "Item deleted successfully.",
            "path": item_path
        }), 200

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except HTTPError as error:
        status = (
            error.response.status_code
            if error.response is not None
            else 502
        )

        error_details = (
            error.response.text[:1000]
            if error.response is not None
            else str(error)
        )

        app.logger.error(
            "Nextcloud DELETE failed. HTTP %s: %s",
            status,
            error_details
        )

        return jsonify({
            "status": "error",
            "message": "Nextcloud rejected the delete request.",
            "nextcloud_status": status,
            "details": error_details
        }), 502

    except RequestException:
        app.logger.exception("Item deletion failed")

        return jsonify({
            "status": "error",
            "message": "Unable to delete this item."
        }), 502



if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
