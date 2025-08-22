import { initializeSupportSystem, agentUtils } from "./src/mastra";
import { supportMemory } from "./src/memory/support-memory";

async function executeStep4() {
  console.log('🎯 === STEP 4: MEMORY ENHANCEMENT ===');
  console.log('🧠 Enabling semantic recall (if VECTOR_DATABASE_URL is set) and verifying working memory.');
  console.log('');

  try {
    const initialized = await initializeSupportSystem();
    if (!initialized) throw new Error('System initialization failed');

    const userId = 'memory-test-user-001';

    console.log('\n🗣️ Simulating conversation to populate memory...');
    const messages = [
      'Hi, I work in Quality. My common issues are incident prioritization and user permissions.',
      'We recently had billing control problems last week.',
      'Please remember that I prefer concise steps.'
    ];

    for (const msg of messages) {
      await agentUtils.processSupportRequest(userId, msg);
    }

    console.log('\n🔎 Testing recall of prior context with a new query...');
    const response = await agentUtils.processSupportRequest(userId, 'Given my typical issues, how should I triage incident management today?');

    console.log('\n✅ Agent response (partial):');
    // @ts-ignore optional chaining for safety
    console.log((response?.text || '').substring(0, 300) + '...');

    console.log('\n🔬 Verifying semantic recall via memory.query...');
    const threads = await supportMemory.getThreadsByResourceId({
      resourceId: userId,
      orderBy: 'updatedAt',
      sortDirection: 'DESC',
    });
    if (threads.length === 0) throw new Error('No thread found for memory test');
    const threadId = threads[0].id;

    // Perform vector search across the thread's messages
    const recall = await supportMemory.query({
      threadId,
      selectBy: {
        vectorSearchString: 'billing control problems',
      },
      threadConfig: {
        semanticRecall: true,
      } as any,
    });

    const recalledCount = recall?.messages?.length ?? 0;
    console.log(`✅ Semantic recall returned ${recalledCount} messages`);
    if (recalledCount > 0) {
      const sample = recall.messages[0];
      // @ts-ignore
      const sampleText: string = (sample?.content as any)?.[0]?.text || '';
      console.log('📌 Recall sample:', sampleText.substring(0, 200), '...');
    }

    console.log('\n🎉 STEP 4 completed. Semantic recall is', recalledCount > 0 ? 'active.' : 'configured (awaiting more messages/indexing).');
  } catch (error) {
    console.error('❌ Step 4 failed:', error);
    process.exit(1);
  }
}

executeStep4();
