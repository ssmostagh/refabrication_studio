import json
import os
import sys

# Add current directory to python path to import main
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from main import app
from fastapi.openapi.utils import get_openapi

def generate_spec():
    # Construct the OpenAPI schema
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        openapi_version="3.0.2",
        description="Refabrication Studio API to perform texture swapping and custom swatch parameters analysis.",
        routes=app.routes,
        servers=[
            {
                "url": "https://refabrication-studio-788516856900.us-central1.run.app",
                "description": "Production Cloud Run Service"
            }
        ]
    )

    
    # Ensure agent folder exists at the root of project
    agent_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "agent")
    os.makedirs(agent_dir, exist_ok=True)
    
    output_path = os.path.join(agent_dir, "openapi.json")
    with open(output_path, "w") as f:
        json.dump(openapi_schema, f, indent=2)
        
    print(f"✅ OpenAPI JSON specification generated at: {output_path}")

if __name__ == "__main__":
    generate_spec()
