
from dotenv import load_dotenv
from services.nextcloud import NextcloudService

load_dotenv()

try:
    print("\nConnecting to SAI NO SEKAI...")

    cloud = NextcloudService()
    files = cloud.list_root_files()

    print("\nSUCCESS! Nextcloud connection established.")
    print(f"Items found: {len(files)}")

    for item in files:
        print(f"[{item['type'].upper()}] {item['name']}")

except Exception as error:
    print("\nCONNECTION FAILED.")
    print(f"Error: {type(error).__name__}: {error}")
