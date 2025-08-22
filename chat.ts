// Silence Mastra telemetry warning
(globalThis as any).___MASTRA_TELEMETRY___ = true;

import readline from 'readline';
import dotenv from 'dotenv';
dotenv.config();

import { initializeSupportSystem, agentUtils } from './src/mastra';

async function startChat() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (q: string) => new Promise<string>((resolve) => rl.question(q, resolve));

  console.log('🚀 IT Support Agent CLI');
  console.log('Type your message and press Enter. Type /exit to quit.');
  console.log('');

  const userId = (await ask('Enter a user id (default: cli-user-001): ')).trim() || 'cli-user-001';

  console.log('\n🔄 Initializing system...');
  const ok = await initializeSupportSystem();
  if (!ok) {
    console.error('Initialization failed. Exiting.');
    rl.close();
    process.exit(1);
  }
  console.log('✅ Ready! Start chatting.');

  while (true) {
    const msg = (await ask('\nYou: ')).trim();
    if (msg.toLowerCase() === '/exit') break;
    if (!msg) continue;
    try {
      const result = await agentUtils.processSupportRequest(userId, msg);
      const text = (result as any)?.text ?? String(result ?? '');
      console.log('\nAgent:', text);
    } catch (e: any) {
      console.error('❌ Error:', e?.message || e);
    }
  }

  rl.close();
  console.log('👋 Bye');
}

startChat();


