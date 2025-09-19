const { MessageProcessor } = require('./dist/services/MessageProcessor');
const { MessageValidator } = require('./dist/services/MessageValidator');
const { MessageSanitizer } = require('./dist/services/MessageSanitizer');
const { MessageRouter } = require('./dist/services/MessageRouter');
const { AIService } = require('./dist/services/AIService');
const { ConversationContextBuilder } = require('./dist/services/ConversationContextBuilder');
const { DatabaseService } = require('./dist/storage/DatabaseInterface');
const { InMemoryStorage } = require('./dist/storage/InMemoryStorage');

async function testMessageProcessingPipeline() {
  console.log('🧪 Testing Message Processing Pipeline...\n');

  try {
    // Initialize services
    const db = new DatabaseService(new InMemoryStorage());
    await db.initialize();

    const aiService = new AIService();
    const contextBuilder = new ConversationContextBuilder(db);
    const validator = new MessageValidator();
    const sanitizer = new MessageSanitizer();
    const router = new MessageRouter();

    // Create message processor
    const processor = new MessageProcessor(validator, sanitizer, router, aiService, contextBuilder);

    // Test data
    const testCharacter = {
      id: 'test-char-1',
      userId: 'test-user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: { openness: 0.8, extraversion: 0.7 },
        values: ['honesty', 'creativity'],
        motivations: ['helping others'],
        fears: ['being alone'],
        goals: ['build connections']
      },
      physical: {
        height: 165,
        weight: 60,
        build: 'ectomorph',
        hair: { color: 'brown', style: 'long', length: 'waist' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        measurements: {},
        health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
        injuries: [],
        adaptations: [],
        functionalCapabilities: {
          mobility: 95, strength: 80, dexterity: 85, endurance: 90, sensory: 100,
          limitations: [], adaptations: []
        }
      },
      memories: [],
      relationships: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const testConversation = {
      id: 'test-conv-1',
      characterId: 'test-char-1',
      userId: 'test-user-1',
      title: 'Test Conversation',
      startedAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 0,
      status: 'active',
      tags: [],
      participants: [{
        userId: 'test-user-1',
        role: 'owner',
        joinedAt: new Date(),
        lastSeenAt: new Date()
      }],
      metadata: {
        totalTokens: 0,
        averageResponseTime: 0,
        dominantTopics: [],
        emotionalArc: [],
        memoryReferences: [],
        relationshipChanges: []
      }
    };

    const testMessage = {
      id: 'test-msg-1',
      conversationId: 'test-conv-1',
      characterId: 'test-char-1',
      userId: 'test-user-1',
      content: 'Hello! How are you doing today?',
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: {
        personality: testCharacter.personality,
        emotionalState: {
          primaryMood: 'curious',
          intensity: 0.6,
          secondaryEmotions: ['interested'],
          triggers: [],
          stability: 0.8,
          valence: 0.3,
          arousal: 0.5
        },
        recentMemories: [],
        currentSituation: 'casual conversation',
        conversationState: {
          topic: 'greeting',
          depth: 1,
          engagement: 0.7,
          lastActivity: new Date(),
          turnCount: 1,
          dominantEmotion: 'curious',
          relationshipContext: {
            trust: 0.5,
            familiarity: 0.2,
            rapport: 0.6,
            tension: 0.1,
            recentInteractions: []
          }
        },
        fuzzyMemories: [],
        contextWindow: {
          messages: [],
          maxTokens: 4000,
          currentTokens: 0,
          keyPoints: []
        }
      },
      metadata: {
        processingTime: 0,
        confidence: 0,
        tokensUsed: 0,
        modelUsed: '',
        personalityInfluence: {},
        memoryInfluence: [],
        emotionalTriggers: [],
        decisionFactors: []
      }
    };

    // Test message processing
    console.log('📝 Processing message:', testMessage.content);
    console.log('⏳ Starting pipeline...');

    const result = await processor.processMessage(
      testMessage,
      testCharacter,
      testConversation,
      [],
      {
        validate: true,
        sanitize: true,
        route: true,
        includeMetadata: true,
        fallbackOnError: true,
        maxRetries: 2
      }
    );

    console.log('\n✅ Pipeline completed successfully!');
    console.log('📊 Processing Results:');
    console.log(`   ⏱️  Processing time: ${result.processingTime}ms`);
    console.log(`   ✅ Success: ${result.success}`);
    console.log(`   🔍 Validation passed: ${result.validation?.isValid}`);
    console.log(`   🧹 Sanitization changes: ${result.sanitization?.changes.length}`);
    console.log(`   🛣️  Routing decision: ${result.routing?.service} (${result.routing?.priority})`);
    console.log(`   🤖 AI Response: ${result.aiResponse ? 'Generated' : 'None'}`);

    if (result.aiResponse) {
      console.log(`   📝 Response content: "${result.aiResponse.content.substring(0, 100)}..."`);
      console.log(`   🎭 Emotional state: ${result.aiResponse.emotionalState.primaryMood}`);
      console.log(`   📊 Confidence: ${(result.aiResponse.confidence * 100).toFixed(1)}%`);
    }

    if (result.errors.length > 0) {
      console.log('❌ Errors:', result.errors);
    }

    if (result.warnings.length > 0) {
      console.log('⚠️  Warnings:', result.warnings);
    }

    console.log('\n🎉 Message Processing Pipeline test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testMessageProcessingPipeline();