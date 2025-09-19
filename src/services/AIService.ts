import axios from 'axios';
import { Character, ChatMessage, ChatContext, MessageMetadata } from '../types';
import { ConversationContextBuilder } from './ConversationContextBuilder';

export interface AIRequest {
  model: string;
  prompt: string;
  system?: string;
  context?: number[];
  stream?: boolean;
  options?: {
    temperature?: number;
    top_p?: number;
    top_k?: number;
    num_predict?: number;
    stop?: string[];
  };
}

export interface AIResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface GenerateResponseRequest {
  character: Character;
  message: string;
  context: ChatContext;
  conversationHistory: ChatMessage[];
}

export interface GenerateResponseResponse {
  content: string;
  metadata: MessageMetadata;
  context: ChatContext;
}

/**
 * AI Service for integrating with Ollama-compatible servers
 * Handles character personality-driven responses with memory context
 */
export class AIService {
  private baseUrl: string;
  private defaultModel: string;
  private contextBuilder: ConversationContextBuilder;

  constructor(baseUrl?: string, defaultModel?: string) {
    this.baseUrl = baseUrl || process.env.OLLAMA_BASE_URL || 'http://192.168.42.67:5100';
    this.defaultModel = defaultModel || process.env.AI_MODEL || 'qwen3:8b';
    this.contextBuilder = new ConversationContextBuilder();
  }

