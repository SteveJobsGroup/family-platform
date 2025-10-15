#!/bin/bash

# Family Care Platform - Start All Services

echo "========================================="
echo "  Family Care Platform"
echo "  Starting all services..."
echo "========================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if node_modules exist
check_dependencies() {
    local dir=$1
    local name=$2
    if [ ! -d "$dir/node_modules" ]; then
        echo -e "${YELLOW}Installing dependencies for $name...${NC}"
        cd "$dir"
        npm install
        cd - > /dev/null
    fi
}

echo "Checking dependencies..."
check_dependencies "apps/backend" "Backend"
check_dependencies "apps/elderly-web" "Elderly Interface"
check_dependencies "apps/family-web" "Family Dashboard"

echo ""
echo -e "${GREEN}✓ Dependencies ready${NC}"
echo ""

# Start backend
echo -e "${BLUE}Starting Backend API (Port 3001)...${NC}"
cd apps/backend
npm run dev > ../../logs/backend.log 2>&1 &
BACKEND_PID=$!
cd - > /dev/null

# Wait a bit for backend to start
sleep 3

# Start elderly web
echo -e "${BLUE}Starting Elderly Interface (Port 3002)...${NC}"
cd apps/elderly-web
npm run dev > ../../logs/elderly.log 2>&1 &
ELDERLY_PID=$!
cd - > /dev/null

# Start family web
echo -e "${BLUE}Starting Family Dashboard (Port 3003)...${NC}"
cd apps/family-web
npm run dev > ../../logs/family.log 2>&1 &
FAMILY_PID=$!
cd - > /dev/null

echo ""
echo "========================================="
echo -e "${GREEN}✓ All services started!${NC}"
echo "========================================="
echo ""
echo "Access the applications:"
echo ""
echo -e "${BLUE}Backend API:${NC}           http://localhost:3001"
echo -e "${BLUE}Elderly Interface:${NC}     http://localhost:3002"
echo -e "${BLUE}Family Dashboard:${NC}      http://localhost:3003"
echo ""
echo "========================================="
echo "Process IDs:"
echo "  Backend: $BACKEND_PID"
echo "  Elderly: $ELDERLY_PID"
echo "  Family:  $FAMILY_PID"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}"
echo "========================================="
echo ""

# Save PIDs for cleanup
echo "$BACKEND_PID" > .pids
echo "$ELDERLY_PID" >> .pids
echo "$FAMILY_PID" >> .pids

# Wait for Ctrl+C
trap cleanup INT

cleanup() {
    echo ""
    echo "Stopping all services..."
    kill $BACKEND_PID $ELDERLY_PID $FAMILY_PID 2>/dev/null
    rm -f .pids
    echo "All services stopped."
    exit 0
}

# Keep script running
wait
