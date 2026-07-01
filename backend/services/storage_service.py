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
        self.generated_dir = os.path.join(self.uploads_dir, "generated")
        
        # Ensure directories exist
        os.makedirs(self.swatches_dir, exist_ok=True)
        os.makedirs(self.products_dir, exist_ok=True)
        os.makedirs(self.generated_dir, exist_ok=True)
        
        # Staging & persistence paths
        self.pending_swatches: List[Dict] = []
        self.approved_swatches_db_path = os.path.join(self.base_dir, "config", "custom_swatches.json")
        if not os.path.exists(self.approved_swatches_db_path):
            with open(self.approved_swatches_db_path, "w") as f:
                json.dump([], f)
                
        self.gcs_bucket_name = os.environ.get("GCS_BUCKET_NAME")

    def save_product_upload(self, file_bytes: bytes, mime_type: str) -> str:
        """
        Saves an uploaded product image. Supports optional Google Cloud Storage (GCS)
        when GCS_BUCKET_NAME is set in the environment.
        """
        # Determine extension
        ext = "png"
        if "jpeg" in mime_type or "jpg" in mime_type:
            ext = "jpg"
        elif "webp" in mime_type:
            ext = "webp"
            
        filename = f"{uuid.uuid4()}.{ext}"

        if self.gcs_bucket_name:
            try:
                from google.cloud import storage
                client = storage.Client()
                bucket = client.bucket(self.gcs_bucket_name)
                gcs_path = f"uploads/products/{filename}"
                blob = bucket.blob(gcs_path)
                blob.upload_from_string(file_bytes, content_type=mime_type)
                return f"https://storage.googleapis.com/{self.gcs_bucket_name}/{gcs_path}"
            except Exception as e:
                print(f"Failed to upload product to GCS, falling back to local: {e}")

        filepath = os.path.join(self.products_dir, filename)
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        return f"/uploads/products/{filename}"

    def save_swatch_upload(self, file_bytes: bytes, mime_type: str) -> str:
        """
        Saves an uploaded custom swatch image.
        """
        ext = "png"
        if "jpeg" in mime_type or "jpg" in mime_type:
            ext = "jpg"
        elif "webp" in mime_type:
            ext = "webp"
            
        filename = f"{uuid.uuid4()}.{ext}"

        if self.gcs_bucket_name:
            try:
                from google.cloud import storage
                client = storage.Client()
                bucket = client.bucket(self.gcs_bucket_name)
                gcs_path = f"uploads/swatches/{filename}"
                blob = bucket.blob(gcs_path)
                blob.upload_from_string(file_bytes, content_type=mime_type)
                return f"https://storage.googleapis.com/{self.gcs_bucket_name}/{gcs_path}"
            except Exception as e:
                print(f"Failed to upload swatch to GCS, falling back to local: {e}")

        filepath = os.path.join(self.swatches_dir, filename)
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        return f"/uploads/swatches/{filename}"

    def get_custom_swatches(self) -> List[Dict]:
        """
        Returns approved custom swatches available in the public catalog.
        """
        try:
            with open(self.approved_swatches_db_path, "r") as f:
                return json.load(f)
        except Exception:
            return []

    def get_pending_swatches(self) -> List[Dict]:
        """
        Returns custom swatches pending review.
        """
        return self.pending_swatches

    def save_custom_swatch_metadata(self, swatch: Dict) -> None:
        """
        Saves new uploaded custom swatch into the pending review queue.
        """
        swatch["status"] = "pending"
        self.pending_swatches.append(swatch)

    def approve_custom_swatch(self, swatch_id: str) -> Optional[Dict]:
        """
        Approves a pending swatch and promotes it to the public catalog.
        """
        target_swatch = None
        remaining_pending = []
        for s in self.pending_swatches:
            if s.get("id") == swatch_id:
                target_swatch = s
            else:
                remaining_pending.append(s)
                
        if not target_swatch:
            return None
            
        self.pending_swatches = remaining_pending
        target_swatch["status"] = "approved"
        
        approved = self.get_custom_swatches()
        approved.append(target_swatch)
        try:
            with open(self.approved_swatches_db_path, "w") as f:
                json.dump(approved, f, indent=2)
        except Exception as e:
            print(f"Failed to save approved swatch to db: {e}")
            
        return target_swatch

    def get_swatch_by_id(self, swatch_id: str) -> Optional[Dict]:
        """
        Queries pending and approved custom swatches by ID.
        """
        for s in self.pending_swatches:
            if s.get("id") == swatch_id:
                return s
        for s in self.get_custom_swatches():
            if s.get("id") == swatch_id:
                return s
        return None

    def save_generated_image(self, file_bytes: bytes) -> str:
        """
        Saves a generated product image and returns the URL path.
        """
        filename = f"{uuid.uuid4()}.jpg"

        if self.gcs_bucket_name:
            try:
                from google.cloud import storage
                client = storage.Client()
                bucket = client.bucket(self.gcs_bucket_name)
                gcs_path = f"uploads/generated/{filename}"
                blob = bucket.blob(gcs_path)
                blob.upload_from_string(file_bytes, content_type="image/jpeg")
                return f"https://storage.googleapis.com/{self.gcs_bucket_name}/{gcs_path}"
            except Exception as e:
                print(f"Failed to upload generated image to GCS, falling back to local: {e}")

        filepath = os.path.join(self.generated_dir, filename)
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        return f"/uploads/generated/{filename}"

    def delete_custom_swatch(self, swatch_id: str) -> bool:
        """
        Deletes a custom swatch from either pending queue or approved catalog and removes its file.
        """
        target_swatch = None
        
        # Check pending queue first
        new_pending = []
        for s in self.pending_swatches:
            if s.get("id") == swatch_id:
                target_swatch = s
            else:
                new_pending.append(s)
        self.pending_swatches = new_pending
        
        # Check approved catalog if not in pending
        if not target_swatch:
            approved = self.get_custom_swatches()
            new_approved = []
            for s in approved:
                if s.get("id") == swatch_id:
                    target_swatch = s
                else:
                    new_approved.append(s)
            if target_swatch:
                try:
                    with open(self.approved_swatches_db_path, "w") as f:
                        json.dump(new_approved, f, indent=2)
                except Exception as e:
                    print(f"Failed to update approved swatches db: {e}")

        if not target_swatch:
            return False
            
        # Clean up local file
        assoc_file = target_swatch.get("associated_file", "")
        if assoc_file and assoc_file.startswith("/uploads/"):
            rel_path = assoc_file.lstrip("/")
            local_path = os.path.join(self.base_dir, rel_path)
            if os.path.exists(local_path):
                try:
                    os.remove(local_path)
                except Exception as e:
                    print(f"Failed to delete local swatch file: {e}")
                    
        return True


# Singleton instance
storage_instance = StorageService()