  /**
   * Generate a personality-driven response for a character
   */
  async generateCharacterResponse(request: GenerateResponseRequest): Promise<GenerateResponseResponse> {
    const { character, message, conversationHistory } = request;

    // Build comprehensive context using the new context builder
    const context = await this.contextBuilder.buildContext(character, conversationHistory, message);

    // Build the system prompt with character personality
    const systemPrompt = this.buildSystemPrompt(character, context);

    // Build the conversation context from the context window
    const conversationContext = this.buildConversationContextFromWindow(context.contextWindow, message);

    // Create the full prompt
    const fullPrompt = `${systemPrompt}\n\n${conversationContext}`;

    // Make the AI request
    const aiRequest: AIRequest = {
      model: this.defaultModel,
      prompt: fullPrompt,
      system: systemPrompt,
      options: {
        temperature: 0.8, // Slightly creative for natural conversation
        top_p: 0.9,
        top_k: 40,
        num_predict: 200, // Reasonable response length
        stop: ['User:', 'System:', 'Assistant:'] // Stop at conversation boundaries
      }
    };

    try {
      const response = await this.makeAIRequest(aiRequest);

      // Extract response content
      const content = this.cleanResponse(response.response);

      // Generate metadata
      const metadata: MessageMetadata = {
        processingTime: response.total_duration || 0,
        confidence: 0.85, // Default confidence for Ollama responses
        tokensUsed: (response.prompt_eval_count || 0) + (response.eval_count || 0),
        modelUsed: response.model,
        personalityInfluence: this.calculatePersonalityInfluence(character, content),
        memoryInfluence: this.extractMemoryReferences(content, context),
        emotionalTriggers: this.extractEmotionalTriggers(message, content),
        decisionFactors: []
      };

      // Update context with new information (context is now managed by ConversationContextBuilder)
      const updatedContext = context;

      return {
        content,
        metadata,
        context: updatedContext
      };
    } catch (error) {
      console.error('AI service error:', error);
      throw new Error(`Failed to generate AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Make a request to the Ollama-compatible server
   */
  private async makeAIRequest(request: AIRequest): Promise<AIResponse> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/generate`, request, {
        timeout: 30000, // 30 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return response.data as AIResponse;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`AI service error: ${error.response.status} - ${(error.response.data as any)?.error || 'Unknown error'}`);
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error(`Cannot connect to AI service at ${this.baseUrl}. Please ensure the Ollama server is running.`);
      } else {
        throw new Error(`AI service request failed: ${error.message}`);
      }
    }
  }

  /**
   * Build system prompt with character personality and context
   */
  private buildSystemPrompt(character: Character, context: ChatContext): string {
    const personality = character.personality;
    const physical = character.physical;

    let prompt = `You are ${character.name}, a ${character.age}-year-old ${character.gender}. `;

    // Add physical description
    if (physical.height && physical.weight) {
      prompt += `You are ${physical.height}cm tall and weigh ${physical.weight}kg. `;
    }
    if (physical.build) {
      prompt += `You have a ${physical.build} build. `;
    }
    if (physical.hair.color) {
      prompt += `Your hair is ${physical.hair.color}`;
      if (physical.hair.style) prompt += ` and ${physical.hair.style}`;
      if (physical.hair.length) prompt += ` (${physical.hair.length})`;
      prompt += '. ';
    }
    if (physical.eyes.color) {
      prompt += `You have ${physical.eyes.color} eyes`;
      if (physical.eyes.shape) prompt += ` that are ${physical.eyes.shape}`;
      prompt += '. ';
    }

    // Add personality traits
    if (personality.values && personality.values.length > 0) {
      prompt += `\n\nYour core values are: ${personality.values.join(', ')}. `;
    }
    if (personality.traits && Object.keys(personality.traits).length > 0) {
      const traits = Object.entries(personality.traits)
        .map(([trait, value]) => `${trait} (${Math.round(value * 100)}%)`)
        .join(', ');
      prompt += `Your personality traits include: ${traits}. `;
    }

    // Add motivations and fears
    if (personality.motivations && personality.motivations.length > 0) {
      prompt += `\n\nYou are motivated by: ${personality.motivations.join(', ')}. `;
    }
    if (personality.fears && personality.fears.length > 0) {
      prompt += `You fear: ${personality.fears.join(', ')}. `;
    }

    // Add current emotional state
    if (context.emotionalState.primaryMood) {
      prompt += `\n\nCurrently, you are feeling ${context.emotionalState.primaryMood}`;
      if (context.emotionalState.intensity > 0) {
        prompt += ` with ${context.emotionalState.intensity > 0.7 ? 'high' : 'moderate'} intensity`;
      }
      prompt += '. ';
    }

    // Add conversation guidelines
    prompt += `\n\nGuidelines for your responses:
- Stay in character at all times
- Respond naturally and conversationally
- Reference your personality traits and background when relevant
- Show appropriate emotions based on the conversation
- Keep responses concise but meaningful
- If you have memories or experiences that relate to the current topic, reference them naturally
- Your responses should feel authentic and human-like

Remember: You are having a conversation with someone. Respond as ${character.name} would.`;

    return prompt;
  }

  /**
   * Build conversation context from context window
   */
  private buildConversationContextFromWindow(contextWindow: any, currentMessage: string): string {
    let context = '';

    // Add context summary if available
    if (contextWindow.summary) {
      context += `Context Summary: ${contextWindow.summary}\n\n`;
    }

    // Add recent conversation history from context window
    const messages = contextWindow.messages || [];
    if (messages.length > 0) {
      context += 'Recent conversation:\n';
      messages.forEach((msg: ChatMessage) => {
        const sender = msg.sender === 'user' ? 'User' : 'You';
        context += `${sender}: ${msg.content}\n`;
      });
    }

    // Add current message
    context += `\nUser: ${currentMessage}\n`;
    context += 'You: ';

    return context;
  }

  /**
   * Clean and format the AI response
   */
  private cleanResponse(response: string): string {
    // Remove any unwanted prefixes or formatting
    let cleaned = response.trim();

    // Remove common AI artifacts
    cleaned = cleaned.replace(/^You: /i, '');
    cleaned = cleaned.replace(/^Assistant: /i, '');
    cleaned = cleaned.replace(/^AI: /i, '');

    // Ensure proper sentence ending
    if (cleaned && !cleaned.match(/[.!?]$/)) {
      cleaned += '.';
    }

    return cleaned;
  }

  /**
   * Calculate how much personality traits influenced the response
   */
  private calculatePersonalityInfluence(character: Character, response: string): Record<string, number> {
    const influence: Record<string, number> = {};
    const traits = character.personality.traits || {};

    // Simple keyword matching for influence calculation
    Object.keys(traits).forEach(trait => {
      const regex = new RegExp(trait, 'gi');
      const matches = response.match(regex);
      if (matches) {
        influence[trait] = Math.min(matches.length * 0.1, 1.0); // Cap at 100%
      }
    });

    return influence;
  }

  /**
   * Extract memory references from the response
   */
  private extractMemoryReferences(response: string, context: ChatContext): string[] {
    const references: string[] = [];

    // Check for references to memories in the response
    if (context.fuzzyMemories) {
      context.fuzzyMemories.forEach(memory => {
        if (response.toLowerCase().includes(memory.memory.content.toLowerCase().substring(0, 20))) {
          references.push(memory.memory.id);
        }
      });
    }

    return references;
  }

  /**
   * Extract emotional triggers from the conversation
   */
  private extractEmotionalTriggers(userMessage: string, aiResponse: string): string[] {
    const triggers: string[] = [];

    // Simple emotional keyword detection
    const emotionalWords = ['happy', 'sad', 'angry', 'excited', 'worried', 'confused', 'surprised', 'grateful'];
    const combinedText = `${userMessage} ${aiResponse}`.toLowerCase();

    emotionalWords.forEach(word => {
      if (combinedText.includes(word)) {
        triggers.push(word);
      }
    });

    return triggers;
  }

  /**
   * Get the conversation context builder instance
   */
  getContextBuilder(): ConversationContextBuilder {
    return this.contextBuilder;
  }

  /**
   * Test connection to the AI service
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, { timeout: 10000 });
      return response.status === 200;
    } catch (error) {
      console.error('AI service connection test failed:', error);
      return false;
    }
  }

  /**
   * Get available models from the AI service
   */
  async getAvailableModels(): Promise<string[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
      const data = response.data as any;
      return data.models?.map((model: any) => model.name) || [];
    } catch (error) {
      console.error('Failed to get available models:', error);
      return [];
    }
  }
}

// Export singleton instance
export const aiService = new AIService();