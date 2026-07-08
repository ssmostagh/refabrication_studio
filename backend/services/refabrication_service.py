import os
import json
import uuid
import base64
import time
from typing import Optional, Dict, List, Tuple
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part, ImageConfig
from services.storage_service import storage_instance

# Strict Preview Model Specifications
EXTRACTION_MODEL = "gemini-3.1-flash-lite-preview"
FABRICATION_MODEL = "gemini-3.1-flash-image"

CONFIG_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SWATCHES_INDEX_PATH = os.path.join(CONFIG_DIR, "config", "swatches_index.json")

def get_client() -> genai.Client:
    """
    Initializes and returns the Google GenAI client configured for Vertex AI.
    Loads Google Auth credentials and explicitly overrides the credentials quota project
    to project_id, ensuring no stale ADC quota project (e.g. intproj-genmedia-industries)
    is ever sent to Vertex AI.
    """
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT") or os.environ.get("GCP_PROJECT")
    
    # Only fall back to local gcloud CLI if NOT running on Cloud Run (K_SERVICE is unset)
    if (not project_id or project_id == "None") and not os.environ.get("K_SERVICE"):
        try:
            import subprocess
            res = subprocess.run(["gcloud", "config", "get-value", "project"], capture_output=True, text=True, timeout=2)
            if res.returncode == 0 and res.stdout.strip():
                project_id = res.stdout.strip()
        except Exception:
            pass

    if not project_id or project_id == "None":
        raise ValueError("GOOGLE_CLOUD_PROJECT environment variable is missing or empty.")

    # Explicitly set environment variables
    os.environ["GOOGLE_CLOUD_PROJECT"] = project_id
    os.environ["GOOGLE_CLOUD_QUOTA_PROJECT"] = project_id
    os.environ["GCP_PROJECT"] = project_id

    # Load default credentials and explicitly override _quota_project_id
    import google.auth
    credentials, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])
    if hasattr(credentials, "_quota_project_id"):
        credentials._quota_project_id = project_id

    location = os.environ.get("GOOGLE_PREVIEW_REGION", "global")
    
    return genai.Client(
        vertexai=True,
        credentials=credentials,
        project=project_id,
        location=location,
    )

def delete_custom_swatch(swatch_id: str) -> bool:
    return storage_instance.delete_custom_swatch(swatch_id)

def get_pending_swatches() -> List[Dict]:
    return storage_instance.get_pending_swatches()

def approve_custom_swatch(swatch_id: str) -> Optional[Dict]:
    return storage_instance.approve_custom_swatch(swatch_id)

def load_builtin_swatches() -> List[Dict]:
    """Loads the base catalog config index."""
    candidate_paths = [
        SWATCHES_INDEX_PATH,
        os.path.join(os.getcwd(), "config", "swatches_index.json"),
        os.path.join(os.getcwd(), "backend", "config", "swatches_index.json")
    ]
    target_path = next((p for p in candidate_paths if os.path.exists(p)), None)
    if not target_path:
        print(f"Warning: swatches_index.json not found in candidates: {candidate_paths}")
        return []
    try:
        with open(target_path, "r") as f:
            data = json.load(f)
            return data.get("swatches", [])
    except Exception as e:
        print(f"Error reading swatches catalog: {e}")
        return []

def get_all_swatches() -> List[Dict]:
    """Retrieves both built-in swatches and dynamically uploaded/parameterized custom swatches."""
    builtin = load_builtin_swatches()
    custom = storage_instance.get_custom_swatches()
    return custom + builtin

def get_sample_products() -> List[Dict]:
    """Lists all sample products uploaded to uploads/sample_products/ folder."""
    candidate_dirs = [
        os.path.join(CONFIG_DIR, "uploads", "sample_products"),
        os.path.join(os.getcwd(), "uploads", "sample_products"),
        os.path.join(os.getcwd(), "backend", "uploads", "sample_products")
    ]
    sample_dir = next((d for d in candidate_dirs if os.path.exists(d) and os.listdir(d)), candidate_dirs[0])
    if not os.path.exists(sample_dir):
        os.makedirs(sample_dir, exist_ok=True)
        return []
    
    samples = []
    image_exts = {".png", ".jpg", ".jpeg", ".webp"}
    
    for filename in sorted(os.listdir(sample_dir)):
        name_part, ext = os.path.splitext(filename)
        if ext.lower() in image_exts:
            display_name = name_part.replace("_", " ").replace("-", " ").title()
            
            if ext.lower() == ".png":
                mime = "image/png"
            elif ext.lower() == ".webp":
                mime = "image/webp"
            else:
                mime = "image/jpeg"
                
            samples.append({
                "id": name_part,
                "name": display_name,
                "url": f"/uploads/sample_products/{filename}",
                "mime": mime
            })
            
    return samples

