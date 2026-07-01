# Gemini Enterprise Agent & A2UI Integration Guide

This directory contains the Agent Development Kit (ADK) configurations required to register the **Refabrication Studio** as a Custom Agent in Gemini Enterprise.

---

## 🏗️ Architecture Overview

The Refabrication Studio is configured to run in two modes simultaneously:
1. **Standalone App Version**: The fully featured web application that users access directly.
2. **Gemini Enterprise Custom Agent**: An extension running inside Gemini Enterprise that interacts via tools and presents a rich visual panel to the user using the **Agent-to-UI (A2UI)** framework.

```
┌────────────────────────────────────────────────────────────────────────┐
│                      Gemini Enterprise Chat Console                    │
│                                                                        │
│   User: "Re-fabricate this handbag using Premium Suede"                │
│   Agent: Calls tool `agent_generate_refabrication`                     │
│                                                                        │
│   ┌─────────────────────────────┐   ┌──────────────────────────────┐   │
│   │   Gemini Chat Pane          │   │ A2UI Side Panel (IFrame)     │   │
│   │                             │   │                              │   │
│   │ Here is your generated bag! │   │   ┌───────────────┬────────┐ │   │
│   │ [Image Preview]             │   │   │ Original      │ Target │ │   │
│   │                             │   │   │               │        │ │   │
│   │ You can interact with the   │   │   │        ◄──[○]──►       │ │   │
│   │ before/after slider on the  │   │   │               │        │ │   │
│   │ right sidebar.              │   │   └───────────────┴────────┘ │   │
│   └─────────────────────────────┘   └──────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Configuration Files

- [agent.yaml](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/agent/agent.yaml): The custom agent definition file detailing system instructions and tool bindings.
- [openapi.json](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/agent/openapi.json): The API spec describing available endpoints that the agent can execute.

---

## 🚀 How to Set Up & Host

To make the Agent tools and A2UI pages accessible to Gemini Enterprise, both the backend and frontend servers must be deployed to an internet-accessible domain (e.g. Cloud Run, GCS, or using a tunneling service like `ngrok` for local validation).

### 1. Start the Local Servers
If you are running locally, start both the FastAPI backend and Next.js frontend using:
```bash
./start.sh
```

### 2. Expose Servers Publicly (Tunneling for Development)
Gemini Enterprise requires HTTPS endpoints. For local development, you can use `ngrok` or similar tools:
```bash
# Expose backend (port 8000)
ngrok http 8000

# Expose frontend (port 3000)
ngrok http 3000
```
Update your environment variables in `.env` (backend) and `.env.local` (frontend) with the public URLs:
- Backend `.env`: `FRONTEND_BASE_URL=https://<your-frontend-tunnel-subdomain>.ngrok-free.app`
- Frontend `.env.local`: `NEXT_PUBLIC_API_URL=https://<your-backend-tunnel-subdomain>.ngrok-free.app`

---

## 🛠️ Registering in Gemini Enterprise

1. **Upload OpenAPI Specification**:
   - Go to your Gemini Enterprise Console -> **Custom Agents** / **Extensions**.
   - Choose **Add Extension** and upload the static [openapi.json](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/agent/openapi.json) file.
   - Configure the server URL to point to your hosted backend (or ngrok backend tunnel URL).

2. **Configure Authentication**:
   - Set up API Key or OAuth authentication depending on your security rules. For development/demo, you can choose "No Auth" if your server is open.

3. **Bind Custom Agent Instructions**:
   - Create a Custom Agent in Gemini Enterprise.
   - Paste the instructions from [agent.yaml](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/agent/agent.yaml) into the **System Instructions** text box.
   - Enable the uploaded OpenAPI extension tools.

---

## ☁️ Deploying to Google Cloud (Cloud Run)

In production, you do NOT run `start.sh` (which is only for local dev). Instead, you deploy the **frontend** and **backend** as two separate Google Cloud Run services.

### 1. Set Up Google Cloud Storage (GCS)
Because Cloud Run container instances are stateless and ephemeral, any product photos or custom swatches uploaded locally would be lost.
- Create a GCS bucket (e.g., `refabrication-studio-assets`).
- Ensure the bucket is publicly readable (so that the Next.js app and the Gemini Enterprise agent can load the images).
- Set the environment variable `GCS_BUCKET_NAME` to your bucket name in the backend Cloud Run service. The storage service will automatically transition to using GCS for upload operations.

### 2. Deploy Backend (FastAPI)
Deploy the backend using the pre-configured [Dockerfile](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/backend/Dockerfile):
```bash
cd backend
gcloud run deploy refabrication-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="GCS_BUCKET_NAME=your-gcs-bucket-name,FRONTEND_BASE_URL=https://your-frontend-domain.run.app"
```

### 3. Deploy Frontend (Next.js)
Deploy the frontend using the [Dockerfile](file:///Users/mostaghim/Documents/Demos/accelerators_genmed/refabrication/frontend/Dockerfile):
```bash
cd frontend
gcloud run deploy refabrication-frontend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-build-env-vars="NEXT_PUBLIC_API_URL=https://your-backend-domain.run.app"
```
*(Make sure to pass `NEXT_PUBLIC_API_URL` during build-time so Next.js can embed the backend URL into the production bundle).*

---

## 🎨 How A2UI Works

When the user asks the Gemini Enterprise Custom Agent to re-fabricate an image:
1. The agent calls the `/api/refabrication/agent/generate` endpoint, sending the image and selected swatch.
2. The backend generates the image, saves it, and returns a JSON response containing the `a2ui` structure:
   ```json
   {
     "status": "success",
     "product_image_url": "https://<backend-domain>/uploads/products/xyz.jpg",
     "generated_image_url": "https://<backend-domain>/uploads/generated/abc.jpg",
     "a2ui": {
       "url": "https://<frontend-domain>/a2ui?swatch_id=mahogany_leather&product_url=...&generated_url=...",
       "title": "Refabrication View: Tumbled Mahogany Leather",
       "width": "100%",
       "height": "650px"
     }
   }
   ```
3. Gemini Enterprise renders the A2UI iframe embedded in the user's workspace sidebar or inline.
4. The user can interact with the before/after slider, select other swatches, add adjustment prompts, and regenerate inside the A2UI frame.
