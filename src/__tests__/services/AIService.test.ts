// @ts-nocheck
import axios from 'axios';
import { AIService, AIRequest, AIResponse } from '../../services/AIService';
import { Character, ChatMessage, ChatContext, MessageMetadata } from '../../types';
import { ConversationContextBuilder } from '../../services/ConversationContextBuilder';

// Mock axios
jest.mock('axios');
const mockedAxios = jest.mocked(axios);

// Mock ConversationContextBuilder
jest.mock('../../services/ConversationContextBuilder');
const MockedConversationContextBuilder = ConversationContextBuilder as jest.MockedClass<typeof ConversationContextBuilder>;

describe('AIService', () => {
  let aiService: AIService;
  let mockContextBuilder: jest.Mocked<ConversationContextBuilder>;

  // Mock data
  const mockCharacter: Character = {
    id: 'char-1',
    userId: 'user-1',
    name: 'Alice',
    age: 28,
    gender: 'female',
    personality: {
      traits: { openness: 0.8, extraversion: 0.6, conscientiousness: 0.7 },
      values: ['honesty', 'kindness'],
      motivations: ['helping others', 'learning new things'],
      fears: ['being alone', 'failure'],
      goals: ['career success', 'meaningful relationships']
    },
    physical: {
      height: 165,
      weight: 60,
      build: 'mesomorph',
      hair: { color: 'brown', style: 'long', length: 'shoulder-length' },
      eyes: { color: 'blue', shape: 'round' },
      skin: { tone: 'fair', type: 'normal' },
      measurements: {},
      health: { overall: 85, conditions: [], fitness: 80, energy: 90 },
      injuries: [],
      adaptations: [],
      functionalCapabilities: {
        mobility: 100,
        strength: 85,
        dexterity: 90,
        endurance: 80,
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

  const mockChatMessage: ChatMessage = {
    id: 'msg-1',
    conversationId: 'conv-1',
    characterId: 'char-1',
    userId: 'user-1',
    content: 'Hello Alice!',
    sender: 'user',
    messageType: 'text',
    timestamp: new Date(),
    context: {} as ChatContext,
    metadata: {} as MessageMetadata
  };

  const mockChatContext: ChatContext = {
    personality: { traits: { openness: 0.8 } },
    emotionalState: {
      primaryMood: 'happy',
      intensity: 0.7,
      secondaryEmotions: [],
      triggers: [],
      stability: 0.8,
      valence: 0.6,
      arousal: 0.5
    },
    recentMemories: [],
    currentSituation: 'casual conversation',
    conversationState: {
      topic: 'greeting',
      depth: 1,
      engagement: 0.8,
      lastActivity: new Date(),
      turnCount: 1,
      dominantEmotion: 'positive',
      relationshipContext: {
        trust: 0.8,
        familiarity: 0.6,
        rapport: 0.7,
        tension: 0.1,
        recentInteractions: []
      }
    },
    fuzzyMemories: [],
    contextWindow: {
      messages: [mockChatMessage],
      maxTokens: 4000,
      currentTokens: 100,
      keyPoints: ['Greeting exchange']
    }
  };

  const createMockAxiosResponse = (data: any) => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { url: 'http://test-url/api/generate' }
  });

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Setup ConversationContextBuilder mock
    mockContextBuilder = {
      buildContext: jest.fn().mockResolvedValue(mockChatContext)
    } as any;

    MockedConversationContextBuilder.mockImplementation(() => mockContextBuilder);

    // Create AIService instance
    aiService = new AIService('http://test-url', 'test-model');
  });

  describe('constructor', () => {
    it('should initialize with provided parameters', () => {
      const customBaseUrl = 'http://custom-url';
      const customModel = 'custom-model';
      const service = new AIService(customBaseUrl, customModel);

      expect(service).toBeDefined();
    });

    it('should use environment variables as defaults', () => {
      process.env.OLLAMA_BASE_URL = 'http://env-url';
      process.env.AI_MODEL = 'env-model';

      const service = new AIService();

      expect(service).toBeDefined();
    });

    it('should initialize ConversationContextBuilder', () => {
      expect(MockedConversationContextBuilder).toHaveBeenCalled();
    });
  });

  describe('generateCharacterResponse', () => {
    const mockAIResponse: AIResponse = {
      model: 'test-model',
      created_at: new Date().toISOString(),
      response: 'Hello! How are you doing today?',
      done: true,
      total_duration: 1500,
      load_duration: 200,
      prompt_eval_count: 50,
      eval_count: 30,
      eval_duration: 1300
    };

    beforeEach(() => {
      // @ts-ignore
      mockedAxios.post.mockResolvedValue({
        data: mockAIResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/generate' }
      });
    });

    it('should generate a response successfully', async () => {
      mockedAxios.post.mockResolvedValue({
        data: mockAIResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {}
      });

      const request = {
        character: mockCharacter,
        message: 'How are you?',
        context: mockChatContext,
        conversationHistory: [mockChatMessage]
      };

      const result = await aiService.generateCharacterResponse(request);

      expect(result).toBeDefined();
      expect(result.content).toBe('Hello! How are you doing today?');
      expect(result.metadata).toBeDefined();
      expect(result.metadata.modelUsed).toBe('test-model');
      expect(result.metadata.tokensUsed).toBe(80); // 50 + 30
      expect(result.context).toBe(mockChatContext);
    });

    it('should handle AI service errors', async () => {
      mockedAxios.post.mockRejectedValue(new Error('AI service unavailable'));

      const request = {
        character: mockCharacter,
        message: 'Test message',
        context: mockChatContext,
        conversationHistory: []
      };

      await expect(aiService.generateCharacterResponse(request)).rejects.toThrow('Failed to generate AI response');
    });

    it('should calculate personality influence correctly', async () => {
      const responseWithTraits = 'I am very openness and conscientiousness about this topic.';
      mockedAxios.post.mockResolvedValue(createMockAxiosResponse({
        ...mockAIResponse,
        response: responseWithTraits
      }));

      const request = {
        character: mockCharacter,
        message: 'Tell me about yourself',
        context: mockChatContext,
        conversationHistory: []
      };

      const result = await aiService.generateCharacterResponse(request);

      expect(result.metadata.personalityInfluence).toBeDefined();
      expect(result.metadata.personalityInfluence.openness).toBeGreaterThan(0);
      expect(result.metadata.personalityInfluence.conscientiousness).toBeGreaterThan(0);
    });

    it('should extract emotional triggers', async () => {
      const emotionalResponse = 'I feel so happy and excited about this!';
      mockedAxios.post.mockResolvedValue({
        data: { ...mockAIResponse, response: emotionalResponse },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/generate' } as any
      });

      const request = {
        character: mockCharacter,
        message: 'Good news!',
        context: mockChatContext,
        conversationHistory: []
      };

      const result = await aiService.generateCharacterResponse(request);

      expect(result.metadata.emotionalTriggers).toContain('happy');
      expect(result.metadata.emotionalTriggers).toContain('excited');
    });
  });

  describe('makeAIRequest', () => {
    it('should make successful API request', async () => {
      const mockResponse: AIResponse = {
        model: 'test-model',
        created_at: new Date().toISOString(),
        response: 'Test response',
        done: true
      };

      mockedAxios.post.mockResolvedValue({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/generate' } as any
      });

      const request: AIRequest = {
        model: 'test-model',
        prompt: 'Test prompt',
        options: { temperature: 0.8 }
      };

      const result = await (aiService as any).makeAIRequest(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://test-url/api/generate',
        request,
        expect.objectContaining({
          timeout: 30000,
          headers: { 'Content-Type': 'application/json' }
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should handle connection refused error', async () => {
      const error = new Error('Connection refused');
      (error as any).code = 'ECONNREFUSED';
      mockedAxios.post.mockRejectedValue(error);

      const request: AIRequest = {
        model: 'test-model',
        prompt: 'Test prompt'
      };

      await expect((aiService as any).makeAIRequest(request)).rejects.toThrow(
        'Cannot connect to AI service at http://test-url'
      );
    });

    it('should handle HTTP error responses', async () => {
      const error = {
        response: {
          status: 500,
          data: { error: 'Internal server error' }
        }
      };
      mockedAxios.post.mockRejectedValue(error);

      const request: AIRequest = {
        model: 'test-model',
        prompt: 'Test prompt'
      };

      await expect((aiService as any).makeAIRequest(request)).rejects.toThrow(
        'AI service error: 500 - Internal server error'
      );
    });
  });

  describe('buildSystemPrompt', () => {
    it('should build comprehensive system prompt', () => {
      const prompt = (aiService as any).buildSystemPrompt(mockCharacter, mockChatContext);

      expect(prompt).toContain('You are Alice, a 28-year-old female');
      expect(prompt).toContain('165cm tall and weigh 60kg');
      expect(prompt).toContain('mesomorph build');
      expect(prompt).toContain('Your hair is brown');
      expect(prompt).toContain('blue eyes');
      expect(prompt).toContain('honesty, kindness');
      expect(prompt).toContain('openness (80%), extraversion (60%), conscientiousness (70%)');
      expect(prompt).toContain('feeling happy');
      expect(prompt).toContain('Guidelines for your responses');
    });

    it('should handle missing physical attributes', () => {
      const characterWithoutPhysical = {
        ...mockCharacter,
        physical: {
          ...mockCharacter.physical,
          height: undefined,
          weight: undefined,
          build: undefined,
          hair: { color: undefined, style: undefined, length: undefined },
          eyes: { color: undefined, shape: undefined }
        }
      };

      const prompt = (aiService as any).buildSystemPrompt(characterWithoutPhysical, mockChatContext);

      expect(prompt).toContain('You are Alice, a 28-year-old female');
      expect(prompt).not.toContain('cm tall');
      expect(prompt).not.toContain('build');
    });

    it('should handle empty personality traits', () => {
      const characterWithoutTraits = {
        ...mockCharacter,
        personality: {
          ...mockCharacter.personality,
          traits: {},
          values: [],
          motivations: [],
          fears: []
        }
      };

      const prompt = (aiService as any).buildSystemPrompt(characterWithoutTraits, mockChatContext);

      expect(prompt).toContain('You are Alice, a 28-year-old female');
      expect(prompt).not.toContain('Your core values are');
      expect(prompt).not.toContain('Your personality traits include');
    });
  });

  describe('buildConversationContextFromWindow', () => {
    it('should build context from window with messages', () => {
      const contextWindow = {
        messages: [mockChatMessage],
        maxTokens: 4000,
        currentTokens: 100,
        summary: 'Previous conversation summary',
        keyPoints: ['Greeting', 'Introduction']
      };

      const currentMessage = 'How are you today?';
      const context = (aiService as any).buildConversationContextFromWindow(contextWindow, currentMessage);

      expect(context).toContain('Context Summary: Previous conversation summary');
      expect(context).toContain('User: Hello Alice!');
      expect(context).toContain('You:');
      expect(context).toContain('User: How are you today?');
    });

    it('should handle empty context window', () => {
      const contextWindow = {
        messages: [],
        maxTokens: 4000,
        currentTokens: 0
      };

      const currentMessage = 'Hello!';
      const context = (aiService as any).buildConversationContextFromWindow(contextWindow, currentMessage);

      expect(context).toContain('User: Hello!');
      expect(context).toContain('You:');
    });
  });

  describe('cleanResponse', () => {
    it('should clean AI response artifacts', () => {
      expect((aiService as any).cleanResponse('You: Hello there!')).toBe('Hello there!');
      expect((aiService as any).cleanResponse('Assistant: How can I help?')).toBe('How can I help?');
      expect((aiService as any).cleanResponse('AI: I understand.')).toBe('I understand.');
    });

    it('should add period if missing', () => {
      expect((aiService as any).cleanResponse('Hello world')).toBe('Hello world.');
      expect((aiService as any).cleanResponse('This is a test!')).toBe('This is a test!');
    });

    it('should handle empty responses', () => {
      expect((aiService as any).cleanResponse('')).toBe('');
      expect((aiService as any).cleanResponse('   ')).toBe('');
    });
  });

  describe('calculatePersonalityInfluence', () => {
    it('should calculate influence based on trait mentions', () => {
      const response = 'I am very openness and conscientiousness about this decision.';
      const influence = (aiService as any).calculatePersonalityInfluence(mockCharacter, response);

      expect(influence.openness).toBeGreaterThan(0);
      expect(influence.conscientiousness).toBeGreaterThan(0);
      expect(influence.extraversion).toBeUndefined();
    });

    it('should cap influence at 100%', () => {
      const characterWithTraits = {
        ...mockCharacter,
        personality: {
          ...mockCharacter.personality,
          traits: { openness: 0.8 }
        }
      };

      const response = 'openness '.repeat(15); // 15 mentions to trigger cap
      const influence = (aiService as any).calculatePersonalityInfluence(characterWithTraits, response);

      expect(influence.openness).toBe(1.0); // Should be capped at 1.0
    });

    it('should handle empty traits', () => {
      const characterWithoutTraits = {
        ...mockCharacter,
        personality: { ...mockCharacter.personality, traits: {} }
      };

      const response = 'Some response with traits';
      const influence = (aiService as any).calculatePersonalityInfluence(characterWithoutTraits, response);

      expect(Object.keys(influence)).toHaveLength(0);
    });
  });

  describe('extractMemoryReferences', () => {
    it('should extract memory references from response', () => {
      const contextWithMemories = {
        ...mockChatContext,
        fuzzyMemories: [
          {
            memory: {
              id: 'mem-1',
              type: 'experience',
              content: 'First day at school was amazing',
              emotionalImpact: 0.8,
              importance: 0.7,
              timestamp: new Date(),
              tags: [],
              relatedMemories: [],
              lastAccessed: new Date(),
              accessCount: 1,
              decayRate: 0.1,
              consolidationLevel: 0.8
            },
            distance: 0.2,
            vaguenessLevel: 0.1,
            relevanceScore: 0.9
          }
        ]
      };

      const response = 'First day at school was amazing and I remember it clearly.';
      const references = (aiService as any).extractMemoryReferences(response, contextWithMemories);

      expect(references).toContain('mem-1');
    });

    it('should handle no memory matches', () => {
      const response = 'Something completely unrelated';
      const references = (aiService as any).extractMemoryReferences(response, mockChatContext);

      expect(references).toHaveLength(0);
    });
  });

  describe('extractEmotionalTriggers', () => {
    it('should extract emotional words from conversation', () => {
      const userMessage = 'I feel sad about this';
      const aiResponse = 'I understand, that makes me worried too';

      const triggers = (aiService as any).extractEmotionalTriggers(userMessage, aiResponse);

      expect(triggers).toContain('sad');
      expect(triggers).toContain('worried');
    });

    it('should handle no emotional triggers', () => {
      const userMessage = 'The weather is nice';
      const aiResponse = 'Yes, it is pleasant outside';

      const triggers = (aiService as any).extractEmotionalTriggers(userMessage, aiResponse);

      expect(triggers).toHaveLength(0);
    });

    it('should be case insensitive', () => {
      const userMessage = 'I am HAPPY';
      const aiResponse = 'That makes me EXCITED';

      const triggers = (aiService as any).extractEmotionalTriggers(userMessage, aiResponse);

      expect(triggers).toContain('happy');
      expect(triggers).toContain('excited');
    });
  });

  describe('testConnection', () => {
    it('should return true for successful connection', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/tags' } as any
      });

      const result = await aiService.testConnection();

      expect(result).toBe(true);
      expect(mockedAxios.get).toHaveBeenCalledWith('http://test-url/api/tags', { timeout: 10000 });
    });

    it('should return false for failed connection', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Connection failed'));

      const result = await aiService.testConnection();

      expect(result).toBe(false);
    });
  });

  describe('getAvailableModels', () => {
    it('should return list of available models', async () => {
      const mockModelsResponse = {
        models: [
          { name: 'model1' },
          { name: 'model2' }
        ]
      };

      mockedAxios.get.mockResolvedValue({
        data: mockModelsResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/tags' } as any
      });

      const models = await aiService.getAvailableModels();

      expect(models).toEqual(['model1', 'model2']);
    });

    it('should return empty array on error', async () => {
      mockedAxios.get.mockRejectedValue(new Error('API error'));

      const models = await aiService.getAvailableModels();

      expect(models).toEqual([]);
    });

    it('should handle missing models in response', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { url: 'http://test-url/api/tags' } as any
      });

      const models = await aiService.getAvailableModels();

      expect(models).toEqual([]);
    });
  });

  describe('getContextBuilder', () => {
    it('should return the context builder instance', () => {
      const contextBuilder = aiService.getContextBuilder();

      expect(contextBuilder).toBe(mockContextBuilder);
    });
  });
});