import { Mastra } from "@mastra/core/mastra";
import { supportAgent } from "./agents/support-agent";
import { initializeDatabases } from "./config/database";

// Export all components for external use
export { supportAgent } from "./agents/support-agent";
export { supportMemory, memoryUtils } from "./memory/support-memory";
export { ragKnowledgeBaseTool, getRAGDocumentInfoTool } from "./tools/rag-knowledge-base-tool";
export { agentUtils } from "./agents/support-agent";
export { initializeDatabases } from "./config/database";

// Main Mastra instance
export const mastra = new Mastra({
  agents: {
    supportAgent,
  },
});

// Initialize function for the entire system
export async function initializeSupportSystem() {
  try {
    console.log("🚀 Initializing IT Support Agent System...");
    
    // Initialize databases
    const dbInitialized = await initializeDatabases();
    if (!dbInitialized) {
      throw new Error("Database initialization failed");
    }
    
    console.log("✅ Support system initialized successfully!");
    return true;
    
  } catch (error) {
    console.error("❌ Failed to initialize support system:", error);
    return false;
  }
}

// Default export
export default mastra;
