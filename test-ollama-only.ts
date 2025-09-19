/**
 * Standalone test for Ollama embedding generation
 * Tests only the Ollama API integration without database dependencies
 */

/**
 * Generate embedding using Ollama directly
 */
async function generateOllamaEmbedding(text: string, baseUrl: string, model: string): Promise<number[]> {
  try {
    const response = await fetch(`${baseUrl}/api/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        input: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as { embedding?: number[] };

    if (!data.embedding || !Array.isArray(data.embedding)) {
      throw new Error('Invalid embedding response from Ollama');
    }

    return data.embedding;
  } catch (error) {
    console.error('Ollama embedding generation failed:', error);
    throw error;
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

/**
 * Test Ollama embedding generation
 */
async function testOllamaEmbeddings() {
  console.log('🧪 Testing Ollama Embedding Generation...\n');

  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://192.168.42.67:5100';
  const model = 'nomic-embed-text:latest';

  // First, let's test if the server is reachable
  console.log('🔍 Testing server connectivity...');
  try {
    const healthResponse = await fetch(`${baseUrl}/api/tags`);
    if (!healthResponse.ok) {
      throw new Error(`Server not reachable: ${healthResponse.status}`);
    }
    console.log('✅ Server is reachable');
  } catch (error) {
    console.error('❌ Server connectivity test failed:', error);
    process.exit(1);
  }

  console.log(`🔗 Ollama URL: ${baseUrl}`);
  console.log(`🤖 Model: ${model}\n`);

  try {
    // Test 1: Generate embedding for sample text
    console.log('📝 Test 1: Generating embedding...');
    const testText = 'The character is feeling happy and excited about their upcoming adventure.';
    const embedding = await generateOllamaEmbedding(testText, baseUrl, model);

    console.log(`✅ Embedding generated successfully!`);
    console.log(`   - Dimensions: ${embedding.length}`);
    console.log(`   - Sample values: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}...]`);
    console.log(`   - First value: ${embedding[0]}`);
    console.log(`   - Last value: ${embedding[embedding.length - 1]}`);

    // Test 2: Test with different text
    console.log('\n📝 Test 2: Testing with different text...');
    const testText2 = 'The character is sad and lonely, missing their friends.';
    const embedding2 = await generateOllamaEmbedding(testText2, baseUrl, model);

    console.log(`✅ Second embedding generated successfully!`);
    console.log(`   - Dimensions: ${embedding2.length}`);

    // Test 3: Calculate similarity between embeddings
    console.log('\n📊 Test 3: Calculating similarity...');
    const similarity = calculateCosineSimilarity(embedding, embedding2);
    console.log(`   - Cosine similarity between happy/sad texts: ${similarity.toFixed(4)}`);

    // Test 4: Test with similar text
    console.log('\n📝 Test 4: Testing with similar text...');
    const testText3 = 'The character feels joyful and enthusiastic about their journey ahead.';
    const embedding3 = await generateOllamaEmbedding(testText3, baseUrl, model);
    const similarity2 = calculateCosineSimilarity(embedding, embedding3);
    console.log(`   - Cosine similarity between similar happy texts: ${similarity2.toFixed(4)}`);

    // Test 5: Test with very different text
    console.log('\n📝 Test 5: Testing with very different text...');
    const testText4 = 'The weather today is sunny and warm with clear blue skies.';
    const embedding4 = await generateOllamaEmbedding(testText4, baseUrl, model);
    const similarity3 = calculateCosineSimilarity(embedding, embedding4);
    console.log(`   - Cosine similarity between character emotion and weather: ${similarity3.toFixed(4)}`);

    console.log('\n🎉 All Ollama embedding tests passed!');
    console.log('📈 Similarity Analysis:');
    console.log(`   - Happy vs Sad: ${similarity.toFixed(4)} (should be lower)`);
    console.log(`   - Happy vs Happy (similar): ${similarity2.toFixed(4)} (should be higher)`);
    console.log(`   - Happy vs Weather: ${similarity3.toFixed(4)} (should be lowest)`);

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testOllamaEmbeddings().catch(console.error);