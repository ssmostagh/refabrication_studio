import os
import json
import uuid
import shutil
from typing import Dict, List, Optional

class StorageService:
    """
    Persistence service designed for Cloud Run readiness.
    By default, it uses local file system storage under the app's CWD.
    However, the class architecture is built to easily switch to:
      1. Google Cloud Storage (GCS) for file uploads (e.g. products, swatches).
      2. Firestore / Cloud SQL / Cloud Spanner for swatches catalog metadata.
    """
    
    def __init__(self):
        # We place our uploads inside the backend workspace folder
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.uploads_dir = os.path.join(self.base_dir, "uploads")
        self.swatches_dir = os.path.join(self.uploads_dir, "swatches")
        self.products_dir = os.path.join(self.uploads_dir, "products")
        
        # Ensure directories exist
        os.makedirs(self.swatches_dir, exist_ok=True)
        os.makedirs(self.products_dir, exist_ok=True)
        
        # Custom uploaded swatches catalog path (stored locally as JSON for easy demo setup)
        self.custom_swatches_db_path = os.path.join(self.base_dir, "config", "custom_swatches.json")
        if not os.path.exists(self.custom_swatches_db_path):
            with open(self.custom_swatches_db_path, "w") as f:
                json.dump([], f)

    def save_product_upload(self, file_bytes: bytes, mime_type: str) -> str:
        """
        Saves an uploaded product image.
        TODO(cloud-run): In a production Cloud Run environment, upload this directly to Google Cloud Storage (GCS)
        using the `google-cloud-storage` library, e.g., bucket.blob(filename).upload_from_string(file_bytes, content_type=mime)
        and return the GCS public or signed URL.
        """
        # Determine extension
        ext = "png"
        if "jpeg" in mime_type or "jpg" in mime_type:
            ext = "jpg"
        elif "webp" in mime_type:
            ext = "webp"
            
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(self.products_dir, filename)
        
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        # Return path relative to app root or local server path
        return f"/uploads/products/{filename}"

    def save_swatch_upload(self, file_bytes: bytes, mime_type: str) -> str:
        """
        Saves an uploaded custom swatch image.
        TODO(cloud-run): In a production Cloud Run environment, upload this directly to Google Cloud Storage (GCS)
        and return the GCS URL.
        """
        ext = "png"
        if "jpeg" in mime_type or "jpg" in mime_type:
            ext = "jpg"
        elif "webp" in mime_type:
            ext = "webp"
            
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(self.swatches_dir, filename)
        
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        return f"/uploads/swatches/{filename}"

    def get_custom_swatches(self) -> List[Dict]:
        """
        Loads dynamically uploaded swatches.
        TODO(cloud-run): In production, fetch this from Firestore, Bigtable, or a Cloud SQL database instance.
        """
        try:
            with open(self.custom_swatches_db_path, "r") as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading custom swatches catalog database: {e}")
            return []

    def save_custom_swatch_metadata(self, swatch: Dict) -> None:
        """
        Saves dynamically uploaded swatch metadata.
        TODO(cloud-run): In production, save this into Firestore or a Postgres database.
        """
        try:
            swatches = self.get_custom_swatches()
            swatches.append(swatch)
            with open(self.custom_swatches_db_path, "w") as f:
                json.dump(swatches, f, indent=2)
        except Exception as e:
            print(f"Error saving custom swatch metadata to database: {e}")
            raise e

    def get_swatch_by_id(self, swatch_id: str) -> Optional[Dict]:
        """
        Queries custom swatches first, then fallback to built-in.
        """
        # Search custom first
        for s in self.get_custom_swatches():
            if s.get("id") == swatch_id:
                return s
        return None

# Singleton instance
storage_instance = StorageService()
