import {
  Character,
  User,
  Memory,
  Relationship,
  ChatMessage,
  AuthToken,
  Conversation,
  LifeEvent,
  SimulationStatus,
  AutonomousAction
} from '../types';

/**
 * Database abstraction interface
 * Allows switching between different storage implementations
 */
export interface DatabaseInterface {
  // Character operations
  createCharacter(character: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>): Promise<Character>;
  getCharacter(id: string): Promise<Character | null>;
  getCharactersByUser(userId: string): Promise<Character[]>;
  updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null>;
  deleteCharacter(id: string): Promise<boolean>;

  // User operations
  createUser(user: Omit<User, 'id' | 'createdAt' | 'lastLogin'>): Promise<User>;
  getUser(id: string): Promise<User | null>;
  getUserByEmail(email: string): Promise<User | null>;
  updateUser(id: string, updates: Partial<User>): Promise<User | null>;

  // Memory operations
  createMemory(memory: Omit<Memory, 'id'>): Promise<Memory>;
  getMemoriesByCharacter(characterId: string): Promise<Memory[]>;
  getMemory(id: string): Promise<Memory | null>;
  updateMemory(id: string, updates: Partial<Memory>): Promise<Memory | null>;
  deleteMemory(id: string): Promise<boolean>;

  // Memory aging operations
  updateMemoriesBatch(updates: Array<{ id: string; updates: Partial<Memory> }>): Promise<Memory[]>;
  getMemoriesNeedingAging(characterId: string, maxAgeDays: number): Promise<Memory[]>;
  archiveOldMemories(characterId: string, olderThanDays: number): Promise<number>;

  // Relationship operations
  createRelationship(relationship: Omit<Relationship, 'id'>): Promise<Relationship>;
  getRelationshipsByCharacter(characterId: string): Promise<Relationship[]>;
  updateRelationship(id: string, updates: Partial<Relationship>): Promise<Relationship | null>;

  // Chat operations
  createChatMessage(message: Omit<ChatMessage, 'id'>): Promise<ChatMessage>;
  getChatMessages(characterId: string, limit?: number): Promise<ChatMessage[]>;
  getChatMessagesByConversation(conversationId: string, limit?: number, offset?: number): Promise<ChatMessage[]>;

  // Conversation operations
  createConversation(conversation: Omit<Conversation, 'id'>): Promise<Conversation>;
  getConversation(id: string): Promise<Conversation | null>;
  getConversationsByUser(userId: string): Promise<Conversation[]>;
  updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | null>;
  deleteConversation(id: string): Promise<boolean>;

  // Auth operations
  createAuthToken(token: Omit<AuthToken, 'id'>): Promise<AuthToken>;
  getAuthToken(token: string): Promise<AuthToken | null>;
  deleteAuthToken(token: string): Promise<boolean>;

  // Life Simulation methods
  createLifeEvent(event: Omit<LifeEvent, 'id'>): Promise<LifeEvent>;
  getLifeEventsByCharacter(characterId: string, limit?: number): Promise<LifeEvent[]>;
  updateLifeEvent(id: string, updates: Partial<LifeEvent>): Promise<LifeEvent | null>;
  deleteLifeEvent(id: string): Promise<boolean>;

  createSimulationState(state: Omit<SimulationStatus, 'id'>): Promise<SimulationStatus>;
  getSimulationState(characterId: string): Promise<SimulationStatus | null>;
  updateSimulationState(characterId: string, updates: Partial<SimulationStatus>): Promise<SimulationStatus | null>;

  createAutonomousAction(action: Omit<AutonomousAction, 'id'>): Promise<AutonomousAction>;
  getAutonomousActionsByCharacter(characterId: string, limit?: number): Promise<AutonomousAction[]>;
  getPendingAutonomousActions(characterId: string): Promise<AutonomousAction[]>;
  updateAutonomousAction(id: string, updates: Partial<AutonomousAction>): Promise<AutonomousAction | null>;
  markAutonomousActionExecuted(id: string, result?: any): Promise<boolean>;

