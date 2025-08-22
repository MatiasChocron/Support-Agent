import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import * as fs from 'fs';
import * as path from 'path';
import { openai } from "@ai-sdk/openai";
import { rerank } from "@mastra/rag";

// Paths
const DOCUMENTS_DIR = path.join(process.cwd(), 'data', 'documents');
const PARSED_DIR = path.join(DOCUMENTS_DIR, 'parsed');
const METADATA_PATH = path.join(DOCUMENTS_DIR, 'metadata.json');
const EMBEDDINGS_PATH = path.join(DOCUMENTS_DIR, 'embeddings.json');
const SECTION_EMBEDDINGS_PATH = path.join(DOCUMENTS_DIR, 'embeddings.section.json');

// Embedding model
const embedder = openai.embedding("text-embedding-3-small");

// Rerank model (lightweight)
const rerankModel = openai("gpt-4o-mini");

type FloatArray = number[];

interface DocumentChunk {
	id: string;
	content: string;
	filename: string;
	category: string;
	chunkIndex: number;
	embedding?: FloatArray;
}

function toArrayEmbedding(emb: any): number[] {
	if (!emb) return [];
	if (Array.isArray(emb)) return emb as number[];
	if (Array.isArray(emb.embedding)) return emb.embedding as number[];
	if (emb.embedding && typeof (emb.embedding as any).length === 'number') return Array.from(emb.embedding as any);
	if (Array.isArray(emb.values)) return emb.values as number[];
	if (emb.values && typeof (emb.values as any).length === 'number') return Array.from(emb.values as any);
	if (emb.vector && typeof (emb.vector as any).length === 'number') return Array.from(emb.vector as any);
	return [];
}

class RAGKnowledgeBase {
	private chunks: DocumentChunk[] = [];
	private isInitialized = false;
	private filenameToCategory: Record<string, string> = {};
	private mode: 'baseline' | 'section' = 'baseline';

