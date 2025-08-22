# Customer Support Agent

A powerful AI-powered customer support agent with document processing, RAG (Retrieval-Augmented Generation), and memory capabilities.

## 🚀 Quick Start

### Prerequisites
- **Node.js** (version 18 or higher)
- **OpenAI API Key**
- **Mastra API Key**

### Installation

1. **Clone or download** this repository
2. **Run setup script**:
   - Windows: `.\setup.bat`
   - Linux/Mac: `./setup.sh`
3. **Create `.env` file** with your API keys (see below)
4. **Test installation**: `npm run step5`
5. **Start chatting**: `npm run chat`

### Environment Variables

Create a `.env` file in the project root:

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

## 📋 Available Commands

| Command | Description |
|---------|-------------|
| `npm run chat` | Start interactive chat with the bot |
| `npm run step5` | Run all tests to verify everything works |
| `npm run step2` | Process new documents |
| `npm run step3` | Set up RAG knowledge base |
| `npm run step4` | Set up memory system |
| `npm run review-docs` | Review processed documents |

## 🧠 Features

### ✅ **Document Processing**
- PDF, Word, and text document parsing
- Automatic text extraction and chunking
- Image extraction from documents
- Metadata processing and categorization

### ✅ **RAG (Retrieval-Augmented Generation)**
- Semantic search across documents
- 203 pre-processed document chunks
- Section-aware embeddings
- Exact match fallback for codes/tokens

### ✅ **Memory System**
- Conversation history persistence
- Working memory for user context
- Semantic recall capabilities
- Thread management

### ✅ **AI Agent**
- OpenAI GPT-4 integration
- Context-aware responses
- Support ticket categorization
- Multi-language support

## 📁 Project Structure

```
SpportAgent/
├── src/
│   ├── agents/          # Agent implementations
│   ├── config/          # Configuration files
│   ├── memory/          # Memory system
│   ├── processors/      # Document processors
│   ├── tools/           # RAG tools
│   └── mastra.ts        # Main integration
├── data/
│   └── documents/       # Processed documents & embeddings
├── chat.ts              # Main chat interface
├── step*.ts             # Setup and test scripts
└── setup.bat/sh         # Setup scripts
```

## 🔧 Configuration

### Database Files
- `support-agent.db` - Memory database (LibSQL)
- `vector.db` - Vector embeddings database (LibSQL)

### Document Data
- `embeddings.json` - Document chunk embeddings
- `embeddings.section.json` - Section-aware embeddings
- `metadata.json` - Document metadata
- `parsed/` - Extracted text from documents

## 🚨 Troubleshooting

### Common Issues

**1. "OpenAI API Key not set"**
- Ensure `.env` file exists with `OPENAI_API_KEY=your_key`

**2. "Mastra API Key not set"**
- Add `MASTRA_API_KEY=your_key` to `.env` file

**3. "Module not found" errors**
- Run `npm install` to install dependencies

**4. Database errors**
- Database files should be included in the package
- If missing, run setup steps: `npm run step2`, `step3`, `step4`

### Verification

To verify everything works:
```bash
npm run step5
```

Expected output:
```
✅ STEP 5 basic tests passed
```

## 📊 Performance

- **Document Chunks**: 203 pre-processed chunks
- **Memory**: Persistent conversation history
- **Search**: Semantic + exact match capabilities
- **Response Time**: < 5 seconds for most queries

## 🔒 Security

- API keys stored in local `.env` file
- No data sent to external services except OpenAI/Mastra
- All processing done locally
- Database files contain only processed text (no sensitive data)

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify all API keys are set correctly
3. Run `npm run step5` to test functionality
4. Check the `SETUP_FOR_OTHERS.md` file for detailed instructions

## 📄 License

MIT License - see LICENSE file for details.

---

**Ready to use!** Just add your API keys and start chatting with your AI support agent.