  // Utility methods
  seedSampleData(): Promise<void>;
  clearAll(): Promise<void>;
  getStats(): Record<string, number>;
}

/**
 * Database factory for creating database instances
 */
export class DatabaseFactory {
  static create(type: 'memory' | 'file' | 'supabase', _config?: any): DatabaseInterface {
    switch (type) {
      case 'memory':
        const { InMemoryStorage } = require('./InMemoryStorage');
        return new InMemoryStorage();

      case 'file':
        // TODO: Implement file-based storage
        throw new Error('File-based storage not yet implemented');

      case 'supabase':
        const { SupabaseStorage } = require('./SupabaseStorage');
        return new SupabaseStorage();

      default:
        throw new Error(`Unknown database type: ${type}`);
    }
  }
}

/**
 * Database service class that provides high-level operations
 */
export class DatabaseService {
  private db: DatabaseInterface;

  constructor(db: DatabaseInterface) {
    this.db = db;
  }

  // Character service methods
  async getCharacterWithDetails(id: string): Promise<Character | null> {
    const character = await this.db.getCharacter(id);
    if (!character) return null;

    // Load related data
    const [memories, relationships] = await Promise.all([
      this.db.getMemoriesByCharacter(id),
      this.db.getRelationshipsByCharacter(id)
    ]);

    return {
      ...character,
      memories,
      relationships
    };
  }

  async createCharacter(character: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>): Promise<Character> {
    return this.db.createCharacter(character);
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.db.getUserByEmail(email);
  }

  async createUser(user: Omit<User, 'id' | 'createdAt' | 'lastLogin'>): Promise<User> {
    return this.db.createUser(user);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    return this.db.updateUser(id, updates);
  }

  async createAuthToken(token: Omit<AuthToken, 'id'>): Promise<AuthToken> {
    return this.db.createAuthToken(token);
  }

  async getAuthToken(token: string): Promise<AuthToken | null> {
    return this.db.getAuthToken(token);
  }

  async deleteAuthToken(token: string): Promise<boolean> {
    return this.db.deleteAuthToken(token);
  }

  async getUser(id: string): Promise<User | null> {
    return this.db.getUser(id);
  }

  async getCharactersByUser(userId: string): Promise<Character[]> {
    return this.db.getCharactersByUser(userId);
  }

  async getCharacter(id: string): Promise<Character | null> {
    return this.db.getCharacter(id);
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null> {
    return this.db.updateCharacter(id, updates);
  }

  // Relationship service methods
  async createRelationship(relationship: Omit<Relationship, 'id'>): Promise<Relationship> {
    return this.db.createRelationship(relationship);
  }

  async getRelationshipsByCharacter(characterId: string): Promise<Relationship[]> {
    return this.db.getRelationshipsByCharacter(characterId);
  }

  async updateRelationship(id: string, updates: Partial<Relationship>): Promise<Relationship | null> {
    return this.db.updateRelationship(id, updates);
  }

  async getUserDashboard(userId: string): Promise<{
    user: User;
    characters: Character[];
    recentActivity: ChatMessage[];
  }> {
    const [user, characters] = await Promise.all([
      this.db.getUser(userId),
      this.db.getCharactersByUser(userId)
    ]);

    if (!user) {
      throw new Error('User not found');
    }

    // Get recent chat messages from all user's characters
    const recentActivityPromises = characters.map(char =>
      this.db.getChatMessages(char.id, 5)
    );
    const recentActivityArrays = await Promise.all(recentActivityPromises);
    const recentActivity = recentActivityArrays
      .flat()
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 10);

    return {
      user,
      characters,
      recentActivity
    };
  }

  // Memory service methods
  async getCharacterMemoriesWithContext(characterId: string, contextSize: number = 5): Promise<{
    memories: Memory[];
    contextMemories: Memory[];
  }> {
    const memories = await this.db.getMemoriesByCharacter(characterId);

    // Get most recent memories for immediate context
    const recentMemories = memories
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, contextSize);

    // Get important memories for broader context
    const importantMemories = memories
      .filter(m => m.importance > 0.7)
      .sort((a, b) => b.importance - a.importance)
      .slice(0, contextSize);