def find_swatch_by_id(swatch_id: str) -> Optional[Dict]:
    """Finds a swatch by ID across custom and built-in catalogs."""
    for s in get_all_swatches():
        if s.get("id") == swatch_id:
            return s
    return None

def analyze_custom_swatch(
    swatch_bytes: bytes,
    mime_type: str,
    original_filename: str,
    given_name: Optional[str] = None,
    fiber_content: Optional[str] = None,
    gsm: Optional[str] = None
) -> Dict:
    """
    Dynamically analyzes an uploaded swatch image using Gemini Flash Lite.
    Puts the swatch through a robust parameterized template to determine its vertical,
    material composition, color hex, temper, light interaction, aging properties, and hand-feel.
    Persists the new parameterized swatch into the database.
    """
    client = get_client()
    
    saved_filepath = storage_instance.save_swatch_upload(swatch_bytes, mime_type)
    swatch_uuid = f"custom_swatch_{uuid.uuid4().hex[:8]}"
    
    hints = []
    if given_name or original_filename:
        hints.append(f"suggested name: '{given_name or original_filename}'")
    if fiber_content:
        hints.append(f"known fiber content/composition: '{fiber_content}'")
    if gsm:
        hints.append(f"known weight: {gsm} GSM")
        
    display_hint = " User provided details: " + ", ".join(hints) + "." if hints else ""
    
    prompt = f"""
    Analyze this physical material swatch image and put it through our standardized material parameterization template for deep generative refabrication.
    {display_hint}
    
    Examine the visual topography, weave, grain, fiber density, specular light reflections, and tactile qualities.
    Determine the type of material (e.g. Fabric/Leather, Metal/Hard Alloy, or Wood/Timber) and select the corresponding template structure for the "desc" field.
    
    CRITICAL: If the user provided a known fiber content/composition or weight (GSM), you MUST use those exact details in the "fiber_content" field and incorporate the specified GSM into the "Weight and Body" section of the "desc" field.
    
    You MUST return strict JSON only. Do not wrap in markdown backticks or formatting:
    {{
      "name": "Elegant, polished title for this material swatch (use suggested name if appropriate, e.g. 'Brushed Charcoal Cashmere', 'Tumbled Mahogany Leather', or 'Select Heartwood Cherry')",
      "category": "Leathers" | "Fabrics" | "Woods" | "Metals" | "Specialty",
      "fiber_content": "Material composition / Base Alloy / Wood Species (e.g. 'Brushed Architectural Brass', '100% Habotai Silk', 'Natural Walnut Timber')",
      "percentage": "100%",
      "color_hex": "#HEXCODE",
      "desc": "If material is a Fabric, Leather, or Textile, use this template exactly:
Visual Properties:
Drape and Flow: [Describe how it hangs, moves, and reacts to gravity]
Sheerness and Light Interaction: [Describe opacity, sheen, and light handling]
Texture and Weave: [Describe the weave pattern, tactile surface, and visual grain]
Wrinkling: [Describe resilience and the nature of the creases]
Physical Properties:
Weight and Body: [Describe the weight in GSM and how it impacts the hand-feel]

If material is a Metal or Hard Alloy, use this template exactly:
Visual Properties:
Reflection and Luster: [Describe how it reflects light, light diffusion, and surface sheen]
Surface Appearance: [Describe color depth, oxidation, grain, or visual texture]
Tactile and Physical Properties:
Weight and Density: [Describe the perceived weight/heft and coldness]
Malleability and Durability: [Describe how it holds shape, susceptibility to scratches, and long-term wear/patina]
Usage Context: [Describe what this material is best suited for, e.g., structural vs. decorative]

If material is Wood or Natural Timber, use this template exactly:
Visual Properties:
Grain and Figure: [Describe the movement of the grain, patterns like burl/curly, and visual consistency]
Color and Tone: [Describe the natural hues, how it reacts to light, and color depth]
Tactile and Physical Properties:
Surface Quality: [Describe the texture—porous, smooth, or grainy—and how it feels to the touch]
Durability and Aging: [Describe susceptibility to dents, impact resistance, and how it develops a patina over time]
Workability: [Briefly describe how it takes finishes, stains, or oils]"
    }}
    """
    
    try:
        response = client.models.generate_content(
            model=EXTRACTION_MODEL,
            contents=[
                Part.from_bytes(data=swatch_bytes, mime_type=mime_type),
                Part.from_text(text=prompt)
            ],
            config=GenerateContentConfig(
                temperature=0.2,
                response_modalities=[Modality.TEXT],
                response_mime_type="application/json"
            )
        )
        text = response.text.strip()
        if text.startswith("```"):
            text = text.strip("`").strip("json").strip()
            
        data = json.loads(text)
        data["id"] = swatch_uuid
        data["associated_file"] = saved_filepath
        
        # Persist to database
        storage_instance.save_custom_swatch_metadata(data)
        return data

    except Exception as e:
        print(f"Dynamic swatch parameterization extraction failed: {e}")
        # Build secure, high-quality fallback template
        fallback_name = given_name or original_filename.split(".")[0].replace("_", " ").title()
        fallback_fiber = fiber_content or "Premium Material Fabrication"
        fallback_desc = "Visual Properties:\nGrain and Surface: Premium tailored texture with deep organic grain and clean surface consistency.\nLight Interaction and Finish: Subtle semi-matte sheen that diffuses ambient light elegantly.\nAging and Patina: Excellent durability engineered for long-term premium product lifecycles.\nDrape and Structure: Resilient, adaptable temper holding gorgeous structural lines across bags, apparel, and furniture silhouettes.\nPhysical Properties:\nWeight and Hand-Feel: Sophisticated tactile hand-feel with excellent substance and high-quality heft."
        if gsm:
            fallback_desc += f"\nWeight and Body: {gsm} GSM weight with high-quality body."
            
        fallback_swatch = {
            "id": swatch_uuid,
            "name": f"{fallback_name} Swatch",
            "category": "Universal Materials",
            "fiber_content": fallback_fiber,
            "percentage": "100%",
            "color_hex": "#6E7E85",
            "associated_file": saved_filepath,
            "desc": fallback_desc
        }
        storage_instance.save_custom_swatch_metadata(fallback_swatch)
        return fallback_swatch

