# Interactive Refabrication Studio

A Generative AI-powered application showcasing **Dynamic Product Refabrication and Reskinning** (texture and material replacement) for physical products using Gemini.

> [!NOTE]
> **Public Customer Repository**: A public repository is available at [https://github.com/ssmostagh/refabrication_studio](https://github.com/ssmostagh/refabrication_studio) for sharing with customers faster without requiring `cloud-gtm` organization permissions.

> [!WARNING]
> **Disclaimer**: This application is a demonstrative prototype and developer code sample only. It is **NOT** intended for production deployment as-is. Before deploying this application to production, you must conduct a thorough architectural, security, and performance review.
> 
> **Required Enhancements for Production**:
> *   **Permanent Custom Swatch Storage**: Currently, dynamically uploaded custom swatches and their metadata are stored in the local server's ephemeral files (`backend/uploads/swatches/` and `backend/config/custom_swatches.json`). In a production environment (such as Google Cloud Run), you should implement a permanent storage solution like **Google Cloud Storage (GCS)** for files, and **Google Cloud Firestore** or **Cloud SQL** for catalog metadata.
> *   **Security & Authentication**: This app lacks authentication, user session management, rate limiting, and inputs verification.
> *   **Deployment Configuration**: Ensure APIs are secured, CORS headers are strictly configured for your domain, and secrets are managed via Secret Manager.

The studio allows designers, retailers, and catalog managers to instantly visualize how different products—ranging from handbags and footwear to furniture and apparel—look when fabricated with premium materials (Leathers, Fabrics, Woods, Metals) or custom-uploaded swatches.

---

## Key Features

*   **Product Selection**: Select from a built-in gallery of products (handbags, cowboy boots, sofa, swivel chair, rectangular coffee table, beanbag) or upload a custom image.
*   **Dynamic Material Catalog**:
    *   Browse built-in premium swatches (e.g., Pecan/Black Smooth Leather, Chalk/Olive Pebble Leather, Clay/Maroon/Denim Suede, Walnut Hardwood, Brushed Brass, Cotton Twill, Sapphire Velvet).
    *   **Custom Swatch Parameterization**: Upload a photo of a physical material swatch. The system uses **Gemini 3.1 Flash Lite** to analyze the weave, specularity, density, and tactile properties, automatically creating a structured material card (with title, category, composition, color hex, and detailed properties).
*   **Generative Re-fabrication**: Put the target product through a generative texture swap using **Gemini 3.1 Flash Image**.
*   **Comparison Slider Workbench**: View the results in an interactive workbench featuring a high-fidelity before/after split slider.
*   **Format & Resolution Customization**: Select different target aspect ratios (`1:1`, `16:9`, `9:16`, `3:4`, `4:3`, `2:3`, `3:2`, `21:9`) and image sizes (`1K`, `2K`, `4K`) for generation.
*   **Adjustment Prompt Tweaker**: Fine-tune the rendering with natural language instructions (e.g., *"Make the brass base more reflective"* or *"Darken the walnut grain"*).

---

## Technical Stack & Architecture

### Backend (Python FastAPI)
*   **Orchestration & API**: FastAPI serving catalog metadata, swatch upload/parameterization, and product generation.
*   **AI Services**:
    *   **Gemini 3.1 Flash Lite Preview (`gemini-3.1-flash-lite-preview`)**: Analyzes custom material swatches to parameterize visual/tactile qualities, and extracts product geometry/branding structures to create preservation prompt rules.
    *   **Gemini 3.1 Flash Image Preview (`gemini-3.1-flash-image-preview`)**: Generates the high-fidelity, texture-replaced product shots based on dynamic prompts.
*   **Storage**: A flexible `StorageService` designed for Cloud Run readiness (uses local file systems for dev, easily switchable to GCS / Firestore for prod).

### Frontend (Next.js 14)
*   **UI/UX**: React client with styling using Vanilla CSS and Tailwind CSS, featuring modern dark mode aesthetics, interactive sliders, drag-and-drop file inputs, and smooth loaders.

---

## Getting Started

### Prerequisites

*   Python 3.10+
*   Node.js 18+
*   Google Cloud Project with Vertex AI API enabled.

### Environment Setup

Create a `.env` file in the `backend/` directory:

```env
GOOGLE_CLOUD_PROJECT="your-google-cloud-project-id"
GOOGLE_PREVIEW_REGION="global" # Mandatory for Gemini 3.1 Preview models
```

### Launching the Application

For convenience, you can start both the backend and frontend development servers concurrently using the provided launcher script:

```bash
bash start.sh
```

This script will:
1.  Setup a virtual environment in `backend/venv` and install dependencies.
2.  Install frontend dependencies if `node_modules` is not present.
3.  Launch the backend service on `http://localhost:8000`.
4.  Launch the Next.js client on `http://localhost:3000` (or `3001` if `3000` is occupied).

### Container & Cloud Run Setup (via Colima)

Both the backend and frontend services have dedicated Cloud Run-ready `Dockerfile` definitions and a unified `docker-compose.yml`.

#### 1. Local Container Emulation (Colima)

To build and test the Cloud Run containers locally using **Colima**:

```bash
# Start Colima runtime
colima start --cpu 4 --memory 8

# Build and run containers using Docker Compose
docker compose up --build
```

- **Backend API**: `http://localhost:8000` (Container listens internally on `PORT=8080`)
- **Frontend UI**: `http://localhost:3000` (Container listens internally on `PORT=8080`)

Or run the convenience script:
```bash
bash colima-run.sh
```

#### 2. Deploying Containers to Google Cloud Run

To build container images with Colima and deploy directly to Cloud Run:

```bash
export GOOGLE_CLOUD_PROJECT="your-google-cloud-project-id"
bash deploy-cloudrun.sh
```

This script will:
1. Ensure Colima is running locally.
2. Authenticate Docker with Artifact Registry (`us-central1-docker.pkg.dev`).
3. Build and push the backend container (`backend/Dockerfile`), then deploy it to Cloud Run.
4. Build the frontend container (`frontend/Dockerfile`) with the deployed backend Cloud Run URL, push, and deploy to Cloud Run.
5. Update backend CORS configuration to allow secure cross-origin requests from the frontend Cloud Run URL.

---

## Project Structure

*   `backend/`
    *   `main.py`: Main API entry point.
    *   `routers/refabrication.py`: Endpoint declarations for swatches and generations.
    *   `services/refabrication_service.py`: Core Gemini prompt blueprints, structural protection rules, and generation orchestration.
    *   `services/storage_service.py`: In-memory and local file persistence utility.
    *   `config/`: Built-in swatches catalog index and static configurations.
    *   `uploads/`: Local directory serving sample products and swatch preview assets.
*   `frontend/`
    *   `app/page.tsx`: Single-page workbench interface.
    *   `components/`: UI components including the Header, Footer, and Theme provider/toggles.
*   `docker-compose.yml`: Local multi-container Docker specification for Colima.
*   `colima-run.sh`: Local Colima execution helper.
*   `deploy-cloudrun.sh`: Automated Cloud Run build & deployment pipeline script.