	async initialize() {
		if (this.isInitialized) return;

		console.log('🔄 Initializing RAG knowledge base...');

		if (!fs.existsSync(METADATA_PATH)) {
			throw new Error('No document metadata found. Run Step 2 first.');
		}

		let needRecompute = true;
		// Prefer section-aware embeddings when available; fallback to baseline
		if (fs.existsSync(SECTION_EMBEDDINGS_PATH)) {
			const stored = JSON.parse(fs.readFileSync(SECTION_EMBEDDINGS_PATH, 'utf8')) as { chunks: any[] };
			this.chunks = (stored.chunks || []).map((c: any) => ({
				id: c.id,
				content: c.content,
				filename: c.filename,
				category: c.category,
				chunkIndex: c.chunkIndex,
				embedding: Array.isArray(c.embedding) ? c.embedding : [],
			})) as DocumentChunk[];
			needRecompute = this.chunks.length === 0 || this.chunks.some(c => !Array.isArray(c.embedding) || c.embedding.length === 0);
			this.mode = 'section';
			console.log(`ℹ️ Section cache found. Recompute needed: ${needRecompute}`);
		} else if (fs.existsSync(EMBEDDINGS_PATH)) {
			const stored = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, 'utf8')) as { chunks: DocumentChunk[] };
			this.chunks = stored.chunks || [];
			// Validate embeddings
			needRecompute = this.chunks.length === 0 || this.chunks.some(c => !Array.isArray(c.embedding) || c.embedding.length === 0);
			this.mode = 'baseline';
			console.log(`ℹ️ Baseline cache found. Recompute needed: ${needRecompute}`);
		}

		if (needRecompute) {
			this.chunks = [];
			await this.buildChunksFromDocuments();
			await this.computeAndPersistEmbeddings();
		} else {
			console.log(`✅ Loaded ${this.chunks.length} embedded chunks from cache`);
		}

		this.isInitialized = true;
		console.log(`✅ RAG knowledge base initialized (${this.mode}) with ${this.chunks.length} chunks`);
	}

	private async buildChunksFromDocuments() {
		const metadata = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));
		for (const doc of metadata) {
			if (doc.status !== 'success') continue;
			this.filenameToCategory[doc.filename] = doc.category;
			const contentPath = path.join(PARSED_DIR, `${path.parse(doc.filename).name}.txt`);
			if (!fs.existsSync(contentPath)) continue;
			const content = fs.readFileSync(contentPath, 'utf8');
			const words = content.split(/\s+/);
			const chunkSize = 500;
			const overlap = 50;
			for (let i = 0; i < words.length; i += chunkSize - overlap) {
				const chunkWords = words.slice(i, i + chunkSize);
				const chunkContent = chunkWords.join(' ').trim();
				if (chunkContent.length < 200) continue;
				this.chunks.push({
					id: `${doc.filename}-chunk-${Math.floor(i / chunkSize)}`,
					content: chunkContent,
					filename: doc.filename,
					category: doc.category,
					chunkIndex: Math.floor(i / chunkSize),
				});
			}
		}
	}

	/**
	 * Exact-match fallback for code-like tokens (e.g., UNIV0001).
	 * Scans parsed documents for literal occurrences and returns nearby context snippets.
	 */
	private exactMatchSearch(query: string, maxResults: number) {
		const q = query.trim();
		if (!q) return [] as Array<{ filename: string; content: string; category: string; chunkIndex: number; score: number }>;
		const lowerQuery = q.toLowerCase();
		const results: Array<{ filename: string; content: string; category: string; chunkIndex: number; score: number }> = [];
		if (!fs.existsSync(PARSED_DIR)) return results;

		const files = fs.readdirSync(PARSED_DIR).filter(f => f.endsWith('.txt'));
		const keywordSet = [
			"descripcion", "descripción", "interpretacion", "interpretación",
			"acciones", "acción", "bloqueante", "criticidad",
			"tool support", "pill"
		];

		for (const file of files) {
			try {
				const fullPath = path.join(PARSED_DIR, file);
				const content = fs.readFileSync(fullPath, 'utf8');
				const contentLower = content.toLowerCase();
				let idx = contentLower.indexOf(lowerQuery);
				while (idx !== -1) {
					// Expand to a larger window to capture the whole section that follows the code token
					const startWindow = Math.max(0, idx - 200);
					const endWindow = Math.min(content.length, idx + q.length + 2000);

					// Attempt to align to paragraph boundaries
					let start = content.lastIndexOf("\n\n", startWindow);
					if (start === -1) start = 0; else start += 2;
					let end = content.indexOf("\n\n\n", idx);
					if (end === -1 || end > endWindow) end = endWindow;

					let snippet = content.slice(start, end).trim();

					// Score based on presence of action/description keywords
					const snippetLower = snippet.toLowerCase();
					let score = 0;
					for (const k of keywordSet) {
						if (snippetLower.includes(k)) score += 1;
					}
					// Ensure we always include at least minimal score when the token is present
					if (score === 0) score = 0.5;

					results.push({
						filename: `${path.parse(file).name}${path.parse(file).ext}`.replace(/\.txt$/i, ''),
						content: snippet,
						category: this.filenameToCategory[`${path.parse(file).name}${path.parse(file).ext}`.replace(/\.txt$/i, '')] || 'general',
						chunkIndex: Math.floor(start / 500),
						score,
					});

					// Look for next occurrence in this file
					idx = contentLower.indexOf(lowerQuery, idx + q.length);
					if (results.length >= Math.max(maxResults * 4, maxResults)) break;
				}
			} catch { /* ignore file errors */ }
		}

		// Prefer snippets containing key fields (Descripción, Acciones, etc.)
		results.sort((a, b) => b.score - a.score);
		return results.slice(0, maxResults);
	}

	private extractCodeTokens(query: string): string[] {
		// Capture tokens like ABC123, UNIV0001, FADI0089, UTIL0001, including Spanish diacritics in prefixes
		const matches = query.toUpperCase().match(/[A-ZÁÉÍÓÚÜÑ]{2,}\d{2,}/g);
		if (!matches) return [];
		// Deduplicate while preserving order
		const seen = new Set<string>();
		const tokens: string[] = [];
		for (const m of matches) {
			if (!seen.has(m)) { seen.add(m); tokens.push(m); }
		}
		return tokens;
	}

	private async computeAndPersistEmbeddings() {
		console.log('🔄 Computing embeddings for chunks...');
		// Batch to respect rate limits
		const batchSize = 16;
		for (let i = 0; i < this.chunks.length; i += batchSize) {
			const batch = this.chunks.slice(i, i + batchSize);
			const values = batch.map(c => c.content);
			const result = await embedder.doEmbed({ values });
			result.embeddings.forEach((emb, idx) => {
				const vector = toArrayEmbedding(emb);
				batch[idx].embedding = vector;
			});
		}
		fs.writeFileSync(EMBEDDINGS_PATH, JSON.stringify({ chunks: this.chunks }, null, 2), 'utf8');
		console.log(`✅ Persisted embeddings to ${EMBEDDINGS_PATH}`);
	}

	async search(query: string, category?: string, maxResults: number = 5, opts?: { minScore?: number; filenameContains?: string; useRerank?: boolean }) {
		if (!this.isInitialized) {
			await this.initialize();
		}
		const { minScore = 0.02, filenameContains, useRerank = true } = opts || {};
		// Embed query
		const q = await embedder.doEmbed({ values: [query] });
		const qVec = toArrayEmbedding(q.embeddings?.[0]);
		if (!qVec || qVec.length === 0) {
			return { results: [], totalFound: 0, searchTime: Date.now(), error: 'No query embedding generated' };
		}

		// Optional pre-filter by filename
		let pool = this.chunks.filter(c => (category ? c.category === category : true));
		if (filenameContains) {
			const needle = filenameContains.toLowerCase();
			pool = pool.filter(c => (c.filename || '').toLowerCase().includes(needle));
		}

		// Score with cosine similarity
		let scored = pool
			.map(c => ({ c, score: c.embedding ? this.cosine(qVec, c.embedding) : 0 }))
			.filter(x => x.score >= minScore)
			.sort((a, b) => b.score - a.score)
			.slice(0, Math.max(maxResults * 3, maxResults));

		// Fallback: if no semantic hits and the query looks like a code/token, try exact match in parsed files
		const looksLikeCode = /[A-Z]{2,}\d{2,}|\d{3,}/.test(query);
		if (scored.length === 0 && looksLikeCode) {
			const exactMatches = this.exactMatchSearch(query, maxResults);
			if (exactMatches.length > 0) {
				scored = exactMatches.map(m => ({
					c: {
						id: `${m.filename}-exact`,
						content: m.content,
						filename: m.filename,
						category: m.category,
						chunkIndex: m.chunkIndex,
					},
					score: m.score,
				}));
			}
		}

		// Optional rerank with LLM for semantic tie-breaking
		if (useRerank && scored.length > 1) {
			try {
				// Preserve original metadata including chunkIndex so citations are accurate
				const prelim = scored.map(s => ({
					id: s.c.id,
					score: s.score,
					metadata: {
						text: s.c.content,
						filename: s.c.filename,
						category: s.c.category,
						chunkIndex: s.c.chunkIndex,
					},
				}));
				const reranked = await rerank(prelim as any, query, rerankModel, { topK: maxResults });
				scored = (reranked as any).map((r: any) => ({
					c: {
						id: r.result.id,
						content: r.result.metadata.text,
						filename: r.result.metadata.filename,
						category: r.result.metadata.category,
						chunkIndex: r.result.metadata.chunkIndex,
					},
					score: r.score,
				}));
			} catch (e) {
				// Fallback silently if rerank fails
				scored = scored.slice(0, maxResults);
			}
		} else {
			scored = scored.slice(0, maxResults);
		}

		// If the query includes code-like tokens, always include exact-match snippets for those tokens
		const codeTokens = this.extractCodeTokens(query);
		if (codeTokens.length > 0) {
			const exactCombined: typeof scored = [];
			for (const token of codeTokens) {
				const hits = this.exactMatchSearch(token, Math.max(1, Math.floor(maxResults / codeTokens.length) || 1));
				for (const m of hits) {
					exactCombined.push({
						c: {
							id: `${m.filename}-${token}-exact`,
							content: m.content,
							filename: m.filename,
							category: m.category,
							chunkIndex: m.chunkIndex,
						},
						score: Math.max(0.99, m.score || 0.99),
					});
				}
			}
			// Put exact matches first, then semantic
			const merged: typeof scored = [...exactCombined, ...scored];
			// De-duplicate by id
			const seenIds = new Set<string>();
			scored = [];
			for (const item of merged) {
				if (item.c.id && !seenIds.has(item.c.id)) {
					seenIds.add(item.c.id);
					scored.push(item);
				}
				if (scored.length >= Math.max(maxResults, 5)) break;
			}
			// Finally cap to requested maxResults
			scored = scored.slice(0, maxResults);
		}

		return {
			results: scored.map(s => ({
				title: `${s.c.filename} (Chunk ${s.c.chunkIndex ?? 0})`,
				content: s.c.content,
				category: s.c.category,
				relevance: s.score,
				source: s.c.filename,
			})),
			totalFound: Math.min(scored.length, maxResults),
			searchTime: Date.now(),
		};
	}

	private cosine(a: number[], b: number[]) {
		let dot = 0, na = 0, nb = 0;
		for (let i = 0; i < a.length && i < b.length; i++) {
			dot += a[i] * b[i];
			na += a[i] * a[i];
			nb += b[i] * b[i];
		}
		if (na === 0 || nb === 0) return 0;
		return dot / (Math.sqrt(na) * Math.sqrt(nb));
	}

	async getDocumentInfo(documentType?: string) {
		if (!fs.existsSync(METADATA_PATH)) {
			return { documents: [] };
		}
		const metadata = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));
		let documents = metadata.filter((doc: any) => doc.status === 'success');
		if (documentType) {
			documents = documents.filter((doc: any) => doc.category === documentType);
		}
		return {
			documents: documents.map((doc: any) => ({
				name: doc.filename,
				type: doc.category,
				size: `${(doc.size / 1024 / 1024).toFixed(2)} MB`,
				lastUpdated: doc.extractedAt,
				description: `${doc.category} documentation with ${doc.wordCount.toLocaleString()} words`,
			})),
		};
	}
}

