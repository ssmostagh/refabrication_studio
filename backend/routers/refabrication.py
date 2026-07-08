import base64
import os
import urllib.parse
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Request, Header, Query
from pydantic import BaseModel
from typing import Optional
from services import refabrication_service

router = APIRouter()

ADMIN_KEY = os.environ.get("ADMIN_KEY")

def check_admin(x_admin_key: Optional[str] = Header(None), admin_key: Optional[str] = Query(None)):
    raw_env_key = os.environ.get("ADMIN_KEY") or ADMIN_KEY or "thisisademo"
    current_key = raw_env_key.strip("'\" \t\r\n")
    provided = (x_admin_key or admin_key or "").strip("'\" \t\r\n")
    if not current_key or provided != current_key:
        raise HTTPException(status_code=403, detail="Admin authorization required")

@router.get("/swatches")
def list_all_swatches(admin_key: Optional[str] = Query(None)):
    """
    Retrieves the indexed catalog of premium swatches and approved custom materials.
    """
    try:
        catalog = refabrication_service.get_all_swatches()
        current_key = (os.environ.get("ADMIN_KEY") or "").strip()
        if current_key and (admin_key or "").strip() == current_key:
            pending = refabrication_service.get_pending_swatches()
            return {"swatches": catalog, "pending": pending}
        return {"swatches": catalog}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/swatches/pending")
def list_pending_swatches(admin_key: Optional[str] = Query(None), x_admin_key: Optional[str] = Header(None)):
    """
    Retrieves custom swatches in the review queue. Protected by Admin Key.
    """
    check_admin(x_admin_key, admin_key)
    try:
        pending = refabrication_service.get_pending_swatches()
        return {"pending": pending}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/swatches/{swatch_id}/approve")
def approve_swatch(swatch_id: str, admin_key: Optional[str] = Query(None), x_admin_key: Optional[str] = Header(None)):
    """
    Approves a pending swatch and publishes it to the public catalog. Protected by Admin Key.
    """
    check_admin(x_admin_key, admin_key)
    try:
        approved_swatch = refabrication_service.approve_custom_swatch(swatch_id)
        if not approved_swatch:
            raise HTTPException(status_code=404, detail="Pending swatch not found")
        return {"status": "success", "swatch": approved_swatch}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/swatches/{swatch_id}")
def delete_swatch(swatch_id: str, admin_key: Optional[str] = Query(None), x_admin_key: Optional[str] = Header(None)):
    """
    Deletes or rejects a custom material swatch by ID. Protected by Admin Key.
    """
    check_admin(x_admin_key, admin_key)
    try:
        success = refabrication_service.delete_custom_swatch(swatch_id)
        if not success:
            raise HTTPException(status_code=404, detail="Custom swatch not found")
        return {"status": "success", "message": f"Swatch {swatch_id} deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sample_products")

def list_sample_products():
    """
    Lists all sample products uploaded to uploads/sample_products/ folder.
    """
    try:
        samples = refabrication_service.get_sample_products()
        return {"samples": samples}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/upload_swatch")
async def upload_custom_swatch(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    fiber_content: Optional[str] = Form(None),
    gsm: Optional[str] = Form(None)
):
    """
    Uploads a physical material swatch image and puts it through the parameterized material template
    using Gemini Flash Lite, saving it to Cloud Run ready persistent storage.
    """
    try:
        swatch_bytes = await file.read()
        mime_type = file.content_type or "image/png"
        original_filename = file.filename or "custom_material.png"
        
        new_swatch = refabrication_service.analyze_custom_swatch(
            swatch_bytes=swatch_bytes,
            mime_type=mime_type,
            original_filename=original_filename,
            given_name=name,
            fiber_content=fiber_content,
            gsm=gsm
        )
        
        return {"status": "success", "swatch": new_swatch}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate")
async def generate_product_refabrication(
    file: UploadFile = File(...),
    swatch_id: str = Form(...),
    feedback: Optional[str] = Form(None),
    aspect_ratio: Optional[str] = Form("1:1"),
    image_size: Optional[str] = Form("2K")
):
    """
    Perform deep re-fabrication texture replacement on a product image using Gemini Flash Image.
    """
    try:
        product_bytes = await file.read()
        mime_type = file.content_type or "image/png"
        
        result_bytes = refabrication_service.generate_refabrication(
            product_bytes=product_bytes,
            swatch_id=swatch_id,
            feedback=feedback,
            product_mime=mime_type,
            aspect_ratio=aspect_ratio,
            image_size=image_size
        )
        
        b64_img = base64.b64encode(result_bytes).decode("utf-8")
        mime_response = "image/jpeg" # Gemini output
        
        return {
            "image": f"data:{mime_response};base64,{b64_img}"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class AgentGeneratePayload(BaseModel):
    product_image_base64: str
    swatch_id: str
    feedback: Optional[str] = None
    aspect_ratio: Optional[str] = "1:1"
    image_size: Optional[str] = "2K"
    product_mime_type: Optional[str] = "image/png"

@router.post("/agent/generate")
async def agent_generate_refabrication(request: Request, payload: AgentGeneratePayload):
    """
    Agent endpoint designed for ADK integration. Takes JSON payload, decodes base64,
    performs generative refabrication, saves both base product and result, and returns
    absolute URLs along with an A2UI deep-link configuration.
    """
    try:
        # Decode base64 product image
        b64_data = payload.product_image_base64
        if "," in b64_data:
            b64_data = b64_data.split(",")[1]
        product_bytes = base64.b64decode(b64_data)
        
        # Save base product image
        product_mime = payload.product_mime_type or "image/png"
        saved_product_path = refabrication_service.storage_instance.save_product_upload(
            product_bytes, product_mime
        )
        
        # Generate refabrication
        result_bytes = refabrication_service.generate_refabrication(
            product_bytes=product_bytes,
            swatch_id=payload.swatch_id,
            feedback=payload.feedback,
            product_mime=product_mime,
            aspect_ratio=payload.aspect_ratio,
            image_size=payload.image_size
        )
        
        # Save generated output
        saved_generated_path = refabrication_service.storage_instance.save_generated_image(result_bytes)
        
        # Build absolute URLs
        base_url = str(request.base_url).rstrip("/")
        abs_product_url = f"{base_url}{saved_product_path}"
        abs_generated_url = f"{base_url}{saved_generated_path}"
        
        # Find swatch name
        swatch = refabrication_service.find_swatch_by_id(payload.swatch_id)
        swatch_name = swatch.get("name", "Premium Material") if swatch else "Premium Material"
        
        # Build A2UI URL
        frontend_base_url = os.environ.get("FRONTEND_BASE_URL", base_url).rstrip("/")
        
        a2ui_query = urllib.parse.urlencode({
            "swatch_id": payload.swatch_id,
            "product_url": abs_product_url,
            "generated_url": abs_generated_url,
            "feedback": payload.feedback or ""
        })
        a2ui_url = f"{frontend_base_url}/a2ui?{a2ui_query}"
        
        return {
            "status": "success",
            "product_image_url": abs_product_url,
            "generated_image_url": abs_generated_url,
            "swatch_id": payload.swatch_id,
            "swatch_name": swatch_name,
            "a2ui": {
                "url": a2ui_url,
                "title": f"Refabrication View: {swatch_name}",
                "width": "100%",
                "height": "650px"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

