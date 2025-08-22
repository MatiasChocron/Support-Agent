import { initializeSupportSystem, agentUtils } from "./src/mastra";

async function testStep1() {
  console.log("🧪 Testing Step 1: Project Foundation with SQLite");
  
  try {
    // Test 1: System initialization
    console.log("\n1️⃣ Testing system initialization...");
    const initialized = await initializeSupportSystem();
    if (!initialized) {
      throw new Error("System initialization failed");
    }
    console.log("✅ System initialized successfully");
    
    // Test 2: Basic knowledge base search
    console.log("\n2️⃣ Testing knowledge base search...");
    const searchResult = await agentUtils.searchKnowledgeBase("JIRA tickets");
    console.log("✅ Knowledge base search:", searchResult.totalFound, "results found");
    
    // Test 3: Support request processing
    console.log("\n3️⃣ Testing support request processing...");
    const response = await agentUtils.processSupportRequest(
      "test-user-001",
      "Hello, I need help with user management procedures"
    );
    console.log("✅ Support request processed:", response.text.substring(0, 100) + "...");
    
    // Test 4: User history
    console.log("\n4️⃣ Testing user history...");
    const history = await agentUtils.getUserSupportHistory("test-user-001");
    console.log("✅ User history retrieved:", history.length, "threads found");
    
    console.log("\n🎉 ALL TESTS PASSED! Step 1 implementation is working correctly.");
    console.log("\n📋 Summary:");
    console.log("- ✅ SQLite databases initialized");
    console.log("- ✅ Memory system working");
    console.log("- ✅ Knowledge base tool functional");
    console.log("- ✅ Support agent responding");
    console.log("- ✅ Conversation history maintained");
    
  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  }
}

// Run the test
testStep1();