const ragKnowledgeBase = new RAGKnowledgeBase();

export const ragKnowledgeBaseTool = createTool({
	id: "search-rag-knowledge-base",
	description: "Semantic search across processed documents using OpenAI embeddings.",
	inputSchema: z.object({
		query: z.string(),
		category: z.string().optional(),
		maxResults: z.number().optional().default(5),
		minScore: z.number().optional().describe("Minimum cosine similarity cut-off (0-1)"),
		filenameContains: z.string().optional().describe("Optional substring filter on filename"),
		useRerank: z.boolean().optional().describe("Enable LLM reranking for top results"),
	}),
	outputSchema: z.object({
		results: z.array(z.object({
			title: z.string(),
			content: z.string(),
			category: z.string(),
			relevance: z.number(),
			source: z.string(),
		})),
		totalFound: z.number(),
		searchTime: z.number(),
		error: z.string().optional(),
	}),
	execute: async (ctx) => {
		const input = (ctx as any)?.input ?? (ctx as any);
		const { query, category, maxResults = 5, minScore, filenameContains, useRerank } = input || {};
		if (!query) return { results: [], totalFound: 0, searchTime: Date.now(), error: 'Missing query' };
		try {
			return await ragKnowledgeBase.search(query, category, maxResults, { minScore, filenameContains, useRerank });
		} catch (err) {
			return { results: [], totalFound: 0, searchTime: 0, error: (err as Error).message };
		}
	},
});

export const getRAGDocumentInfoTool = createTool({
	id: "get-rag-document-info",
	description: "Get information about available documents in the RAG knowledge base",
	inputSchema: z.object({
		documentType: z.string().optional(),
	}),
	outputSchema: z.object({
		documents: z.array(z.object({
			name: z.string(),
			type: z.string(),
			size: z.string(),
			lastUpdated: z.string(),
			description: z.string(),
		})),
	}),
	execute: async (ctx) => {
		const input = (ctx as any)?.input ?? (ctx as any);
		const { documentType } = input || {};
		return await ragKnowledgeBase.getDocumentInfo(documentType);
	},
});

export { ragKnowledgeBase };