    return {
      memories: recentMemories,
      contextMemories: importantMemories
    };
  }

  async getMemory(id: string): Promise<Memory | null> {
    return this.db.getMemory(id);
  }

  async createMemory(memory: Omit<Memory, 'id'>): Promise<Memory> {
    return this.db.createMemory(memory);
  }

  async updateMemory(id: string, updates: Partial<Memory>): Promise<Memory | null> {
    return this.db.updateMemory(id, updates);
  }

  async deleteMemory(id: string): Promise<boolean> {
    return this.db.deleteMemory(id);
  }

  async getMemoriesByCharacter(characterId: string): Promise<Memory[]> {
    return this.db.getMemoriesByCharacter(characterId);
  }

  // Conversation methods
  async createConversation(conversation: Omit<Conversation, 'id'>): Promise<Conversation> {
    return this.db.createConversation(conversation);
  }

  async getConversation(id: string): Promise<Conversation | null> {
    return this.db.getConversation(id);
  }

  async getChatMessagesByConversation(conversationId: string, limit: number = 50, offset: number = 0): Promise<ChatMessage[]> {
    return this.db.getChatMessagesByConversation(conversationId, limit, offset);
  }

  async getConversationsByUser(userId: string): Promise<Conversation[]> {
    return this.db.getConversationsByUser(userId);
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | null> {
    return this.db.updateConversation(id, updates);
  }

  // Enhanced chat methods
  async getChatMessages(conversationId: string, limit?: number, offset?: number): Promise<ChatMessage[]> {
    const messages = await this.db.getChatMessages(conversationId, limit);
    // Apply offset if provided
    return offset ? messages.slice(offset) : messages;
  }

  async createChatMessage(message: Omit<ChatMessage, 'id'>): Promise<ChatMessage> {
    const createdMessage = await this.db.createChatMessage(message);

    // Update conversation message count
    const conversation = await this.db.getConversation(message.conversationId);
    if (conversation) {
      await this.db.updateConversation(message.conversationId, {
        messageCount: conversation.messageCount + 1,
        lastMessageAt: new Date()
      });
    }

    return createdMessage;
  }

  async updateChatMessage(id: string, updates: Partial<ChatMessage>): Promise<ChatMessage | null> {
    // This would need to be implemented in the storage layer
    throw new Error('updateChatMessage not implemented');
  }

  async deleteChatMessage(id: string): Promise<boolean> {
    // This would need to be implemented in the storage layer
    throw new Error('deleteChatMessage not implemented');
  }

  // LifeEvent methods
  async createLifeEvent(event: Omit<LifeEvent, 'id'>): Promise<LifeEvent> {
    return this.db.createLifeEvent(event);
  }

  async getLifeEventsByCharacter(characterId: string, limit?: number): Promise<LifeEvent[]> {
    return this.db.getLifeEventsByCharacter(characterId, limit);
  }

  async updateLifeEvent(id: string, updates: Partial<LifeEvent>): Promise<LifeEvent | null> {
    return this.db.updateLifeEvent(id, updates);
  }

  async deleteLifeEvent(id: string): Promise<boolean> {
    return this.db.deleteLifeEvent(id);
  }

  // Autonomous Action methods
  async createAutonomousAction(action: Omit<AutonomousAction, 'id'>): Promise<AutonomousAction> {
    return this.db.createAutonomousAction(action);
  }

  async getPendingAutonomousActions(characterId: string): Promise<AutonomousAction[]> {
    return this.db.getPendingAutonomousActions(characterId);
  }

  async markAutonomousActionExecuted(id: string, result?: any): Promise<boolean> {
    return this.db.markAutonomousActionExecuted(id, result);
  }

  async getAutonomousActionsByCharacter(characterId: string, limit?: number): Promise<AutonomousAction[]> {
    return this.db.getAutonomousActionsByCharacter(characterId, limit);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Utility methods
  async initialize(): Promise<void> {
    await this.db.seedSampleData();
  }

  getStats(): Record<string, number> {
    return this.db.getStats();
  }
}