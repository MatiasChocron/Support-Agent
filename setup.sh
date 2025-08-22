#!/bin/bash

echo "========================================"
echo "Customer Support Agent - Setup Script"
echo "========================================"
echo

echo "Checking prerequisites..."
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "Please download and install Node.js from: https://nodejs.org/"
    echo
    exit 1
fi

echo "✅ Node.js found:"
node --version

echo
echo "Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies!"
    exit 1
fi

echo
echo "✅ Dependencies installed successfully!"

echo
echo "========================================"
echo "IMPORTANT: Environment Setup Required"
echo "========================================"
echo
echo "You need to create a .env file with your API keys."
echo
echo "Create a file named '.env' in this directory with:"
echo
echo "OPENAI_API_KEY=your_openai_api_key_here"
echo "MASTRA_API_KEY=your_mastra_api_key_here"
echo "MASTRA_PROJECT_ID=your_project_id_here"
echo "VECTOR_DATABASE_URL=file:./vector.db"
echo "MASTRA_TELEMETRY_DISABLED=true"
echo
echo "After creating the .env file, run:"
echo "npm run step5"
echo
echo "Then start the bot with:"
echo "npm run chat"
echo