def analyze_product_features(product_bytes: bytes, mime_type: str) -> Dict:
    """
    Analyzes the product image dynamically using Gemini Flash Lite to extract
    the product vertical category, visual structural markers, and any visible brands.
    """
    client = get_client()
    
    prompt = """
    Analyze this product image and extract its vertical category, visual design topography, hardware assets, and branding marks.
    We need this structured metadata to guide a downstream generative texture swap/re-fabrication model safely.
    
    You MUST return strict JSON only. Do not wrap in markdown backticks:
    {
      "product_type": "handbag" | "footwear" | "apparel" | "furniture" | "accessories" | "other",
      "brand": "string" | null,                     // e.g. "COACH", "HERMAN MILLER", "GUCCI", or null
      "identifiable_text_logo": "string" | null,     // Any explicit letters/names stamped/engraved
      "hardware_features": ["string"],               // e.g. ["zipper", "metal chair legs", "buckles", "buttons", "spring clasp"]
      "has_prominent_stitching": boolean
    }
    """
    
    try:
        response = client.models.generate_content(
            model=EXTRACTION_MODEL,
            contents=[
                Part.from_bytes(data=product_bytes, mime_type=mime_type),
                Part.from_text(text=prompt)
            ],
            config=GenerateContentConfig(
                temperature=0.0,
                response_modalities=[Modality.TEXT],
                response_mime_type="application/json"
            )
        )
        text = response.text.strip()
        if text.startswith("```"):
            text = text.strip("`").strip("json").strip()
            
        return json.loads(text)
    except Exception as e:
        print(f"Dynamic product feature extraction failed: {e}")
        return {
            "product_type": "product",
            "brand": None,
            "identifiable_text_logo": None,
            "hardware_features": ["hardware highlights", "metal accents", "structural framing"],
            "has_prominent_stitching": True
        }

