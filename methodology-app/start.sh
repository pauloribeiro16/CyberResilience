#!/bin/bash
# Start the backend server in the background
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # This loads nvm

echo "Starting Backend Server..."
cd server
npm install # Ensure dependencies are installed
node index.js &
SERVER_PID=$!

# Start the frontend dev server
echo "Starting Frontend Client..."
cd ../client
npm install # Ensure dependencies are installed
npm run dev &
CLIENT_PID=$!

echo "App is running!"
echo "Backend: http://localhost:3001"
echo "Frontend: http://localhost:5173" 
echo "Press CTRL+C to stop both servers."

# Wait for user to stop script
trap "kill $SERVER_PID $CLIENT_PID; exit" SIGINT
wait
