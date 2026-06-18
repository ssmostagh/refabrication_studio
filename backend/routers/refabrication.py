import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from services import refabrication_service

router = APIRouter()

@router.get("/swatches")
def list_all_swatches():
    """
    Retrieves the indexed catalog of premium swatches, finishes, and dynamic uploaded materials
    across bags, apparel, furniture, and upholstery.
    """
    try:
        catalog = refabrication_service.get_all_swatches()
        return {"swatches": catalog}
    except Exception as e:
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
