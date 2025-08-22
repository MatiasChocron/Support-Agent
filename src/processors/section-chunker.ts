import * as fs from 'fs';
import * as path from 'path';

const DOCUMENTS_DIR = path.join(process.cwd(), 'data', 'documents');
const PARSED_DIR = path.join(DOCUMENTS_DIR, 'parsed');
const METADATA_PATH = path.join(DOCUMENTS_DIR, 'metadata.json');

export interface SectionChunk {
	id: string;
	content: string;
	filename: string;
	category: string;
	sectionId?: string;
	sectionTitle?: string;
	fieldTags?: string[];
	keyTokens?: string[];
	chunkIndex: number;
	sectionIndex?: number;
}

function tokenizeWords(text: string): string[] {
	return text.split(/\s+/).filter(Boolean);
}

function detokenizeWords(words: string[]): string {
	return words.join(' ').trim();
}

const SECTION_LABELS = [
	'descripcion', 'descripción', 'interpretacion', 'interpretación',
	'acciones', 'acciones para resolución', 'bloqueante', 'criticidad',
	'tool support', 'pill'
];

const CODE_TOKEN_REGEX = /[A-ZÁÉÍÓÚÜÑ]{2,}\d{2,}/g;

function detectSections(content: string) {
	// Return array of { title, start, end }
	const indices: Array<{ title: string; start: number; end: number }> = [];
	const lower = content.toLowerCase();
	const lines = content.split(/\n/);
	let pos = 0;
	const starts: Array<{ title: string; start: number }> = [];
	for (const line of lines) {
		const trimmed = line.trim().replace(/^[\-•\*\d\.\)]\s*/, '');
		const lowerLine = trimmed.toLowerCase();
		// heading if starts with one of known labels followed by colon
		if (SECTION_LABELS.some(l => lowerLine.startsWith(l + ':'))) {
			const title = trimmed.split(':')[0].trim();
			starts.push({ title, start: pos });
		}
		pos += line.length + 1; // +\n
	}
	if (starts.length === 0) {
		// fallback: single section covering whole content
		indices.push({ title: 'Contenido', start: 0, end: content.length });
		return indices;
	}
	for (let i = 0; i < starts.length; i++) {
		const s = starts[i];
		const e = i + 1 < starts.length ? starts[i + 1].start : content.length;
		indices.push({ title: s.title, start: s.start, end: e });
	}
	return indices;
}

function extractFieldTags(text: string): string[] {
	const t = text.toLowerCase();
	const tags: string[] = [];
	if (t.includes('descripción') || t.includes('descripcion')) tags.push('descripcion');
	if (t.includes('interpretación') || t.includes('interpretacion')) tags.push('interpretacion');
	if (t.includes('acciones')) tags.push('acciones');
	if (t.includes('bloqueante')) tags.push('bloqueante');
	if (t.includes('criticidad')) tags.push('criticidad');
	if (t.includes('tool support')) tags.push('tool_support');
	if (t.includes('pill')) tags.push('pill');
	return tags;
}

function extractKeyTokens(text: string): string[] {
	const set = new Set<string>();
	for (const m of text.toUpperCase().match(CODE_TOKEN_REGEX) || []) set.add(m);
	return Array.from(set);
}

export function buildSectionChunks(): SectionChunk[] {
	if (!fs.existsSync(METADATA_PATH)) {
		throw new Error('No document metadata found. Run Step 2 first.');
	}
	const metadata = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8')) as Array<any>;
	const chunks: SectionChunk[] = [];
	for (const [docIdx, doc] of metadata.entries()) {
		if (doc.status !== 'success') continue;
		const contentPath = path.join(PARSED_DIR, `${path.parse(doc.filename).name}.txt`);
		if (!fs.existsSync(contentPath)) continue;
		const content = fs.readFileSync(contentPath, 'utf8');
		const sections = detectSections(content);
		sections.forEach((sec, secIndex) => {
			const secText = content.slice(sec.start, sec.end).trim();
			if (!secText) return;
			const words = tokenizeWords(secText);
			const maxTokens = 400; // ~300–500 tokens target
			const overlap = Math.max(20, Math.floor(maxTokens * 0.15));
			let localIndex = 0;
			for (let i = 0; i < words.length; i += (maxTokens - overlap)) {
				const piece = words.slice(i, Math.min(words.length, i + maxTokens));
				const text = detokenizeWords(piece);
				if (text.length < 120) continue;
				chunks.push({
					id: `${doc.filename}__sec${secIndex}__chunk${localIndex}`,
					content: text,
					filename: doc.filename,
					category: doc.category,
					sectionId: `${doc.filename}__sec${secIndex}`,
					sectionTitle: sec.title,
					fieldTags: extractFieldTags(text),
					keyTokens: extractKeyTokens(text),
					chunkIndex: localIndex,
					sectionIndex: secIndex,
				});
				localIndex++;
			}
		});
	}
	return chunks;
}


