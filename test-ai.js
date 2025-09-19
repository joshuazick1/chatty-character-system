const axios = require('axios');

// Test the AI integration
async function testAIIntegration() {
  try {
    console.log('🧪 Testing AI Integration...\n');

    // Test 1: Health check
    console.log('1. Testing server health...');
    const healthResponse = await axios.get('http://localhost:3000/health');
    console.log('✅ Server is healthy:', healthResponse.data.status);

    // Test 2: Get characters (this might require auth, so we'll skip for now)
    console.log('\n2. Testing AI service connection...');
    const aiService = require('./dist/services/AIService.js').aiService;

    const isConnected = await aiService.testConnection();
    console.log('✅ AI Service Connection:', isConnected ? 'Connected' : 'Failed');

    if (isConnected) {
      const models = await aiService.getAvailableModels();
      console.log('📋 Available Models:', models.slice(0, 5), '...');

      // Test 3: Generate a simple AI response
      console.log('\n3. Testing AI response generation...');

      // Create a mock character for testing
      const mockCharacter = {
        id: 'test-char',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { friendly: 0.8, creative: 0.7 },
          values: ['honesty', 'kindness'],
          motivations: ['helping others', 'creating art'],
          fears: ['being alone'],
          goals: ['make the world better']
        },
        physical: {
          height: 165,
          weight: 60,
          build: 'slender',
          hair: { color: 'brown', style: 'long', length: 'shoulder' },
          eyes: { color: 'blue', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' }
        },
        memories: [],
        relationships: []
      };

      const mockContext = {
        personality: mockCharacter.personality,
        emotionalState: {
          primaryMood: 'happy',
          intensity: 0.6,
          secondaryEmotions: [],
          triggers: [],
          stability: 0.8,
          valence: 0.5,
          arousal: 0.4
        },
        recentMemories: [],
        currentSituation: 'Having a friendly conversation',
        conversationState: {
          topic: 'general chat',
          depth: 1,
          engagement: 0.7,
          lastActivity: new Date(),
          turnCount: 1,
          dominantEmotion: 'positive',
          relationshipContext: {
            trust: 0.6,
            familiarity: 0.3,
            rapport: 0.5,
            tension: 0.1,
            recentInteractions: []
          }
        },
        contextWindow: {
          messages: [],
          maxTokens: 2000,
          currentTokens: 0,
          keyPoints: []
        },
        fuzzyMemories: []
      };

      const response = await aiService.generateCharacterResponse({
        character: mockCharacter,
        message: 'Hello! How are you doing today?',
        context: mockContext,
        conversationHistory: []
      });

      console.log('🤖 AI Response:', response.content);
      console.log('📊 Metadata:', {
        processingTime: response.metadata.processingTime,
        confidence: response.metadata.confidence,
        tokensUsed: response.metadata.tokensUsed,
        modelUsed: response.metadata.modelUsed
      });
    }

    console.log('\n🎉 AI Integration Test Complete!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testAIIntegration();