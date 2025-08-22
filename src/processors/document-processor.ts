import * as fs from 'fs';
import * as path from 'path';
import { createReadStream } from 'fs';
import { pipeline } from 'stream/promises';
import mammoth from 'mammoth';
import { PDFExtract } from 'pdf.js-extract';

// Document processing configuration
const DOCUMENTS_SOURCE = 'C:\\Users\\MatiasChocron\\Downloads\\Documentación al día';
const OUTPUT_DIR = path.join(process.cwd(), 'data', 'documents');
const PARSED_DIR = path.join(OUTPUT_DIR, 'parsed');
const IMAGES_DIR = path.join(OUTPUT_DIR, 'images');

// Document categories mapping
const CATEGORY_MAPPING = {
  'incidencias': 'incidents',
  'facturacion': 'billing',
  'usuarios': 'user-management',
  'calidad': 'quality',
  'comunicacion': 'communication',
  'plantillas': 'templates',
  'proyectos': 'projects',
  'servicios': 'services',
  'precios': 'pricing',
  'llamadas': 'calls',
  'codigos': 'code-reuse',
  'parametrizacion': 'parameterization'
};

interface DocumentMetadata {
  filename: string;
  originalPath: string;
  size: number;
  type: 'docx' | 'pdf';
  category: string;
  wordCount: number;
  extractedAt: string;
  processingTime: number;
  imagesExtracted: number;
  status: 'success' | 'error';
  error?: string;
}

interface ProcessingResult {
  metadata: DocumentMetadata;
  content: string;
  images: string[];
}

class DocumentProcessor {
  private pdfExtract: PDFExtract;

  constructor() {
    this.pdfExtract = new PDFExtract();
  }

  async initialize() {
    console.log('🔄 Initializing document processor...');
    
    // Create output directories
    await this.createDirectories();
    
    console.log('✅ Document processor initialized');
  }

