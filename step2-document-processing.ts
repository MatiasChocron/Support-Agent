import { documentProcessor } from './src/processors/document-processor';

async function executeStep2() {
  console.log('🎯 === STEP 2: DOCUMENT PROCESSING PIPELINE ===');
  console.log('📚 Processing documents from: C:\\Users\\MatiasChocron\\Downloads\\Documentación al día');
  console.log('');
  
  try {
    // Initialize processor
    await documentProcessor.initialize();
    
    // Process all documents
    const results = await documentProcessor.processAllDocuments();
    
    // Generate comprehensive report
    const report = await documentProcessor.generateReport(results);
    
    console.log('\n📋 === PROCESSING REPORT ===');
    console.log(report);
    
    // Summary for user
    const successful = results.filter(r => r.metadata.status === 'success');
    const failed = results.filter(r => r.metadata.status === 'error');
    const totalWords = successful.reduce((sum, doc) => sum + doc.metadata.wordCount, 0);
    
    console.log('\n🎉 === STEP 2 COMPLETED SUCCESSFULLY ===');
    console.log(`✅ Documents processed: ${successful.length}/${results.length}`);
    console.log(`📝 Total words extracted: ${totalWords.toLocaleString()}`);
    console.log(`📁 Output location: ${process.cwd()}/data/documents/`);
    
    if (failed.length > 0) {
      console.log(`⚠️  Failed documents: ${failed.length}`);
      failed.forEach(doc => {
        console.log(`   - ${doc.metadata.filename}: ${doc.metadata.error}`);
      });
    }
    
    console.log('\n📖 === HOW TO REVIEW ===');
    console.log('1. Check metadata: cat data/documents/metadata.json');
    console.log('2. View specific document: cat data/documents/parsed/[filename].txt');
    console.log('3. Read full report: cat data/documents/processing-report.txt');
    console.log('4. List all files: ls data/documents/parsed/');
    
    console.log('\n🚀 Ready for Step 3: RAG Integration!');
    
  } catch (error) {
    console.error('❌ Step 2 failed:', error);
    process.exit(1);
  }
}

// Run Step 2
executeStep2();
