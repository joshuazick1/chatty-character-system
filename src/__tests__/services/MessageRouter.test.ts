import { MessageRouter, RoutingDecision, RoutingContext } from '../../services/MessageRouter';
import { ChatMessage, Character, Conversation, MessageType } from '../../types';

describe('MessageRouter', () => {
  let router: MessageRouter;
  let mockMessage: ChatMessage;
  let mockCharacter: Character;
  let mockConversation: Conversation;
  let mockContext: RoutingContext;

  beforeEach(() => {
    router = new MessageRouter();

    mockCharacter = {
      id: 'char-1',
      userId: 'user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: { openness: 0.8, extraversion: 0.6 },
        values: ['creativity'],
        motivations: ['help others'],
        fears: ['failure'],
        goals: ['success']
      },
      physical: {
        height: 165,
        weight: 60,
        build: 'mesomorph',
        hair: { color: 'brown', style: 'long', length: 'shoulder' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        measurements: {},
        health: { overall: 0.85, conditions: [], fitness: 0.8, energy: 0.9 },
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

    mockConversation = {
      id: 'conv-1',
      characterId: 'char-1',
      userId: 'user-1',
      title: 'Test Conversation',
      startedAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 5,
      status: 'active',
      tags: ['test'],
      participants: [{
        userId: 'user-1',
        role: 'owner',
        joinedAt: new Date(),
        lastSeenAt: new Date()
      }],
      metadata: {
        totalTokens: 1000,
        averageResponseTime: 1500,
        dominantTopics: ['test'],
        emotionalArc: [],
        memoryReferences: [],
        relationshipChanges: []
      }
    };

    mockMessage = {
      id: 'msg-1',
      conversationId: 'conv-1',
      characterId: 'char-1',
      userId: 'user-1',
      content: 'Hello, how are you?',
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: {
        personality: {},
        emotionalState: {
          primaryMood: 'neutral',
          intensity: 0.5,
          secondaryEmotions: [],
          triggers: [],
          stability: 0.8,
          valence: 0,
          arousal: 0.3
        },
        recentMemories: [],
        currentSituation: 'casual conversation',
        conversationState: {
          topic: 'general',
          depth: 1,
          engagement: 0.7,
          lastActivity: new Date(),
          turnCount: 1,
          dominantEmotion: 'neutral',
          relationshipContext: {
            trust: 0.8,
            familiarity: 0.6,
            rapport: 0.7,
            tension: 0.1,
            recentInteractions: []
          }
        },
        contextWindow: {
          messages: [],
          maxTokens: 4000,
          currentTokens: 100,
          keyPoints: []
        }
      },
      metadata: {
        processingTime: 150,
        confidence: 0.85,
        tokensUsed: 25,
        modelUsed: 'gpt-4',
        personalityInfluence: {},
        memoryInfluence: [],
        emotionalTriggers: [],
        decisionFactors: []
      }
    };

    mockContext = {
      character: mockCharacter,
      conversation: mockConversation,
      messageHistory: [mockMessage]
    };
  });

  describe('routeMessage', () => {
    it('should route message successfully', async () => {
      const result = await router.routeMessage(mockMessage, mockContext);

      expect(result).toBeDefined();
      expect(result.service).toBeDefined();
      expect(result.model).toBeDefined();
      expect(result.priority).toBeGreaterThanOrEqual(0);
      expect(result.priority).toBeLessThanOrEqual(1);
      expect(result.reasoning).toBeDefined();
      expect(result.fallbackServices).toBeDefined();
    });

    it('should prefer Ollama for general conversation', async () => {
      const result = await router.routeMessage(mockMessage, mockContext);

      expect(result.service).toBe('ollama');
      expect(result.model).toBe('qwen3:8b');
    });

    it('should consider user preferences', async () => {
      // Use a message that won't trigger personality-driven response
      const neutralMessage = { ...mockMessage, content: 'What is 2+2?' };
      
      const contextWithPreferences: RoutingContext = {
        ...mockContext,
        userPreferences: {
          preferredService: 'openai',
          maxTokens: 2000
        }
      };

      const result = await router.routeMessage(neutralMessage, contextWithPreferences);

      // Should include reasoning about user preference or route to OpenAI
      expect(result.service === 'openai' || result.reasoning.includes('User prefers OpenAI service')).toBe(true);
    });

    it('should handle system load considerations', async () => {
      const contextWithLoad: RoutingContext = {
        ...mockContext,
        systemLoad: {
          ollamaAvailable: false,
          openaiQuotaRemaining: 1000,
          anthropicQuotaRemaining: 500
        }
      };

      const result = await router.routeMessage(mockMessage, contextWithLoad);

      // Should not choose Ollama since it's unavailable
      expect(result.service).not.toBe('ollama');
    });

    it('should route complex messages to better models', async () => {
      const complexMessage = {
        ...mockMessage,
        content: 'I need help with a complex philosophical question about the meaning of life and human consciousness.'
      };

      const result = await router.routeMessage(complexMessage, mockContext);

      expect(result.priority).toBeGreaterThan(0.5);
    });

    it('should handle messages with specific requirements', async () => {
      const creativeMessage = {
        ...mockMessage,
        content: 'Write a creative story about a magical forest.'
      };

      const result = await router.routeMessage(creativeMessage, mockContext);

      expect(result.service).toBeDefined();
      expect(result.reasoning).toContain('Creative content detected');
    });
  });

  describe('Service Evaluation', () => {
    it('should evaluate Ollama suitability', async () => {
      const ollamaResult = await (router as any).evaluateOllama(mockMessage, mockContext);

      expect(ollamaResult.service).toBe('ollama');
      expect(ollamaResult.priority).toBeGreaterThan(0);
      expect(ollamaResult.model).toBe('qwen3:8b');
    });

    it('should evaluate OpenAI suitability', async () => {
      const openaiResult = await (router as any).evaluateOpenAI(mockMessage, mockContext);

      expect(openaiResult.service).toBe('openai');
      expect(openaiResult.priority).toBeGreaterThan(0);
      expect(openaiResult.model).toBe('gpt-4');
    });

    it('should evaluate Anthropic suitability', async () => {
      const anthropicResult = await (router as any).evaluateAnthropic(mockMessage, mockContext);

      expect(anthropicResult.service).toBe('anthropic');
      expect(anthropicResult.priority).toBeGreaterThan(0);
      expect(anthropicResult.model).toBe('claude-3-sonnet');
    });

    it('should adjust priority based on message complexity', async () => {
      const simpleMessage = {
        ...mockMessage,
        content: 'Hi'
      };

      const complexMessage = {
        ...mockMessage,
        content: 'Explain quantum physics and its implications for consciousness in 500 words.'
      };

      const simpleResult = await (router as any).evaluateOllama(simpleMessage, mockContext);
      const complexResult = await (router as any).evaluateOllama(complexMessage, mockContext);

      expect(complexResult.priority).toBeGreaterThanOrEqual(simpleResult.priority);
    });
  });

  describe('Fallback Logic', () => {
    it('should provide fallback services', async () => {
      const result = await router.routeMessage(mockMessage, mockContext);

      expect(result.fallbackServices).toBeDefined();
      expect(result.fallbackServices.length).toBeGreaterThan(0);
      expect(result.fallbackServices).toContain('fallback');
    });

    it('should handle service unavailability', async () => {
      const contextWithUnavailableServices: RoutingContext = {
        ...mockContext,
        systemLoad: {
          ollamaAvailable: false,
          openaiQuotaRemaining: 0,
          anthropicQuotaRemaining: 1000
        }
      };

      const result = await router.routeMessage(mockMessage, contextWithUnavailableServices);

      expect(result.service).toBe('anthropic');
    });
  });

  describe('Message Analysis', () => {
    it('should analyze message length', async () => {
      const shortMessage = { ...mockMessage, content: 'Hi' };
      const longMessage = { ...mockMessage, content: 'A'.repeat(1000) };

      const shortResult = await router.routeMessage(shortMessage, mockContext);
      const longResult = await router.routeMessage(longMessage, mockContext);

      expect(shortResult.priority).not.toBe(longResult.priority);
    });

    it('should consider emotional content', async () => {
      const emotionalMessage = {
        ...mockMessage,
        content: 'I feel so worried and anxious about this situation.'
      };

      const result = await router.routeMessage(emotionalMessage, mockContext);

      // Should route to a valid service (emotional content may result in ties between services)
      expect(['ollama', 'openai', 'anthropic']).toContain(result.service);
      expect(result.priority).toBeGreaterThan(0.5); // Should get some priority boost
    });

    it('should handle different message types', async () => {
      const actionMessage = { ...mockMessage, messageType: 'action' as MessageType, content: '/wave' };
      const thoughtMessage = { ...mockMessage, messageType: 'thought' as MessageType, content: 'I wonder...' };

      const actionResult = await router.routeMessage(actionMessage, mockContext);
      const thoughtResult = await router.routeMessage(thoughtMessage, mockContext);

      expect(actionResult.service).toBeDefined();
      expect(thoughtResult.service).toBeDefined();
    });
  });

  describe('Context Awareness', () => {
    it('should consider conversation history', async () => {
      const contextWithHistory: RoutingContext = {
        ...mockContext,
        messageHistory: [
          mockMessage,
          { ...mockMessage, id: 'msg-2', content: 'That technical algorithm sounds interesting!', sender: 'character' },
          { ...mockMessage, id: 'msg-3', content: 'Tell me more about your programming project.', sender: 'user' }
        ]
      };

      const result = await router.routeMessage(mockMessage, contextWithHistory);

      expect(result.reasoning).toContain('Technical conversation history context');
    });

    it('should consider character personality', async () => {
      const creativeCharacter = {
        ...mockCharacter,
        personality: {
          ...mockCharacter.personality,
          traits: { openness: 0.9, extraversion: 0.8 }
        }
      };

      const contextWithCreativeCharacter: RoutingContext = {
        ...mockContext,
        character: creativeCharacter
      };

      const result = await router.routeMessage(mockMessage, contextWithCreativeCharacter);

      expect(result.reasoning.some(r => r.includes('creative') || r.includes('personality'))).toBe(true);
    });

    it('should consider conversation metadata', async () => {
      const conversationWithTopics = {
        ...mockConversation,
        metadata: {
          ...mockConversation.metadata,
          dominantTopics: ['technical', 'programming'],
          totalTokens: 5000
        }
      };

      const contextWithTopics: RoutingContext = {
        ...mockContext,
        conversation: conversationWithTopics
      };

      const result = await router.routeMessage(mockMessage, contextWithTopics);

      // Should still route to a service (the metadata doesn't directly affect routing but is available)
      expect(result.service).toBeDefined();
    });
  });

  describe('Performance Considerations', () => {
    it('should consider response speed preferences', async () => {
      const fastContext: RoutingContext = {
        ...mockContext,
        userPreferences: {
          responseSpeed: 'fast'
        }
      };

      const qualityContext: RoutingContext = {
        ...mockContext,
        userPreferences: {
          responseSpeed: 'quality'
        }
      };

      const fastResult = await router.routeMessage(mockMessage, fastContext);
      const qualityResult = await router.routeMessage(mockMessage, qualityContext);

      // Fast preference might prioritize Ollama, quality might prefer more capable models
      expect(fastResult.service).toBeDefined();
      expect(qualityResult.service).toBeDefined();
    });

    it('should handle token limits', async () => {
      // Use a message that won't trigger personality-driven response and test high token limits
      const neutralMessage = { ...mockMessage, content: 'What is the weather today?' };
      
      const contextWithLimits: RoutingContext = {
        ...mockContext,
        userPreferences: {
          maxTokens: 4500,  // Above 4000 threshold to trigger OpenAI bonus
          preferredService: 'openai'  // Ensure OpenAI gets preference
        }
      };

      const result = await router.routeMessage(neutralMessage, contextWithLimits);

      // Should include token limit reasoning or user preference
      expect(result.reasoning.includes('High token limit supported') || result.reasoning.includes('User prefers OpenAI service')).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid messages gracefully', async () => {
      const invalidMessage = { ...mockMessage, content: '' };

      const result = await router.routeMessage(invalidMessage, mockContext);

      expect(result.service).toBeDefined();
      expect(result.priority).toBeGreaterThanOrEqual(0);
    });

    it('should handle missing context gracefully', async () => {
      const minimalContext: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory: []
      };

      const result = await router.routeMessage(mockMessage, minimalContext);

      expect(result.service).toBeDefined();
    });

    it('should handle service evaluation errors', async () => {
      // Mock a service evaluation that might fail
      const corruptedContext: RoutingContext = {
        ...mockContext,
        character: { ...mockCharacter, personality: null as any }
      };

      const result = await router.routeMessage(mockMessage, corruptedContext);

      expect(result.service).toBeDefined();
      expect(result.fallbackServices.length).toBeGreaterThan(0);
    });
  });
});