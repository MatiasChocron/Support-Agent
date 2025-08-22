import * as fs from 'fs';
import * as path from 'path';

const DOCUMENTS_DIR = path.join(process.cwd(), 'data', 'documents');

function showDocumentSummary() {
  console.log('📊 === DOCUMENT PROCESSING SUMMARY ===');
  
  if (!fs.existsSync(DOCUMENTS_DIR)) {
    console.log('❌ No documents processed yet. Run Step 2 first.');
    return;
  }
  
  const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
  if (!fs.existsSync(metadataPath)) {
    console.log('❌ No metadata found. Run Step 2 first.');
    return;
  }
  
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  
  const successful = metadata.filter((doc: any) => doc.status === 'success');
  const failed = metadata.filter((doc: any) => doc.status === 'error');
  
  console.log(`📄 Total Documents: ${metadata.length}`);
  console.log(`✅ Successful: ${successful.length}`);
  console.log(`❌ Failed: ${failed.length}`);
  
  const totalWords = successful.reduce((sum: number, doc: any) => sum + doc.wordCount, 0);
  console.log(`📝 Total Words: ${totalWords.toLocaleString()}`);
  
  console.log('\n📂 === DOCUMENTS BY CATEGORY ===');
  const categories = successful.reduce((acc: any, doc: any) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {});
  
  Object.entries(categories).forEach(([category, count]) => {
    console.log(`- ${category}: ${count} documents`);
  });
  
  console.log('\n📋 === DOCUMENT LIST ===');
  successful.forEach((doc: any) => {
    console.log(`📄 ${doc.filename}`);
    console.log(`   Category: ${doc.category}`);
    console.log(`   Size: ${(doc.size / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   Words: ${doc.wordCount.toLocaleString()}`);
    console.log(`   Processing: ${doc.processingTime}ms`);
    console.log('');
  });
  
  if (failed.length > 0) {
    console.log('❌ === FAILED DOCUMENTS ===');
    failed.forEach((doc: any) => {
      console.log(`❌ ${doc.filename}: ${doc.error}`);
    });
  }
}

function viewDocument(filename: string) {
  const parsedPath = path.join(DOCUMENTS_DIR, 'parsed', `${filename}.txt`);
  
  if (!fs.existsSync(parsedPath)) {
    console.log(`❌ Document not found: ${filename}`);
    console.log('Available documents:');
    const parsedDir = path.join(DOCUMENTS_DIR, 'parsed');
    if (fs.existsSync(parsedDir)) {
      fs.readdirSync(parsedDir).forEach(file => {
        console.log(`- ${file.replace('.txt', '')}`);
      });
    }
    return;
  }
  
  const content = fs.readFileSync(parsedPath, 'utf8');
  console.log(`📄 === ${filename} ===`);
  console.log(`📝 Content (first 1000 characters):`);
  console.log('─'.repeat(50));
  console.log(content.substring(0, 1000));
  if (content.length > 1000) {
    console.log('...');
    console.log(`📊 Total length: ${content.length.toLocaleString()} characters`);
  }
  console.log('─'.repeat(50));
}

function showProcessingReport() {
  const reportPath = path.join(DOCUMENTS_DIR, 'processing-report.txt');
  
  if (!fs.existsSync(reportPath)) {
    console.log('❌ No processing report found. Run Step 2 first.');
    return;
  }
  
  const report = fs.readFileSync(reportPath, 'utf8');
  console.log('📋 === PROCESSING REPORT ===');
  console.log(report);
}

// Command line interface
const command = process.argv[2];
const filename = process.argv[3];

switch (command) {
  case 'summary':
    showDocumentSummary();
    break;
  case 'view':
    if (!filename) {
      console.log('Usage: npx tsx review-docs.ts view <filename>');
      console.log('Example: npx tsx review-docs.ts view UVE-PjS_GestionLlamadasRecordatorio');
    } else {
      viewDocument(filename);
    }
    break;
  case 'report':
    showProcessingReport();
    break;
  default:
    console.log('📖 === DOCUMENT REVIEW TOOLS ===');
    console.log('');
    console.log('Available commands:');
    console.log('  npx tsx review-docs.ts summary    - Show document summary');
    console.log('  npx tsx review-docs.ts view <name> - View specific document content');
    console.log('  npx tsx review-docs.ts report     - Show full processing report');
    console.log('');
    console.log('Examples:');
    console.log('  npx tsx review-docs.ts view UVE-PjS_GestionLlamadasRecordatorio');
    console.log('  npx tsx review-docs.ts view UVE-SOPORTE.GestiónUsuarios_v1.1');
    console.log('');
    console.log('📁 Output location: data/documents/');
}
