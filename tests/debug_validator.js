const { MessageValidator } = require('./dist/services/MessageValidator');

const mockMessage = {
  conversationId: 'conv-1',
  characterId: 'char-1',
  userId: 'user-1',
  content: 'Hello! How are you doing today?',
  sender: 'user',
  messageType: 'text',
  timestamp: new Date(),
  context: {
    personality: {},
    emotionalState: {
      primaryMood: 'curious',
      intensity: 0.6,
      secondaryEmotions: ['interested'],
      triggers: ['new conversation'],
      stability: 0.8,
      valence: 0.3,
      arousal: 0.4
    },
    recentMemories: [],
    currentSituation: 'starting a conversation',
    conversationState: {
      topic: 'general',
      depth: 1,
      engagement: 0.7,
      lastActivity: new Date(),
      turnCount: 1,
      dominantEmotion: 'curious',
      relationshipContext: {
        trust: 0.5,
        familiarity: 0.2,
        rapport: 0.4,
        tension: 0.1,
        recentInteractions: []
      }
    },
    contextWindow: {
      messages: [],
      maxTokens: 4000,
      currentTokens: 0,
      keyPoints: []
    }
  },
  metadata: {
    processingTime: 120,
    confidence: 0.9,
    tokensUsed: 15,
    modelUsed: 'test-model',
    personalityInfluence: { openness: 0.8, extraversion: 0.7 },
    memoryInfluence: [],
    emotionalTriggers: ['greeting'],
    decisionFactors: []
  }
};

async function test() {
  const validator = new MessageValidator(true);
  const result = await validator.validateMessage(mockMessage);
  console.log('Validation result:', JSON.stringify(result, null, 2));
}

test();
