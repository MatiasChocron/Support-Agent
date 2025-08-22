import { LibSQLStore, LibSQLVector } from "@mastra/libsql";
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Require OpenAI API key from env
if (!process.env.OPENAI_API_KEY) {
	console.warn("⚠️ OPENAI_API_KEY is not set. Set it in a .env file at project root (SpportAgent/.env).");
}

// SQLite storage configuration for development
export const storage = new LibSQLStore({
	url: "file:./support-agent.db",
});

// Vector database: enabled if env provided, else null
export const vector = process.env.VECTOR_DATABASE_URL
	? new LibSQLVector({ connectionUrl: process.env.VECTOR_DATABASE_URL as string })
	: null;

// Database configuration for different environments
export const databaseConfig = {
	development: {
		storage: "file:./support-agent.db",
		vector: process.env.VECTOR_DATABASE_URL || "file:./vector.db",
	},
	production: {
		storage: process.env.DATABASE_URL || "file:./support-agent.db",
		vector: process.env.VECTOR_DATABASE_URL || "file:./vector.db",
	},
};

// Initialize databases
export async function initializeDatabases() {
	try {
		console.log("🔄 Initializing SQLite databases...");
		// LibSQLStore initializes automatically when used
		console.log("✅ Storage database ready");
		if (vector) {
			console.log("✅ Vector database configured: " + (process.env.VECTOR_DATABASE_URL ?? ""));
		} else {
			console.log("ℹ️ Vector database not configured (set VECTOR_DATABASE_URL to enable semantic recall)");
		}
		console.log("🎉 Database configuration complete!");
		return true;
	} catch (error) {
		console.error("❌ Database initialization failed:", error);
		return false;
	}
}
