import { Memory } from "@mastra/memory";
import { openai } from "@ai-sdk/openai";
import { storage, vector } from "../config/database";

// Support agent memory configuration
export const supportMemory = new Memory({
  storage,
  vector: vector ?? undefined,
  embedder: openai.embedding("text-embedding-3-small"),
  options: {
    // Keep last 20 messages in context
    lastMessages: 20,
    
    // Enable semantic recall when vector DB is available
    ...(vector
      ? {
          semanticRecall: {
            topK: 5,
            messageRange: {
              before: 2,
              after: 1,
            },
          },
        }
      : {}),
    
    // Working memory for persistent user information
    workingMemory: {
      enabled: true,
      template: `
# User Information
- **User ID**: 
- **Department**: 
- **Support Tier**: 
- **Common Issues**: 
- **Preferences**: 
- **Last Contact**: 

# Support Context
- **Active Tickets**: 
- **Recent Solutions**: 
- **Escalation History**: 
- **Knowledge Gaps**: 
      `,
    },
    
    // Thread configuration
    threads: {
      generateTitle: {
        model: openai("gpt-4o-mini"),
        instructions: "Generate a concise, descriptive title for this support conversation based on the user's first message.",
      },
    },
  },
});

// Memory utilities for support operations
export const memoryUtils = {
  // Create a new support thread
  async createSupportThread(userId: string, initialMessage: string) {
    return await supportMemory.createThread({
      resourceId: userId,
      title: `Support for ${userId}`,
      metadata: {
        type: "support",
        createdAt: new Date().toISOString(),
        initialMessage,
      },
    });
  },
  
  // Get user's support history
  async getUserHistory(userId: string) {
    return await supportMemory.getThreadsByResourceId({
      resourceId: userId,
      orderBy: "updatedAt",
      sortDirection: "DESC",
    });
  },
  
  // Search for similar support cases
  async searchSimilarCases(query: string, userId: string) {
    const threads = await supportMemory.getThreadsByResourceId({
      resourceId: userId,
    });
    
    // Title/metadata heuristic; vector recall handled by Memory when configured
    return threads.filter(thread => 
      thread.title?.toLowerCase().includes(query.toLowerCase()) ||
      thread.metadata?.type === "support"
    );
  },
};
