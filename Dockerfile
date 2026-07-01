# Unified Multi-Stage Dockerfile for Single Cloud Run Service
# Stage 1: Build Next.js Frontend
FROM --platform=linux/amd64 node:18-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
ENV NEXT_PUBLIC_API_URL=""
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Stage 2: FastAPI Backend serving Frontend Static Assets & API endpoints
FROM --platform=linux/amd64 python:3.11-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./

# Copy compiled Next.js static output from Stage 1 into backend static directory
COPY --from=frontend-builder /app/frontend/out ./static

ENV PORT=8080
ENV PYTHONUNBUFFERED=1

CMD exec uvicorn main:app --host 0.0.0.0 --port ${PORT}