def generate_refabrication(
    product_bytes: bytes,
    swatch_id: str,
    feedback: Optional[str] = None,
    product_mime: str = "image/png",
    aspect_ratio: Optional[str] = "1:1",
    image_size: Optional[str] = "2K"
) -> bytes:
    """
    Re-fabricate a base product dynamically into a premium target swatch material.
    Uses real-time feature visual detection to shape safe, brand-preservative prompt blueprints
    across bags, apparel, furniture, and accessories.
    """
    # 1. Fetch Swatch specifications
    swatch = find_swatch_by_id(swatch_id)
    
    # Load swatch image bytes to pass as a multimodal reference image if available
    swatch_bytes = None
    swatch_mime = "image/png"
    if swatch and swatch.get("associated_file"):
        path = swatch.get("associated_file").lstrip("/")
        abs_path = os.path.join(CONFIG_DIR, path)
        if os.path.exists(abs_path):
            try:
                with open(abs_path, "rb") as f:
                    swatch_bytes = f.read()
                if path.endswith(".jpg") or path.endswith(".jpeg"):
                    swatch_mime = "image/jpeg"
                elif path.endswith(".webp"):
                    swatch_mime = "image/webp"
            except Exception as e:
                print(f"Failed to read swatch reference file: {e}")

    if swatch:
        swatch_desc = swatch.get("desc", "")
        swatch_name = swatch.get("name", "Premium Material")
        swatch_fiber = swatch.get("fiber_content", "Premium Fabrication")
        if "denim" in swatch.get("id", "").lower() and "suede" in swatch_desc.lower():
            swatch_desc += "\nCRITICAL TEXTURE INTEGRITY: This is premium, high-end natural animal suede leather dyed in a rich indigo denim color. It is absolutely NOT woven cotton denim fabric or jeans material. No woven fabric lines, threads, or diagonal textile weaves should be visible. It is pure, non-reflective velvety blue suede leather."
    else:
        friendly_name = swatch_id.replace("_", " ").title()
        swatch_name = friendly_name
        swatch_fiber = "Custom Fabrication"
        swatch_desc = f"A premium {friendly_name} material fabrication with high-end texture and clean surface finish."

    # 2. Dynamically Extract Target Product Structural Geometry
    features = analyze_product_features(product_bytes, product_mime)
    p_type = features.get("product_type", "product").lower()
    brand = features.get("brand") or features.get("identifiable_text_logo") or ""
    hardware = features.get("hardware_features", [])
    has_stitch = features.get("has_prominent_stitching", True)
    
    print(f"Dynamic Fabrication Model Mapping -> Category: {p_type.upper()}, Brand: {brand.upper() if brand else 'GENERIC'}, Target Material: {swatch_name}")

    # 3. Assemble Custom Dynamic Brand & Structural Protection Blueprints
    category_instructions = []
    
    # Hardware/Metal preservations
    feat_names = ", ".join(hardware) if hardware else "structural highlights"
    category_instructions.append(f"- CRITICAL HARDWARE & STRUCTURAL PRESERVATION: The {p_type}'s original structural components (such as {feat_names}), zippers, buckles, chair leg structures, metallic bases, loops, snaps, eyelets, and fasteners MUST be preserved and copied with 100% structural accuracy, retaining their exact original pixels, shapes, reflections, and metallic colors completely untouched. Absolutely do NOT generate or append any unreferenced hardware elements.")
    
    # Structural Stitch Lines
    if has_stitch and p_type in ["handbag", "apparel", "footwear", "upholstery"]:
        category_instructions.append(f"- CRITICAL STITCHING & SEAM PRESERVATION: All visible structural stitching lines, thread pathways, garment seams, pleats, and tailoring margins must be preserved exactly, mapping cleanly over the new material textures without fading or vanishing.")
        
    # Text/Stamp logo protections
    if brand:
        brand_upper = brand.upper()
        category_instructions.append(f"- CRITICAL BRANDING & LOGO PRESERVATION: The {p_type}'s visible signature branding stamp, tag, or engraved logo (stamping '{brand_upper}') MUST be preserved with absolute 100% pixel-perfect styling, retaining its exact thin font weight, letter spacing (kerning), and placement. The stamp/tag must sit flat and crisp on top of the new material with absolute thinness and elegant legibility. Do NOT blur, bold, smudge, or distort the lettering.")
        if p_type == "handbag" and "COACH" in brand_upper:
            category_instructions.append("- CRITICAL HANGTAG PRESERVATION: The leather branding hangtag must match the exact material color and texture of the handbag. The brand name 'COACH' must remain clearly embossed in sharp uppercase letters on the hangtag.")
    else:
        category_instructions.append("- LOGO & STAMP PROTECTION: Any small brand marks, text engravings, or labels visible on the product must remain flat, clean, and perfectly legible. Absolutely do NOT smudge or blur visible branding highlights.")

    # Texture Mappings based on swatch composition
    if "wood" in swatch_fiber.lower() or "hardwood" in swatch_name.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The primary structure of the {p_type} in the first image must be completely transformed into the beautiful solid natural wood specified. Render sweeping cathedral wood grain patterns and rich heartwood tones with flawless photographic realism."
    elif "metal" in swatch_fiber.lower() or "brass" in swatch_name.lower() or "alloy" in swatch_fiber.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The primary surfaces of the {p_type} in the first image must be transformed into the flawless solid architectural metallic finish specified, complete with authentic directional linishing and luxurious specular light diffusion."
    elif "suede" in swatch_name.lower() or "suede" in swatch_desc.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The original material texture of the {p_type} in the first image must be COMPLETELY erased and replaced with the smooth, velvety, finely brushed suede nap specified. Any original bumps, pebbled grains, woven canvas weaves, or patent sheens must be completely removed, ensuring a non-reflective, soft matte finish."
    elif "pebble" in swatch_name.lower() or "pebble" in swatch_desc.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The original material texture of the {p_type} in the first image must be COMPLETELY replaced with a prominent, highly defined tumbled pebble-grain texture. All smooth, woven, or suede surfaces must show a rich grain topography."
    elif "twill" in swatch_name.lower() or "cotton" in swatch_fiber.lower() or "velvet" in swatch_name.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: Transform the product's primary surface material into the luxurious textile fabric specified in the specifications. Show pristine fabric weave structure, pile depth, and correct cloth draping without warping original cut contours."
    else:
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: Erase the original surface texture and replace it with the clean, premium material fabrication and color specified in the NEW MATERIAL SPECIFICATIONS."

    category_rules_text = "\n    ".join(category_instructions)

    # 4. Build High-Fidelity Refabrication Prompt
    prompt_ref = "completely re-fabricated using the exact material texture, color, and pattern shown in the second image (material swatch)" if swatch_bytes else f"completely re-fabricated in the new material specified below ({swatch_name})"
    ruler_ref = "If the second image (material swatch) contains a ruler, measuring tape, or scale indicator, use it" if swatch_bytes else "If the material swatch image contains a ruler, measuring tape, or scale indicator, use it"

    prompt = f"""
    Generate a high-quality, photorealistic product shot of the {p_type} in the first image, {prompt_ref}. All textures, material grains, stitchings, wood/metal/fabric details, and hardware engravings must be rendered with pristine, high-fidelity clarity.
    
    NEW MATERIAL SPECIFICATIONS:
    Material Name: {swatch_name}
    Composition: {swatch_fiber}
    Details:
    {swatch_desc}
    
    INSTRUCTIONS:
    {category_rules_text}
    {texture_mapping}
    - PATTERN SCALE & RULER EXCLUSION: {ruler_ref} to determine the correct real-world scale of the pattern. The pattern on the final product must match this scale proportionally relative to the product's dimensions. Crucially, do NOT render, print, or project the ruler, scale markings, or any text from the swatch image onto the product itself.
    - The background and lighting must remain clean, minimal, and professionally lit, matching the original image setting perfectly.
    - Output only the final re-fabricated product image.
    """

    if feedback and feedback.strip():
        prompt += f"\n\nUSER ADJUSTMENT FEEDBACK FOR RE-GENERATION:\n{feedback.strip()}\nCRITICAL: You MUST strictly follow the above user adjustment feedback while preserving all other structural and branding constraints."

    # 5. Call Vertex AI Modality Image generator
    contents = [
        Part.from_bytes(data=product_bytes, mime_type=product_mime),
    ]
    if swatch_bytes:
        contents.append(Part.from_bytes(data=swatch_bytes, mime_type=swatch_mime))
        
    contents.append(Part.from_text(text=prompt))

    client = get_client()
    t0 = time.time()
    print(f"Starting Generative Re-fabrication for swatch '{swatch_id}'...")
    
    try:
        response = client.models.generate_content(
            model=FABRICATION_MODEL,
            contents=contents,
            config=GenerateContentConfig(
                temperature=0.4,
                response_modalities=[Modality.IMAGE],
                image_config=ImageConfig(
                    aspect_ratio=aspect_ratio,
                    image_size=image_size,
                )
            ),
        )
        print(f"Generative Fabrication success in {time.time() - t0:.2f}s")
        return _extract_image_bytes(response)
        
    except Exception as e:
        print(f"Generative Fabrication failed: {e}")
        raise e

def _extract_image_bytes(response) -> bytes:
    """Helper to safely retrieve image bytes from GenerateContentResponse."""
    if response.candidates:
        for cand in response.candidates:
            if cand.content and cand.content.parts:
                for part in cand.content.parts:
                    if part.inline_data and part.inline_data.data:
                        return part.inline_data.data
                    try:
                        image_obj = part.as_image()
                        if image_obj:
                            import io
                            buffer = io.BytesIO()
                            image_obj.save(buffer, format="JPEG")
                            return buffer.getvalue()
                    except Exception:
                        pass
    raise RuntimeError("No image inline_data found in Gemini response")
