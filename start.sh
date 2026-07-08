#!/bin/bash

# Ensure we are in the script directory
cd "$(dirname "$0")"

echo "========================================================"
echo "    ✨ Starting Interactive Refabrication Studio ✨     "
echo "========================================================"

# 1. Setup Backend Virtual Environment if not present
cd backend
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment for backend..."
    python3 -m venv venv
fi
echo "📦 Syncing backend dependencies from requirements.txt..."
./venv/bin/pip install -r requirements.txt --index-url https://pypi.org/simple


echo "🚀 Starting Backend (Python FastAPI) on port 8000..."
./venv/bin/python3 -m uvicorn main:app --reload --port 8000 --host 0.0.0.0 &
BACKEND_PID=$!

# 2. Setup Frontend dependencies if not present
cd ../frontend
rm -rf .next
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies from public registry..."
    rm -f package-lock.json
    npm install --registry=https://registry.npmjs.org
fi

echo "🚀 Starting Frontend (Next.js) on port 3000..."
npm run dev &
FRONTEND_PID=$!

echo "✅ Both servers are running in the background!"
echo "   - Backend API: http://localhost:8000"
echo "   - Frontend Web UI: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers."

# Trap Ctrl+C to kill both background processes
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT

wait
