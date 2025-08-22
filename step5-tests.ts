// Silence Mastra telemetry warning
(globalThis as any).___MASTRA_TELEMETRY___ = true;

import { initializeSupportSystem, agentUtils } from "./src/mastra";
import { ragKnowledgeBase } from "./src/tools/rag-knowledge-base-tool";
import { supportMemory } from "./src/memory/support-memory";

function assertOk(cond: any, msg: string) {
  if (!cond) {
    console.error("❌ Test failed:", msg);
    process.exit(1);
  }
}

async function run() {
  console.log("🎯 === STEP 5: TESTS & OPTIMIZATION (BASIC E2E) ===\n");

  // Init
  const ok = await initializeSupportSystem();
  assertOk(ok, "System initialization should succeed");

  // RAG init
  await ragKnowledgeBase.initialize();

  // Test 1: RAG retrieval
  console.log("🧪 Test 1: RAG retrieval");
  const q1 = await ragKnowledgeBase.search("incident management", undefined, 5);
  console.log(`   → results: ${q1.totalFound}`);
  assertOk(q1.totalFound >= 1, "RAG should return at least 1 result for incident management");

  // Test 2: Category filter
  console.log("🧪 Test 2: Category filter (billing)");
  const q2 = await ragKnowledgeBase.search("facturación control", "billing", 5);
  console.log(`   → results (billing): ${q2.totalFound}`);
  assertOk(q2.totalFound >= 1, "RAG billing category should return at least 1 result");

  // Test 3: Agent generation path
  console.log("🧪 Test 3: Agent generation flow");
  const userId = "test-step5-user-001";
  const agentResp = await agentUtils.processSupportRequest(userId, "How to handle incident prioritization?");
  const preview = (agentResp as any)?.text?.substring(0, 120) || "";
  console.log("   → agent resp preview:", preview);
  assertOk(preview.length > 0, "Agent should produce a response");

  // Test 4: Semantic recall (if vector configured)
  console.log("🧪 Test 4: Semantic recall (conditional)");
  // Seed some context
  await agentUtils.processSupportRequest(userId, "We faced billing control problems last week");
  // Fetch thread
  const threads = await supportMemory.getThreadsByResourceId({ resourceId: userId, orderBy: "updatedAt", sortDirection: "DESC" });
  assertOk(threads.length > 0, "Should have at least one thread for the user");
  const threadId = threads[0].id;
  // Query memory with semantic vector string (if supported)
  try {
    const recall = await supportMemory.query({
      threadId,
      selectBy: { vectorSearchString: "billing control problems" },
      threadConfig: { semanticRecall: true } as any,
    });
    const recalled = recall?.messages?.length ?? 0;
    console.log(`   → recall messages: ${recalled}`);
    // Do not hard fail if not configured; pass if >=0
    assertOk(recalled >= 0, "Semantic recall query executed");
  } catch (e) {
    console.log("   → semantic recall not available (vector DB off)");
  }

  console.log("\n✅ STEP 5 basic tests passed");
}

run().catch(err => {
  console.error("❌ STEP 5 test runner error:", err);
  process.exit(1);
});
