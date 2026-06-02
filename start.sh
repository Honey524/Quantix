#!/bin/bash
set -e

# Colors for output
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}Starting Financial Analyser...${NC}"

# Check for .env file
if [ ! -f backend/.env ]; then
    echo "Warning: backend/.env not found. Using default environment variables."
fi

# Start Backend
echo -e "${GREEN}Starting backend server...${NC}"
cd backend
# Optional: source .venv/bin/activate if it exists
if [ -d ".venv" ]; then
    source .venv/bin/activate
fi
python app.py &
BACKEND_PID=$!
cd ..

# Start Frontend
echo -e "${GREEN}Starting frontend server...${NC}"
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

# Cleanup function to kill background processes on exit
cleanup() {
    echo -e "${GREEN}Shutting down...${NC}"
    kill $BACKEND_PID
    kill $FRONTEND_PID
    exit
}

# Trap SIGINT and SIGTERM
trap cleanup SIGINT SIGTERM

echo -e "${GREEN}Services are running. Press Ctrl+C to stop.${NC}"
wait
