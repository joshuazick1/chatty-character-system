import { apiClient } from './apiClient';

export interface ChatMessage {
  id: string;
  conversationId: string;
  characterId: string;
  userId: string;
  content: string;
  sender: 'user' | 'character' | 'system';
  messageType: 'text' | 'action' | 'thought' | 'memory' | 'emotion' | 'decision' | 'system';
  timestamp: Date;
  context?: ChatContext;
  metadata?: MessageMetadata;
}

export interface ChatContext {
  personality: {
    traits: Record<string, number>;
    values: string[];
    motivations: string[];
    fears: string[];
    goals: string[];
  };
  emotionalState: {
    primaryMood: string;
    intensity: number;
    secondaryEmotions: string[];
    triggers: string[];
    stability: number;
    valence: number;
    arousal: number;
  };
  recentMemories: Memory[];
  currentSituation: string;
  conversationState: {
    topic: string;
    depth: number;
    engagement: number;
    lastActivity: Date;
    turnCount: number;
    dominantEmotion: string;
  };
  fuzzyMemories?: FuzzyMemory[];
}

export interface Memory {
  id: string;
  type: 'experience' | 'conversation' | 'event' | 'relationship';
  content: string;
  emotionalImpact: number;
  importance: number;
  timestamp: Date;
  tags: string[];
  relatedMemories: string[];
}

export interface FuzzyMemory {
  memory: Memory;
  distance: number;
  vaguenessLevel: number;
  summary?: string;
  relevanceScore: number;
}

export interface MessageMetadata {
  processingTime: number;
  confidence: number;
  tokensUsed: number;
  modelUsed: string;
  personalityInfluence: Record<string, number>;
  memoryInfluence: string[];
  emotionalTriggers: string[];
  decisionFactors: {
    type: 'personality' | 'memory' | 'relationship' | 'context' | 'emotional';
    factor: string;
    weight: number;
    description: string;
  }[];
}

export interface Conversation {
  id: string;
  characterId: string;
  userId: string;
  title: string;
  startedAt: Date;
  lastMessageAt: Date;
  messageCount: number;
  status: 'active' | 'archived' | 'pinned';
  tags: string[];
  summary?: string;
}

export interface SendMessageRequest {
  characterId: string;
  message: string;
  conversationId?: string;
}

export interface SendMessageResponse {
  message: ChatMessage;
  conversation: Conversation;
  aiResponse?: ChatMessage;
}

class ChatService {
  async sendMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
    try {
      const response = await apiClient.post('/api/chat/send', request);
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to send message:', error);
      throw new Error(error.response?.data?.error || 'Failed to send message');
    }
  }

  async getConversation(characterId: string, conversationId?: string): Promise<Conversation | null> {
    try {
      const params = new URLSearchParams();
      if (conversationId) params.append('conversationId', conversationId);

      const response = await apiClient.get(`/api/chat/conversation/${characterId}?${params}`);
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to get conversation:', error);
      return null;
    }
  }

  async getConversationMessages(conversationId: string, limit = 50, offset = 0): Promise<ChatMessage[]> {
    try {
      const response = await apiClient.get(`/api/chat/messages/${conversationId}`, {
        params: { limit, offset }
      });
      return response.data.data || [];
    } catch (error: any) {
      console.error('Failed to get conversation messages:', error);
      throw new Error(error.response?.data?.error || 'Failed to get messages');
    }
  }

  async createConversation(characterId: string, title?: string): Promise<Conversation> {
    try {
      const response = await apiClient.post('/api/chat/conversation', {
        characterId,
        title: title || 'New Conversation'
      });
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to create conversation:', error);
      throw new Error(error.response?.data?.error || 'Failed to create conversation');
    }
  }

  async updateConversation(conversationId: string, updates: Partial<Conversation>): Promise<Conversation> {
    try {
      const response = await apiClient.put(`/api/chat/conversation/${conversationId}`, updates);
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to update conversation:', error);
      throw new Error(error.response?.data?.error || 'Failed to update conversation');
    }
  }
}

export const chatService = new ChatService();