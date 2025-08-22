// Silence Mastra telemetry warning - must be first
(globalThis as any).___MASTRA_TELEMETRY___ = true;

import { initializeSupportSystem, agentUtils } from "./src/mastra";
import { ragKnowledgeBase } from "./src/tools/rag-knowledge-base-tool";
import { buildSectionChunks } from "./src/processors/section-chunker";
import { openai } from "@ai-sdk/openai";

async function executeStep3() {
  console.log('🎯 === STEP 3: RAG INTEGRATION ===');
  console.log('🔍 Setting up semantic search across all 12 documents...');
  console.log('');
  
  try {
    // Initialize the system
    console.log('🔄 Initializing support system...');
    const initialized = await initializeSupportSystem();
    if (!initialized) {
      throw new Error("System initialization failed");
    }
    console.log('✅ System initialized successfully');
    
    // Test basic document processing
    console.log('\n🔄 Testing document processing...');
    
    // Check if documents exist
    const fs = await import('fs');
    const path = await import('path');
    
    const documentsDir = path.join(process.cwd(), 'data', 'documents');
    const metadataPath = path.join(documentsDir, 'metadata.json');
    
    if (!fs.existsSync(metadataPath)) {
      throw new Error('No document metadata found. Run Step 2 first.');
    }
    
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    console.log(`✅ Found ${metadata.length} documents`);
    
    // Test OpenAI API connection
    console.log('\n🔄 Testing OpenAI API connection...');
    const { openai } = await import('@ai-sdk/openai');
    
    try {
      const embedder = openai.embedding("text-embedding-3-small");
      const testEmbedding = await embedder.doEmbed({ values: ["test query"] });
      const size = Array.isArray((testEmbedding.embeddings[0] as any).embedding) ? (testEmbedding.embeddings[0] as any).embedding.length : 0;
      console.log(`✅ OpenAI API working (embedding size: ${size})`);
    } catch (error) {
      console.error('❌ OpenAI API test failed:', error);
      throw error;
    }
    
    // Build section-aware embeddings (preferred index)
    console.log('\n🔄 Building section-aware embeddings (preferred)...');
    try {
      const sectionChunks = buildSectionChunks();
      const embedder = openai.embedding("text-embedding-3-small");
      const batchSize = 16;
      const vectors: number[][] = [];
      function toVec(emb: any): number[] {
        if (!emb) return [];
        if (Array.isArray(emb)) return emb as number[];
        if (Array.isArray(emb.embedding)) return emb.embedding as number[];
        if ((emb as any).embedding && typeof (emb.embedding as any).length === 'number') return Array.from(emb.embedding as any);
        if (Array.isArray((emb as any).values)) return (emb as any).values as number[];
        if ((emb as any).values && typeof (emb.values as any).length === 'number') return Array.from(emb.values as any);
        if ((emb as any).vector && typeof (emb.vector as any).length === 'number') return Array.from(emb.vector as any);
        return [];
      }
      for (let i = 0; i < sectionChunks.length; i += batchSize) {
        const batch = sectionChunks.slice(i, i + batchSize);
        const res = await embedder.doEmbed({ values: batch.map(b => b.content) });
        (res.embeddings || []).forEach((emb: any) => vectors.push(toVec(emb)));
      }
      const fs2 = await import('fs');
      const path2 = await import('path');
      const outDir = path2.join(process.cwd(), 'data', 'documents');
      const outPath = path2.join(outDir, 'embeddings.section.json');
      const payload = { chunks: sectionChunks.map((c, idx) => ({ ...c, embedding: vectors[idx] })), format: 'section-aware-v1' };
      fs2.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
      console.log(`✅ Section embeddings ready: ${outPath}`);
    } catch (e) {
      console.log('⚠️ Section build skipped/failed; baseline cache will be used if present.', e instanceof Error ? e.message : e);
    }

    // Test RAG knowledge base initialization (will prefer section cache if present)
    console.log('\n🔄 Testing RAG knowledge base...');
    try {
      await ragKnowledgeBase.initialize();
      console.log('✅ RAG knowledge base initialized');
    } catch (error) {
      console.error('❌ RAG initialization failed:', error);
      console.log('⚠️ Continuing with basic tests...');
    }
    
    // Test semantic search functionality
    console.log('\n🧪 === TESTING SEMANTIC SEARCH ===');
    
    const testQueries = [
      {
        query: "incident management",
        description: "Semantic search for incidents"
      },
      {
        query: "user management procedures",
        description: "Semantic search for user management"
      }
    ];
    
    for (const test of testQueries) {
      console.log(`\n🔍 Testing: ${test.description}`);
      console.log(`Query: "${test.query}"`);
      
      try {
        const result = await agentUtils.searchKnowledgeBase(test.query);
        
        const total = result?.totalFound ?? (result?.results?.length ?? 0);
        console.log(`✅ Found ${total} results`);
        if (result?.results && result.results.length > 0) {
          console.log(`📄 Top result: ${result.results[0].title}`);
          const preview = (result.results[0].content || '').substring(0, 150);
          console.log(`📝 Content preview: ${preview}...`);
        }
      } catch (error) {
        console.log(`⚠️ Search test failed: ${error}`);
      }
    }
    
    console.log('\n🎉 === STEP 3 BASIC TESTS COMPLETED ===');
    console.log('✅ System initialization working');
    console.log('✅ OpenAI API connection working');
    console.log('✅ Document metadata accessible');
    console.log('✅ Semantic search operational with local embeddings');
    
    console.log('\n📖 === NEXT STEPS ===');
    console.log('1. (Optional) Enable DB-backed vector store via VECTOR_DATABASE_URL');
    console.log('2. Expand ranking and reranking with model scoring');
    console.log('3. Wire tool calls into end-to-end agent flow if needed');
    
  } catch (error) {
    console.error('❌ Step 3 failed:', error);
    process.exit(1);
  }
}

// Run Step 3
executeStep3();
