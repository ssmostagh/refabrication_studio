import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse, RedirectResponse
from routers import refabrication

app = FastAPI(title="Refabrication Studio API")

# Configure CORS for local development and Cloud Run deployments
cors_origins_env = os.getenv("CORS_ORIGINS", "")
allowed_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins else [],
    allow_origin_regex=r".*" if not allowed_origins else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register refabrication router
app.include_router(refabrication.router, prefix="/api/refabrication", tags=["Refabrication"])

base_dir = os.path.dirname(os.path.abspath(__file__))
uploads_dir = os.path.join(base_dir, "uploads")
static_dir = os.path.join(base_dir, "static")
os.makedirs(uploads_dir, exist_ok=True)
os.makedirs(static_dir, exist_ok=True)

@app.get("/uploads/{file_path:path}")
async def serve_upload_file(file_path: str):
    # Check primary uploads directory
    local_file = os.path.join(uploads_dir, file_path)
    if os.path.exists(local_file) and os.path.isfile(local_file):
        return FileResponse(local_file)
    
    # Check static uploads directory
    static_file = os.path.join(static_dir, "uploads", file_path)
    if os.path.exists(static_file) and os.path.isfile(static_file):
        return FileResponse(static_file)
        
    # Check base directory uploads
    base_file = os.path.join(base_dir, "uploads", file_path)
    if os.path.exists(base_file) and os.path.isfile(base_file):
        return FileResponse(base_file)

    raise HTTPException(status_code=404, detail=f"Upload asset file not found: {file_path}")

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Refabrication Studio API is running"}

# Explicitly mount Next.js `/_next` static asset bundle directory (CSS, JS chunks, fonts)
next_dir = os.path.join(static_dir, "_next")
if os.path.exists(next_dir):
    app.mount("/_next", StaticFiles(directory=next_dir), name="next_assets")

@app.get("/")
async def root_index():
    index_path = os.path.join(static_dir, "index.html")
    if os.path.exists(index_path) and os.path.isfile(index_path):
        return FileResponse(index_path)
    # In local development mode without pre-built static export, redirect root access to Next.js dev server on port 3000
    return RedirectResponse(url="http://localhost:3000")

# Mount root static directory for all remaining static files
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static_root")
