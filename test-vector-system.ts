import { VectorEmbeddingService } from './src/services/VectorEmbeddingService';

/**
 * Test script for vector embedding system with Ollama
 */
async function testVectorSystem() {
  console.log('🧪 Testing Vector Embedding System with Ollama...\n');

  try {
    // Initialize vector service with Ollama (without Supabase)
    const vectorService = new VectorEmbeddingService({
      provider: 'ollama',
      model: 'nomic-embed-text:latest',
      dimensions: 768,
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://192.168.42.67:5100'
    }, null); // Pass null for supabaseClient to avoid initialization

    console.log('✅ Vector service initialized with Ollama');

    // Test 1: Generate embedding for sample text
    console.log('\n📝 Test 1: Generating embedding...');
    const testText = 'The character is feeling happy and excited about their upcoming adventure.';
    const embedding = await vectorService.generateEmbedding(testText);

    console.log(`✅ Embedding generated successfully!`);
    console.log(`   - Dimensions: ${embedding.length}`);
    console.log(`   - Sample values: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}...]`);
    console.log(`   - First value: ${embedding[0]}`);
    console.log(`   - Last value: ${embedding[embedding.length - 1]}`);

    // Test 2: Test with different text
    console.log('\n📝 Test 2: Testing with different text...');
    const testText2 = 'The character is sad and lonely, missing their friends.';
    const embedding2 = await vectorService.generateEmbedding(testText2);

    console.log(`✅ Second embedding generated successfully!`);
    console.log(`   - Dimensions: ${embedding2.length}`);

    // Test 3: Calculate similarity between embeddings
    console.log('\n📊 Test 3: Calculating similarity...');
    const similarity = calculateCosineSimilarity(embedding, embedding2);
    console.log(`   - Cosine similarity between happy/sad texts: ${similarity.toFixed(4)}`);

    // Test 4: Test with similar text
    console.log('\n📝 Test 4: Testing with similar text...');
    const testText3 = 'The character feels joyful and enthusiastic about their journey ahead.';
    const embedding3 = await vectorService.generateEmbedding(testText3);
    const similarity2 = calculateCosineSimilarity(embedding, embedding3);
    console.log(`   - Cosine similarity between similar happy texts: ${similarity2.toFixed(4)}`);

    console.log('\n🎉 All tests passed! Vector system is working correctly with Ollama.');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

// Run the test
testVectorSystem().catch(console.error);