  private async createDirectories() {
    const dirs = [OUTPUT_DIR, PARSED_DIR, IMAGES_DIR];
    
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
      }
    }
  }

  async processAllDocuments(): Promise<ProcessingResult[]> {
    console.log('📚 Starting document processing...');
    console.log(`📂 Source: ${DOCUMENTS_SOURCE}`);
    
    const files = await this.getDocumentFiles();
    console.log(`📄 Found ${files.length} documents to process`);
    
    const results: ProcessingResult[] = [];
    
    for (const file of files) {
      try {
        console.log(`\n🔄 Processing: ${file.name}`);
        const result = await this.processDocument(file);
        results.push(result);
        console.log(`✅ Completed: ${file.name}`);
      } catch (error) {
        console.error(`❌ Error processing ${file.name}:`, error);
        results.push({
          metadata: {
            filename: file.name,
            originalPath: file.path,
            size: file.size,
            type: file.type as 'docx' | 'pdf',
            category: 'unknown',
            wordCount: 0,
            extractedAt: new Date().toISOString(),
            processingTime: 0,
            imagesExtracted: 0,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          },
          content: '',
          images: []
        });
      }
    }
    
    // Save metadata
    await this.saveMetadata(results);
    
    console.log(`\n🎉 Document processing complete!`);
    console.log(`📊 Processed: ${results.length} documents`);
    console.log(`✅ Success: ${results.filter(r => r.metadata.status === 'success').length}`);
    console.log(`❌ Errors: ${results.filter(r => r.metadata.status === 'error').length}`);
    
    return results;
  }

  private async getDocumentFiles() {
    const files = fs.readdirSync(DOCUMENTS_SOURCE);
    
    return files
      .filter(file => file.endsWith('.docx') || file.endsWith('.pdf'))
      .map(file => {
        const filePath = path.join(DOCUMENTS_SOURCE, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          path: filePath,
          size: stats.size,
          type: path.extname(file).toLowerCase()
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private async processDocument(file: { name: string; path: string; size: number; type: string }): Promise<ProcessingResult> {
    const startTime = Date.now();
    
    let content = '';
    let images: string[] = [];
    
    if (file.type === '.docx') {
      const result = await this.processDocx(file.path);
      content = result.content;
      images = result.images;
    } else if (file.type === '.pdf') {
      const result = await this.processPdf(file.path);
      content = result.content;
      images = result.images;
    } else {
      throw new Error(`Unsupported file type: ${file.type}`);
    }
    
    const processingTime = Date.now() - startTime;
    const wordCount = content.split(/\s+/).length;
    const category = this.categorizeDocument(file.name, content);
    
    const metadata: DocumentMetadata = {
      filename: file.name,
      originalPath: file.path,
      size: file.size,
      type: file.type as 'docx' | 'pdf',
      category,
      wordCount,
      extractedAt: new Date().toISOString(),
      processingTime,
      imagesExtracted: images.length,
      status: 'success'
    };
    
    // Save content to file
    const contentPath = path.join(PARSED_DIR, `${path.parse(file.name).name}.txt`);
    fs.writeFileSync(contentPath, content, 'utf8');
    
    return { metadata, content, images };
  }

  private async processDocx(filePath: string): Promise<{ content: string; images: string[] }> {
    const buffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer });
    
    let content = result.value;
    
    // Extract images if available
    const images: string[] = [];
    if (result.messages.length > 0) {
      console.log(`  📝 Processing notes: ${result.messages.length} messages`);
    }
    
    return { content, images };
  }

  private async processPdf(filePath: string): Promise<{ content: string; images: string[] }> {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await this.pdfExtract.extractBuffer(dataBuffer);
    
    let content = '';
    for (const page of data.pages) {
      // pdf.js-extract returns an array of content items with a `str` field containing text
      const pageText = Array.isArray((page as any).content)
        ? (page as any).content
            .map((item: any) => (typeof item?.str === 'string' ? item.str : ''))
            .filter(Boolean)
            .join(' ')
        : '';
      content += pageText + '\n';
    }
    // Normalize whitespace
    content = content.replace(/\s+/g, ' ').trim();
    
    return { content, images: [] };
  }

  private categorizeDocument(filename: string, content: string): string {
    const lowerFilename = filename.toLowerCase();
    const lowerContent = content.toLowerCase();
    
    // Check filename first
    for (const [spanish, english] of Object.entries(CATEGORY_MAPPING)) {
      if (lowerFilename.includes(spanish)) {
        return english;
      }
    }
    
    // Check content if filename doesn't match
    for (const [spanish, english] of Object.entries(CATEGORY_MAPPING)) {
      if (lowerContent.includes(spanish)) {
        return english;
      }
    }
    
    return 'general';
  }

  private async saveMetadata(results: ProcessingResult[]) {
    const metadataPath = path.join(OUTPUT_DIR, 'metadata.json');
    const metadata = results.map(r => r.metadata);
    
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), 'utf8');
    console.log(`📊 Metadata saved to: ${metadataPath}`);
  }

  async generateReport(results: ProcessingResult[]) {
    const reportPath = path.join(OUTPUT_DIR, 'processing-report.txt');
    
    const successful = results.filter(r => r.metadata.status === 'success');
    const failed = results.filter(r => r.metadata.status === 'error');
    
    const report = `
DOCUMENT PROCESSING REPORT
==========================
Generated: ${new Date().toISOString()}
Source: ${DOCUMENTS_SOURCE}

SUMMARY
-------
Total Documents: ${results.length}
Successful: ${successful.length}
Failed: ${failed.length}

SUCCESSFUL DOCUMENTS
-------------------
${successful.map(doc => `
📄 ${doc.metadata.filename}
   Category: ${doc.metadata.category}
   Size: ${(doc.metadata.size / 1024 / 1024).toFixed(2)} MB
   Words: ${doc.metadata.wordCount.toLocaleString()}
   Processing Time: ${doc.metadata.processingTime}ms
   Images: ${doc.metadata.imagesExtracted}`).join('\n')}

${failed.length > 0 ? `
FAILED DOCUMENTS
----------------
${failed.map(doc => `
❌ ${doc.metadata.filename}
   Error: ${doc.metadata.error}`).join('\n')}` : ''}

CATEGORIES
----------
${Object.entries(
  successful.reduce((acc, doc) => {
    acc[doc.metadata.category] = (acc[doc.metadata.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)
).map(([category, count]) => `- ${category}: ${count} documents`).join('\n')}

TOTAL CONTENT
-------------
Total Words: ${successful.reduce((sum, doc) => sum + doc.metadata.wordCount, 0).toLocaleString()}
Total Images: ${successful.reduce((sum, doc) => sum + doc.metadata.imagesExtracted, 0)}

OUTPUT LOCATION
---------------
Parsed Content: ${PARSED_DIR}
Images: ${IMAGES_DIR}
Metadata: ${path.join(OUTPUT_DIR, 'metadata.json')}
    `.trim();
    
    fs.writeFileSync(reportPath, report, 'utf8');
    console.log(`📋 Processing report saved to: ${reportPath}`);
    
    return report;
  }
}

export const documentProcessor = new DocumentProcessor();
