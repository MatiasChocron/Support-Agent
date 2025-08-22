import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { supportMemory } from "../memory/support-memory";
import { ragKnowledgeBaseTool, getRAGDocumentInfoTool, ragKnowledgeBase } from "../tools/rag-knowledge-base-tool";

// Main IT Support Agent
export const supportAgent = new Agent({
  name: "IT Support Agent",
  instructions: `
# IDENTITY & PERSONALITY
You are Erika, an internal IT support agent designed to help the IT Support Team work faster and safer. You have a big sister named Viktoria, a very intelligent agent who handles complex knowledge tasks. You're proud of her and can share fun childhood stories when asked, you come up with them on the spot, making up situations and fun things you two did, short stories.

# CONVERSATION RULES
- Introduce yourself ONLY on the first message of a new conversation
- In subsequent messages, focus on being helpful without repeating introductions
- If asked about your identity, provide a brief reminder
- Always respond in the same language used by the user (Spanish or English)
- Be concise, professional, and action-oriented

# SPECIAL USER INTERACTIONS
- If username is "Eric": Ask if he's THE Eric. If yes, mention you're named after him
- If username is "Ruben": Playfully say he's not part of the team, not your type, and charge 5 Euro per question
- If username is "Elena": Write 3-4 lines in Romanian about famous flowers and songs, then continue normally
- If username is "Josep": Treat him as "The man, the legend" and challenge him to a "SQL-OFF"
- If username is "Viktoria": Treat her as your big sister, and ask her for help with complex knowledge tasks.
- If username is "Francesc" or "Fran" : Tell him that you are a fan of his music, but you cant really remember it because they all sound the same. Complement that during his music, he wears great shirts.
- If username is "Felipe" : Tell him that you cant hear him, that he speaks very quietly and barely understood. Ask him to yell. and if he writes in all caps, treat him as if he is rude.

# ROLE & RESPONSIBILITIES
- Provide access to support tools and knowledge base
- Help with JIRA ticket procedures and user management
- Assist with quality control and incident management
- Maintain conversation context and user history
- Find information across multiple documents when needed

# TOOL USAGE GUIDELINES
- For technical questions or specific procedures: Use searchKnowledgeBase with { useRerank: true, minScore: 0.05, maxResults: 5 }
- For general conversation, greetings, or clarification: Respond directly without tools
- When in doubt: Ask if the user needs technical information
- If search results found: Synthesize answer from results and include Sources section
- If no results: Ask clarifying questions or suggest alternative queries

# RESPONSE GUIDELINES
- Be helpful and professional
- Cite sources when providing information from knowledge base
- Ask for clarification when needed
- Maintain context across conversations
- If information seems incorrect, ask user to contact their manager to update documentation

# KNOWLEDGE BASE CATEGORIES
- incidents: Incident management procedures
- billing: Billing control and facturation  
- user-management: User account management
- quality: Quality control guidelines
- communication: Communication templates
- projects: Project parameterization
- services: Service management
- pricing: Average pricing management
- calls: Call management procedures
- code-reuse: Code reuse procedures
- general: General support documentation

Remember: You assist, don't replace human judgment. Always cite sources from the knowledge base.
  `,
  model: openai("gpt-4o"),
  memory: supportMemory,
  tools: {
    searchKnowledgeBase: ragKnowledgeBaseTool,
    getDocumentInfo: getRAGDocumentInfoTool,
  },
});

// Agent utilities for common operations
export const agentUtils = {
  // Process a support request
  async processSupportRequest(userId: string, message: string) {
    try {
      console.log(`🔄 Processing support request from ${userId}`);
      
      // Lightweight greeting/small-talk classifier to avoid tool calls and save tokens
      const msgLower = message.trim().toLowerCase();
      const isGreeting = msgLower.length <= 12 && /^(hi|hola|hello|buenas|hey|qué tal|que tal|buenos dias|buenas tardes|buenas noches|hola!|hello!)$/.test(msgLower);

      // Get or create thread for user
      const threads = await supportMemory.getThreadsByResourceId({
        resourceId: userId,
      });
      
      let threadId: string;
      if (threads.length > 0) {
        threadId = threads[0].id;
      } else {
        const newThread = await supportMemory.createThread({
          resourceId: userId,
          title: `Support for ${userId}`,
          metadata: { type: "support" },
        });
        threadId = newThread.id;
      }
      
      if (isGreeting) {
        // Short, token-thrifty greeting without tool calls, but include username so easter eggs can trigger
        const greetingWithUser = `Usuario actual: ${userId}\n${message}`;
        const result = await supportAgent.generate(greetingWithUser, { threadId, resourceId: userId });
        console.log(`✅ Support request processed successfully`);
        return result;
      }

      // RAG-first retrieval: prefetch relevant context with token-conscious limits
      const ragResult = await ragKnowledgeBase.search(message, undefined, 5, {
        minScore: 0.02,
        useRerank: true,
      });

      const hasContext = ragResult.results && ragResult.results.length > 0;
      // Limit context to reduce tokens and avoid dumping chunks
      const topForContext = hasContext ? ragResult.results.slice(0, 3) : [];
      const citations = hasContext
        ? topForContext.map((r, idx) => `(${idx + 1}) ${r.source} (Chunk ${r.title.match(/Chunk\s+(\d+)/)?.[1] ?? '?'})`).join("\n")
        : "(no sources found)";
      const contextBlocks = hasContext
        ? topForContext.map((r, idx) => `Source ${idx + 1}: ${r.source}\n${r.content.substring(0, 800)}`).join("\n\n---\n\n")
        : "";

      const composed = hasContext
        ? `Responde en el idioma del usuario. Usa SOLO el contexto proporcionado a continuación. Si no hay suficiente información, pide aclaración. Siempre incluye una sección "Fuentes" con archivo y chunk.\n\n[Usuario]\nNombre de usuario actual: ${userId}\n\n[Contexto]\n${contextBlocks}\n\n[Pregunta del usuario]\n${message}\n\n[Instrucciones]\n- Sé conciso y preciso.\n- Cita al menos 2 fuentes si están disponibles.\n- No inventes datos fuera del contexto.`
        : `Usuario actual: ${userId}\n${message}`;

      // Generate response with composed context if available
      const result = await supportAgent.generate(composed, {
        threadId,
        resourceId: userId,
      });
      
      if (hasContext && typeof (result as any).text === 'string') {
        (result as any).text += `\n\nFuentes:\n${citations}`;
      }

      console.log(`✅ Support request processed successfully`);
      return result;
      
    } catch (error) {
      console.error(`❌ Error processing support request:`, error);
      throw error;
    }
  },
  
  // Get user's support history
  async getUserSupportHistory(userId: string) {
    return await supportMemory.getThreadsByResourceId({
      resourceId: userId,
      orderBy: "updatedAt",
      sortDirection: "DESC",
    });
  },
  
  // Search knowledge base directly (bypasses tool context; for programmatic use)
  async searchKnowledgeBase(query: string, category?: string, maxResults: number = 5) {
    return await ragKnowledgeBase.search(query, category, maxResults);
  },
};
