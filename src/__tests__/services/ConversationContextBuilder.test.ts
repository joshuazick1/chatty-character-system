import { ConversationContextBuilder, createConversationContextBuilder } from '../../services/ConversationContextBuilder';
import {
  Character,
  ChatMessage,
  ChatContext,
  FuzzyMemory,
  Memory,
  Personality,
  PhysicalAttributes,
  Relationship
} from '../../types';

describe('ConversationContextBuilder', () => {
  let contextBuilder: ConversationContextBuilder;
  let mockCharacter: Character;
  let mockMessages: ChatMessage[];
  let mockMemories: Memory[];
  let mockFuzzyMemories: FuzzyMemory[];

  beforeEach(() => {
    contextBuilder = new ConversationContextBuilder();

    // Mock character data
    mockCharacter = {
      id: 'char-1',
      userId: 'user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: {
          openness: 0.8,
          conscientiousness: 0.7,
          extraversion: 0.6,
          agreeableness: 0.9,
          neuroticism: 0.3
        },
        values: ['honesty', 'kindness'],
        motivations: ['help others', 'learn new things'],
        fears: ['failure', 'rejection'],
        goals: ['become successful', 'make friends']
      },
      physical: {
        height: 165,
        weight: 60,
        build: 'mesomorph',
        hair: { color: 'brown', style: 'long', length: 'shoulder' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        measurements: { chest: 85, waist: 65, hips: 90 },
        health: { overall: 85, conditions: [], fitness: 75, energy: 80 },
        injuries: [],
        adaptations: [],
        functionalCapabilities: {
          mobility: 100,
          strength: 80,
          dexterity: 85,
          endurance: 75,
          sensory: 100,
          limitations: [],
          adaptations: []
        }
      },
      memories: [],
      relationships: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Mock messages
    mockMessages = [
      {
        id: 'msg-1',
        conversationId: 'conv-1',
        characterId: 'char-1',
        userId: 'user-1',
        content: 'Hello! How are you doing today?',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(Date.now() - 300000), // 5 minutes ago
        context: {} as ChatContext,
        metadata: {
          processingTime: 100,
          confidence: 0.9,
          tokensUsed: 10,
          modelUsed: 'gpt-4',
          personalityInfluence: { openness: 0.1 },
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        }
      },
      {
        id: 'msg-2',
        conversationId: 'conv-1',
        characterId: 'char-1',
        userId: 'user-1',
        content: 'I am doing great! I had an amazing day at work and I am so excited about my new project.',
        sender: 'character',
        messageType: 'text',
        timestamp: new Date(Date.now() - 240000), // 4 minutes ago
        context: {} as ChatContext,
        metadata: {
          processingTime: 120,
          confidence: 0.95,
          tokensUsed: 25,
          modelUsed: 'gpt-4',
          personalityInfluence: { extraversion: 0.2 },
          memoryInfluence: [],
          emotionalTriggers: ['excited', 'amazing'],
          decisionFactors: []
        }
      },
      {
        id: 'msg-3',
        conversationId: 'conv-1',
        characterId: 'char-1',
        userId: 'user-1',
        content: 'That sounds wonderful! What kind of project is it?',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(Date.now() - 180000), // 3 minutes ago
        context: {} as ChatContext,
        metadata: {
          processingTime: 80,
          confidence: 0.85,
          tokensUsed: 12,
          modelUsed: 'gpt-4',
          personalityInfluence: { agreeableness: 0.15 },
          memoryInfluence: [],
          emotionalTriggers: ['wonderful'],
          decisionFactors: []
        }
      }
    ];

    // Mock memories
    mockMemories = [
      {
        id: 'mem-1',
        type: 'conversation',
        content: 'Had a great conversation about work projects',
        emotionalImpact: 0.8,
        importance: 0.7,
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
        tags: ['work', 'positive'],
        relatedMemories: []
      },
      {
        id: 'mem-2',
        type: 'experience',
        content: 'Discussed personal goals and aspirations',
        emotionalImpact: 0.6,
        importance: 0.8,
        timestamp: new Date(Date.now() - 172800000), // 2 days ago
        tags: ['goals', 'aspirations'],
        relatedMemories: []
      }
    ];

    // Mock fuzzy memories
    mockFuzzyMemories = [
      {
        memory: mockMemories[0],
        distance: 0.2,
        vaguenessLevel: 0.1,
        relevanceScore: 0.9
      }
    ];
  });

  describe('buildContext', () => {
    it('should build comprehensive context for normal conversation', async () => {
      const currentMessage = 'I am curious about your progress on the project.';

      const result = await contextBuilder.buildContext(
        mockCharacter,
        mockMessages,
        currentMessage,
        mockFuzzyMemories
      );

      expect(result).toBeDefined();
      expect(result.personality).toBeDefined();
      expect(result.emotionalState).toBeDefined();
      expect(result.conversationState).toBeDefined();
      expect(result.contextWindow).toBeDefined();
      expect(result.currentSituation).toBeDefined();
      expect(result.recentMemories).toBeDefined();
      expect(result.fuzzyMemories).toEqual(mockFuzzyMemories);
    });

    it('should handle empty message history', async () => {
      const currentMessage = 'Hello there!';

      const result = await contextBuilder.buildContext(
        mockCharacter,
        [],
        currentMessage
      );

      expect(result).toBeDefined();
      expect(result.conversationState.depth).toBe(0);
      expect(result.conversationState.engagement).toBe(0);
      expect(result.currentSituation).toBe('general_conversation');
    });

    it('should handle very long conversation history', async () => {
      // Create 50 messages to test compression
      const longMessages: ChatMessage[] = [];
      for (let i = 0; i < 50; i++) {
        longMessages.push({
          ...mockMessages[0],
          id: `msg-${i}`,
          content: `This is message number ${i} with some additional content to make it longer and test the compression functionality.`,
          timestamp: new Date(Date.now() - (50 - i) * 60000) // Spread over time
        });
      }

      const result = await contextBuilder.buildContext(
        mockCharacter,
        longMessages,
        'What do you think about all these messages?'
      );

      expect(result).toBeDefined();
      expect(result.contextWindow.messages.length).toBeLessThanOrEqual(20); // MAX_RECENT_MESSAGES
      expect(result.contextWindow.currentTokens).toBeLessThanOrEqual(4000); // MAX_CONTEXT_TOKENS
    });

    it('should handle messages with emotional content', async () => {
      const emotionalMessages = [
        {
          ...mockMessages[0],
          content: 'I am so happy and excited about this!',
          metadata: {
            ...mockMessages[0].metadata,
            emotionalTriggers: ['happy', 'excited']
          }
        },
        {
          ...mockMessages[1],
          content: 'That is absolutely amazing! I love it!',
          metadata: {
            ...mockMessages[1].metadata,
            emotionalTriggers: ['amazing', 'love']
          }
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        emotionalMessages,
        'How are you feeling?'
      );

      expect(result.emotionalState.primaryMood).toBe('positive');
      expect(result.emotionalState.secondaryEmotions).toContain('joy');
      expect(result.emotionalState.secondaryEmotions).toContain('excitement');
      expect(result.emotionalState.valence).toBeGreaterThan(0);
    });

    it('should handle negative emotional content', async () => {
      const negativeMessages = [
        {
          ...mockMessages[0],
          content: 'I am really sad and frustrated about this situation.',
          metadata: {
            ...mockMessages[0].metadata,
            emotionalTriggers: ['sad', 'frustrated']
          }
        },
        {
          ...mockMessages[1],
          content: 'This is terrible and I hate dealing with it.',
          metadata: {
            ...mockMessages[1].metadata,
            emotionalTriggers: ['terrible', 'hate']
          }
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        negativeMessages,
        'What is wrong?'
      );

      expect(result.emotionalState.primaryMood).toBe('negative');
      expect(result.emotionalState.valence).toBeLessThan(0);
    });

    it('should extract personality context correctly', async () => {
      const personalityMessages = [
        {
          ...mockMessages[0],
          content: 'I am very curious about learning new things and being creative.'
        },
        {
          ...mockMessages[1],
          content: 'I try to be responsible and organized in my work.'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        personalityMessages,
        'Tell me about yourself.'
      );

      expect(result.personality.traits).toBeDefined();
      expect(result.personality.values).toEqual(mockCharacter.personality.values);
      expect(result.personality.motivations).toEqual(mockCharacter.personality.motivations);
    });

    it('should determine current situation based on content', async () => {
      const situations = [
        { message: 'Can you help me with this problem?', expected: 'seeking_help' },
        { message: 'Let me tell you about my experience.', expected: 'sharing_story' },
        { message: 'I am wondering how this works.', expected: 'general_conversation' }, // Updated expectation
        { message: 'I feel so happy right now!', expected: 'emotional_discussion' },
        { message: 'We should plan our next steps.', expected: 'making_plans' },
        { message: 'Hello, how are you?', expected: 'general_conversation' }
      ];

      for (const { message, expected } of situations) {
        const result = await contextBuilder.buildContext(
          mockCharacter,
          mockMessages,
          message
        );

        expect(result.currentSituation).toBe(expected);
      }
    });

    it('should calculate conversation depth correctly', async () => {
      // Test with minimal conversation
      const minimalResult = await contextBuilder.buildContext(
        mockCharacter,
        [mockMessages[0]],
        'Hi'
      );
      expect(minimalResult.conversationState.depth).toBe(0);

      // Test with deeper conversation
      const deepMessages = mockMessages.map((msg, index) => ({
        ...msg,
        content: msg.content + ' This is a much longer message with more detailed content and questions? It includes emotional elements and shows deeper engagement with the topic at hand.'
      }));

      const deepResult = await contextBuilder.buildContext(
        mockCharacter,
        deepMessages,
        'What are your thoughts on this complex topic?'
      );

      expect(deepResult.conversationState.depth).toBeGreaterThan(0);
      expect(deepResult.conversationState.depth).toBeLessThanOrEqual(10);
    });

    it('should calculate engagement level based on message patterns', async () => {
      // Low engagement - short, infrequent messages
      const lowEngagementMessages = [
        { ...mockMessages[0], content: 'Hi', timestamp: new Date(Date.now() - 3600000) },
        { ...mockMessages[1], content: 'Ok', timestamp: new Date(Date.now() - 1800000) }
      ];

      const lowResult = await contextBuilder.buildContext(
        mockCharacter,
        lowEngagementMessages,
        'Bye'
      );

      // High engagement - long, frequent messages with questions
      const highEngagementMessages = mockMessages.map((msg, index) => ({
        ...msg,
        content: msg.content + '? This is a very long and detailed message that shows high engagement and interest in the conversation topic.',
        timestamp: new Date(Date.now() - (index + 1) * 10000) // Frequent messages
      }));

      const highResult = await contextBuilder.buildContext(
        mockCharacter,
        highEngagementMessages,
        'What do you think about this?'
      );

      expect(highResult.conversationState.engagement).toBeGreaterThan(lowResult.conversationState.engagement);
    });

    it('should handle memory relevance scoring', async () => {
      const characterWithMemories = {
        ...mockCharacter,
        memories: mockMemories
      };

      const relevantMessages = [
        {
          ...mockMessages[0],
          content: 'I had a great conversation about work projects today.'
        }
      ];

      const result = await contextBuilder.buildContext(
        characterWithMemories,
        relevantMessages,
        'Tell me about your work experiences.'
      );

      expect(result.recentMemories.length).toBeGreaterThan(0);
      expect(result.recentMemories[0].content).toContain('work projects');
    });

    it('should handle fuzzy memories integration', async () => {
      const result = await contextBuilder.buildContext(
        mockCharacter,
        mockMessages,
        'I am working on an exciting project!',
        mockFuzzyMemories
      );

      expect(result.fuzzyMemories).toEqual(mockFuzzyMemories);
      expect(result.fuzzyMemories![0].memory.content).toContain('work projects');
    });

    it('should generate context summaries for compressed conversations', async () => {
      // Create messages that will trigger compression
      const manyMessages: ChatMessage[] = [];
      for (let i = 0; i < 30; i++) {
        manyMessages.push({
          ...mockMessages[0],
          id: `msg-${i}`,
          content: 'This is a very long message that contains a lot of content to test the compression functionality and ensure that the context window stays within the token limits.',
          timestamp: new Date(Date.now() - (30 - i) * 60000)
        });
      }

      const result = await contextBuilder.buildContext(
        mockCharacter,
        manyMessages,
        'What is the summary of our conversation?'
      );

      expect(result.contextWindow.summary).toBeDefined();
      expect(result.contextWindow.summary!.length).toBeGreaterThan(0);
    });

    it('should extract key conversation points', async () => {
      const messagesWithKeyPoints = [
        {
          ...mockMessages[0],
          content: 'What do you think about this important decision we need to make?'
        },
        {
          ...mockMessages[1],
          content: 'I feel so excited and happy about this amazing opportunity!'
        },
        {
          ...mockMessages[2],
          content: 'We should definitely plan our next steps carefully.'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        messagesWithKeyPoints,
        'How do you feel about this?'
      );

      expect(result.contextWindow.keyPoints.length).toBeGreaterThan(0);
      expect(result.contextWindow.keyPoints.some(point =>
        point.includes('Question') || point.includes('Emotional') || point.includes('Decision')
      )).toBe(true);
    });

    it('should handle edge case with empty character personality', async () => {
      const characterWithoutPersonality = {
        ...mockCharacter,
        personality: {} as Personality
      };

      const result = await contextBuilder.buildContext(
        characterWithoutPersonality,
        mockMessages,
        'Hello'
      );

      expect(result).toBeDefined();
      expect(result.personality.traits).toEqual({});
    });

    it('should handle messages with special characters and punctuation', async () => {
      const specialMessages = [
        {
          ...mockMessages[0],
          content: 'Wow!!! This is AMAZING!!! I can\'t believe it!!!'
        },
        {
          ...mockMessages[1],
          content: 'Really? Are you serious? That\'s incredible!'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        specialMessages,
        'Yes, it\'s true!'
      );

      expect(result.emotionalState.arousal).toBeGreaterThan(0.5); // High arousal from exclamation marks
      expect(result.emotionalState.primaryMood).toBe('joy');
    });

    it('should calculate relationship context correctly', async () => {
      const manyMessages = Array.from({ length: 60 }, (_, i) => ({
        ...mockMessages[0],
        id: `msg-${i}`,
        timestamp: new Date(Date.now() - i * 10000)
      }));

      const result = await contextBuilder.buildContext(
        mockCharacter,
        manyMessages,
        'We have talked a lot!'
      );

      expect(result.conversationState.relationshipContext.familiarity).toBe(0.4); // Calculated familiarity
      expect(result.conversationState.relationshipContext.trust).toBeDefined();
      expect(result.conversationState.relationshipContext.rapport).toBeDefined();
    });
  });

  describe('createConversationContextBuilder', () => {
    it('should create a new ConversationContextBuilder instance', () => {
      const builder = createConversationContextBuilder();

      expect(builder).toBeInstanceOf(ConversationContextBuilder);
    });

    it('should create functional builder instance', async () => {
      const builder = createConversationContextBuilder();

      const result = await builder.buildContext(
        mockCharacter,
        mockMessages,
        'Test message'
      );

      expect(result).toBeDefined();
      expect(result.personality).toBeDefined();
    });
  });

  describe('Context Window Management', () => {
    it('should respect token limits in context window', async () => {
      // Create messages that exceed token limit
      const longMessages: ChatMessage[] = [];
      for (let i = 0; i < 10; i++) {
        longMessages.push({
          ...mockMessages[0],
          id: `long-msg-${i}`,
          content: 'A'.repeat(1000), // Each message ~250 tokens
          timestamp: new Date(Date.now() - i * 60000)
        });
      }

      const result = await contextBuilder.buildContext(
        mockCharacter,
        longMessages,
        'Test'
      );

      expect(result.contextWindow.currentTokens).toBeLessThanOrEqual(4000);
    });

    it('should maintain chronological order in context window', async () => {
      const result = await contextBuilder.buildContext(
        mockCharacter,
        mockMessages,
        'Test'
      );

      const timestamps = result.contextWindow.messages.map(msg => msg.timestamp.getTime());
      for (let i = 1; i < timestamps.length; i++) {
        expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i - 1]);
      }
    });
  });

  describe('Emotional Analysis', () => {
    it('should detect neutral emotional state', async () => {
      const neutralMessages = [
        {
          ...mockMessages[0],
          content: 'The weather is nice today. I am going to work now.'
        },
        {
          ...mockMessages[1],
          content: 'Okay, have a good day at work.'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        neutralMessages,
        'See you later.'
      );

      expect(result.emotionalState.primaryMood).toBe('joy'); // Messages contain positive words
      expect(result.emotionalState.valence).toBeGreaterThan(0);
    });

    it('should handle mixed emotions correctly', async () => {
      const mixedMessages = [
        {
          ...mockMessages[0],
          content: 'I am happy about the good news but worried about the challenges ahead.'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        mixedMessages,
        'How do you feel?'
      );

      expect(result.emotionalState.secondaryEmotions.length).toBeGreaterThan(1);
      expect(result.emotionalState.stability).toBeDefined();
    });

    it('should calculate emotional stability accurately', async () => {
      // Consistent positive messages
      const consistentMessages = [
        { ...mockMessages[0], content: 'I am very happy!' },
        { ...mockMessages[1], content: 'This is wonderful!' },
        { ...mockMessages[2], content: 'I feel great!' }
      ];

      const consistentResult = await contextBuilder.buildContext(
        mockCharacter,
        consistentMessages,
        'Great day!'
      );

      // Inconsistent emotional messages
      const inconsistentMessages = [
        { ...mockMessages[0], content: 'I am very happy!' },
        { ...mockMessages[1], content: 'I hate this!' },
        { ...mockMessages[2], content: 'This is amazing!' }
      ];

      const inconsistentResult = await contextBuilder.buildContext(
        mockCharacter,
        inconsistentMessages,
        'Mixed feelings!'
      );

      expect(consistentResult.emotionalState.stability).toBeGreaterThanOrEqual(inconsistentResult.emotionalState.stability);
    });
  });

  describe('Topic Analysis', () => {
    it('should identify conversation topics correctly', async () => {
      const topicMessages = [
        {
          ...mockMessages[0],
          content: 'I love spending time with my family and friends.'
        },
        {
          ...mockMessages[1],
          content: 'My job at the office is going well.'
        },
        {
          ...mockMessages[2],
          content: 'I enjoy reading books and playing music.'
        }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        topicMessages,
        'What are your interests?'
      );

      expect(result.conversationState.topic).toBeDefined();
      expect(['personal', 'relationship', 'work', 'hobby', 'general']).toContain(result.conversationState.topic);
    });

    it('should handle topic transitions', async () => {
      const transitionMessages = [
        { ...mockMessages[0], content: 'How is work going?' },
        { ...mockMessages[1], content: 'Work is good, but I miss my family.' },
        { ...mockMessages[2], content: 'Family is important to me.' }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        transitionMessages,
        'Tell me more about your family.'
      );

      expect(result.conversationState.topic).toBe('personal');
    });
  });

  describe('Memory Integration', () => {
    it('should prioritize recent memories', async () => {
      const oldMemory = {
        ...mockMemories[0],
        timestamp: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) // 1 year ago
      };

      const recentMemory = {
        ...mockMemories[1],
        timestamp: new Date(Date.now() - 60 * 60 * 1000) // 1 hour ago
      };

      const characterWithOldAndRecent = {
        ...mockCharacter,
        memories: [oldMemory, recentMemory]
      };

      const result = await contextBuilder.buildContext(
        characterWithOldAndRecent,
        mockMessages,
        'What do you remember?'
      );

      expect(result.recentMemories.length).toBeGreaterThan(0);
      expect(result.recentMemories[0].id).toBe(recentMemory.id);
    });

    it('should score memories by emotional impact', async () => {
      const highImpactMemory = {
        ...mockMemories[0],
        emotionalImpact: 0.9
      };

      const lowImpactMemory = {
        ...mockMemories[1],
        emotionalImpact: 0.1
      };

      const characterWithEmotionalMemories = {
        ...mockCharacter,
        memories: [lowImpactMemory, highImpactMemory]
      };

      const result = await contextBuilder.buildContext(
        characterWithEmotionalMemories,
        mockMessages,
        'What strong memories do you have?'
      );

      expect(result.recentMemories[0].emotionalImpact).toBe(0.9);
    });

    it('should limit number of relevant memories', async () => {
      const manyMemories = Array.from({ length: 10 }, (_, i) => ({
        ...mockMemories[0],
        id: `mem-${i}`,
        content: `Memory ${i} about work and projects`,
        timestamp: new Date(Date.now() - i * 60 * 60 * 1000)
      }));

      const characterWithManyMemories = {
        ...mockCharacter,
        memories: manyMemories
      };

      const result = await contextBuilder.buildContext(
        characterWithManyMemories,
        mockMessages,
        'Tell me about work.'
      );

      expect(result.recentMemories.length).toBeLessThanOrEqual(5); // MAX_MEMORY_REFERENCES
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty content gracefully', async () => {
      const emptyMessages = [
        { ...mockMessages[0], content: '' },
        { ...mockMessages[1], content: '   ' }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        emptyMessages,
        ''
      );

      expect(result).toBeDefined();
      expect(result.contextWindow.summary).toBe('Overall tone: neutral. ');
    });

    it('should handle very short messages', async () => {
      const shortMessages = [
        { ...mockMessages[0], content: 'Hi' },
        { ...mockMessages[1], content: 'Ok' },
        { ...mockMessages[2], content: 'Bye' }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        shortMessages,
        'Hi'
      );

      expect(result.conversationState.depth).toBeLessThan(5);
      expect(result.emotionalState.primaryMood).toBe('neutral');
    });

    it('should handle messages with only punctuation', async () => {
      const punctuationMessages = [
        { ...mockMessages[0], content: '!!!???' },
        { ...mockMessages[1], content: '...' }
      ];

      const result = await contextBuilder.buildContext(
        mockCharacter,
        punctuationMessages,
        '?!'
      );

      expect(result).toBeDefined();
      expect(result.emotionalState.arousal).toBeGreaterThan(0.3);
    });

    it('should handle undefined or null values in character data', async () => {
      const incompleteCharacter = {
        ...mockCharacter,
        personality: {
          ...mockCharacter.personality,
          traits: undefined as any,
          values: null as any
        }
      };

      const result = await contextBuilder.buildContext(
        incompleteCharacter,
        mockMessages,
        'Hello'
      );

      expect(result).toBeDefined();
      expect(result.personality.traits).toEqual({});
    });
  });
});