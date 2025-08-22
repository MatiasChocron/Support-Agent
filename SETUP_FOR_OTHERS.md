# Customer Support Agent - Setup Guide for Others

This guide will help you set up the Customer Support Agent on your local machine.

## 📋 Prerequisites

### Required Software
- **Node.js** (version 18 or higher) - [Download here](https://nodejs.org/)
- **Git** (for cloning) - [Download here](https://git-scm.com/)

### Required API Keys
- **OpenAI API Key** - [Get here](https://platform.openai.com/api-keys)
- **Mastra API Key** - [Get here](https://mastra.ai)

## 🚀 Quick Setup (5 minutes)

### Step 1: Clone the Repository
```bash
git clone <repository-url>
cd customer-support-agent/SpportAgent
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Set Up Environment Variables
Create a `.env` file in the SpportAgent directory:

```env
# OpenAI Configuration (REQUIRED)
OPENAI_API_KEY=your_openai_api_key_here

# Mastra Configuration (REQUIRED)
MASTRA_API_KEY=your_mastra_api_key_here
MASTRA_PROJECT_ID=your_project_id_here

# Optional Settings
VECTOR_DATABASE_URL=file:./vector.db
MASTRA_TELEMETRY_DISABLED=true
```

### Step 4: Test the Installation
```bash
npm run step5
```

### Step 5: Start Chatting
```bash
npm run chat
```

## 🔧 Available Commands

| Command | Description |
|---------|-------------|
| `npm run chat` | Start interactive chat with the bot |
| `npm run step5` | Run all tests to verify everything works |
| `npm run step2` | Process new documents |
| `npm run step3` | Set up RAG knowledge base |
| `npm run step4` | Set up memory system |
| `npm run review-docs` | Review processed documents |

## 📁 What's Included

The package includes:
- ✅ **All source code** and dependencies
- ✅ **Pre-processed documents** (203 chunks with embeddings)
- ✅ **Memory databases** (conversation history)
- ✅ **Vector databases** (semantic search)
- ✅ **Configuration files** and scripts

## 🚨 Troubleshooting

### Common Issues:

**1. "OpenAI API Key not set"**
- Make sure your `.env` file has `OPENAI_API_KEY=your_key_here`
- Check that the file is in the `SpportAgent` directory

**2. "Mastra API Key not set"**
- Add `MASTRA_API_KEY=your_key_here` to your `.env` file
- Add `MASTRA_PROJECT_ID=your_project_id` to your `.env` file

**3. "Module not found" errors**
- Run `npm install` to install dependencies

**4. Database errors**
- The databases should be included in the package
- If missing, run: `npm run step2`, `npm run step3`, `npm run step4`

## 🎯 Quick Test

To verify everything works:
```bash
npm run step5
```

You should see:
```
✅ STEP 5 basic tests passed
```

Then start chatting:
```bash
npm run chat
```

## 📞 Support

If you encounter issues:
1. Check that all API keys are set in `.env`
2. Verify Node.js version: `node --version` (should be 18+)
3. Run tests: `npm run step5`
4. Check the troubleshooting section above

**That's it!** Your Customer Support Agent is ready to use.
