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
 * In-memory storage implementation for development and testing
 * Provides a complete data layer without external dependencies
 */
export class InMemoryStorage {
  private characters: Map<string, Character> = new Map();
  private users: Map<string, User> = new Map();
  private memories: Map<string, Memory> = new Map();
  private relationships: Map<string, Relationship> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private authTokens: Map<string, AuthToken> = new Map();
  private conversations: Map<string, Conversation> = new Map();
  private lifeEvents: Map<string, LifeEvent> = new Map();
  private simulationStates: Map<string, SimulationStatus> = new Map();
  private autonomousActions: Map<string, AutonomousAction> = new Map();
  private timestampCounter = 0;

  // Character operations
  async createCharacter(character: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>): Promise<Character> {
    const id = this.generateId();
    const now = new Date();

    const newCharacter: Character = {
      ...character,
      id,
      createdAt: now,
      updatedAt: now
    };

    this.characters.set(id, newCharacter);
    return newCharacter;
  }

  async getCharacter(id: string): Promise<Character | null> {
    return this.characters.get(id) || null;
  }

  async getCharactersByUser(userId: string): Promise<Character[]> {
    return Array.from(this.characters.values()).filter(char => char.userId === userId);
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null> {
    const character = this.characters.get(id);
    if (!character) return null;

    const updatedCharacter = {
      ...character,
      ...updates,
      updatedAt: new Date(Date.now() + 1) // Ensure timestamp is actually greater
    };

    this.characters.set(id, updatedCharacter);
    return updatedCharacter;
  }

  async deleteCharacter(id: string): Promise<boolean> {
    return this.characters.delete(id);
  }

  // User operations
  async createUser(user: Omit<User, 'id' | 'createdAt' | 'lastLogin'>): Promise<User> {
    const id = this.generateId();
    const now = new Date();

    // Hash password if it's not already hashed and not empty (for demo data)
    let password = user.password;
    if (user.password && !user.password.startsWith('$2b$') && !user.password.startsWith('$2a$')) {
      const bcrypt = require('bcrypt');
      password = await bcrypt.hash(user.password, 12);
    }

    const newUser: User = {
      ...user,
      password,
      id,
      createdAt: now,
      lastLogin: now
    };

    this.users.set(id, newUser);
    return newUser;
  }

  async getUser(id: string): Promise<User | null> {
    return this.users.get(id) || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return Array.from(this.users.values()).find(user => user.email === email) || null;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) return null;

    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Memory operations
  async createMemory(memory: Omit<Memory, 'id'>): Promise<Memory> {
    const id = this.generateId();

    const newMemory: Memory = {
      ...memory,
      id,
      tags: memory.tags || [] // Ensure tags is always an array
    };

    this.memories.set(id, newMemory);
    return newMemory;
  }

  async getMemoriesByCharacter(characterId: string): Promise<Memory[]> {
    return Array.from(this.memories.values())
      .filter(memory => memory.tags.includes(characterId))
      .sort((a, b) => {
        const timeDiff = b.timestamp.getTime() - a.timestamp.getTime();
        if (timeDiff !== 0) return timeDiff;
        // If timestamps are equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      });
  }

  async getMemory(id: string): Promise<Memory | null> {
    return this.memories.get(id) || null;
  }

  async updateMemory(id: string, updates: Partial<Memory>): Promise<Memory | null> {
    const memory = this.memories.get(id);
    if (!memory) return null;

    const updatedMemory = { ...memory, ...updates };
    this.memories.set(id, updatedMemory);
    return updatedMemory;
  }

  async deleteMemory(id: string): Promise<boolean> {
    return this.memories.delete(id);
  }

  // Memory aging operations
  async updateMemoriesBatch(updates: Array<{ id: string; updates: Partial<Memory> }>): Promise<Memory[]> {
    const results: Memory[] = [];

    for (const update of updates) {
      const memory = await this.updateMemory(update.id, update.updates);
      if (memory) {
        results.push(memory);
      }
    }

    return results;
  }

  async getMemoriesNeedingAging(characterId: string, maxAgeDays: number): Promise<Memory[]> {
    const now = new Date();
    const thresholdTime = now.getTime() - (maxAgeDays * 24 * 60 * 60 * 1000);

    return Array.from(this.memories.values())
      .filter(memory => {
        // Must belong to character
        if (!memory.tags.includes(characterId)) return false;

        // Check if memory needs aging based on lastAccessed or memory timestamp
        const memoryIsOld = memory.timestamp.getTime() < thresholdTime;
        const lastAccessIsOld = !memory.lastAccessed || memory.lastAccessed.getTime() < thresholdTime;
        
        // Include if memory is old OR if it has been accessed but not recently
        return memoryIsOld || (memory.lastAccessed && lastAccessIsOld);
      });
  }

  async archiveOldMemories(characterId: string, olderThanDays: number): Promise<number> {
    const now = new Date();
    const thresholdTime = now.getTime() - (olderThanDays * 24 * 60 * 60 * 1000);
    let archivedCount = 0;

    for (const [id, memory] of this.memories) {
      if (memory.tags.includes(characterId) &&
          memory.timestamp.getTime() < thresholdTime &&
          memory.importance < 0.1) {
        // Archive by adding tag and reducing importance
        const archivedMemory = {
          ...memory,
          tags: [...memory.tags, 'archived'],
          importance: 0.05
        };
        this.memories.set(id, archivedMemory);
        archivedCount++;
      }
    }

    return archivedCount;
  }

  // Relationship operations
  async createRelationship(relationship: Omit<Relationship, 'id'>): Promise<Relationship> {
    const id = this.generateId();

    const newRelationship: Relationship = {
      ...relationship,
      id
    };

    this.relationships.set(id, newRelationship);
    return newRelationship;
  }

  async getRelationshipsByCharacter(characterId: string): Promise<Relationship[]> {
    return Array.from(this.relationships.values())
      .filter(rel => rel.characterId === characterId);
  }

  async updateRelationship(id: string, updates: Partial<Relationship>): Promise<Relationship | null> {
    const relationship = this.relationships.get(id);
    if (!relationship) return null;

    const updatedRelationship = { ...relationship, ...updates };
    this.relationships.set(id, updatedRelationship);
    return updatedRelationship;
  }

  // Chat operations
  async createChatMessage(message: Omit<ChatMessage, 'id'>): Promise<ChatMessage> {
    const id = this.generateId();

    const newMessage: ChatMessage = {
      ...message,
      id,
      timestamp: this.generateUniqueTimestamp() // Always use unique timestamps for consistency
    };

    this.chatMessages.set(id, newMessage);
    return newMessage;
  }

  async getChatMessages(characterId: string, limit: number = 50): Promise<ChatMessage[]> {
    const filtered = Array.from(this.chatMessages.values())
      .filter(msg => msg.characterId === characterId)
      .sort((a, b) => {
        const timeDiff = b.timestamp.getTime() - a.timestamp.getTime();
        if (timeDiff !== 0) return timeDiff;
        // If timestamps are equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      });

    return limit < 0 ? filtered : filtered.slice(0, limit);
  }

  async getChatMessagesByConversation(conversationId: string, limit: number = 50, offset: number = 0): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(msg => msg.conversationId === conversationId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()) // Chronological order
      .slice(offset, offset + limit);
  }

  // Conversation operations
  async createConversation(conversation: Omit<Conversation, 'id'>): Promise<Conversation> {
    const id = this.generateId();

    const newConversation: Conversation = {
      ...conversation,
      id
    };

    this.conversations.set(id, newConversation);
    return newConversation;
  }

  async getConversation(id: string): Promise<Conversation | null> {
    return this.conversations.get(id) || null;
  }

  async getConversationsByUser(userId: string): Promise<Conversation[]> {
    return Array.from(this.conversations.values())
      .filter(conv => conv.userId === userId)
      .sort((a, b) => {
        const timeDiff = b.lastMessageAt.getTime() - a.lastMessageAt.getTime();
        if (timeDiff !== 0) return timeDiff;
        // If timestamps are equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      });
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | null> {
    const conversation = this.conversations.get(id);
    if (!conversation) return null;

    const updatedConversation = { ...conversation, ...updates };
    this.conversations.set(id, updatedConversation);
    return updatedConversation;
  }

  async deleteConversation(id: string): Promise<boolean> {
    return this.conversations.delete(id);
  }

  // Auth token operations
  async createAuthToken(token: Omit<AuthToken, 'id'>): Promise<AuthToken> {
    const id = this.generateId();

    const newToken: AuthToken = {
      ...token,
      id
    };

    this.authTokens.set(id, newToken);
    return newToken;
  }

  async getAuthToken(token: string): Promise<AuthToken | null> {
    return Array.from(this.authTokens.values()).find(t => t.token === token) || null;
  }

  async deleteAuthToken(token: string): Promise<boolean> {
    const tokenEntry = Array.from(this.authTokens.values()).find(t => t.token === token);
    if (!tokenEntry) return false;

    return this.authTokens.delete(tokenEntry.id);
  }

  // Utility methods

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private generateUniqueTimestamp(): Date {
    // Generate unique timestamps by adding a small increment
    const baseTime = Date.now();
    const uniqueTime = baseTime + this.timestampCounter;
    this.timestampCounter += 1; // Increment for next call
    return new Date(uniqueTime);
  }

  // Data seeding for development
  async seedSampleData(): Promise<void> {
    // Create sample user
    const user = await this.createUser({
      email: 'demo@example.com',
      username: 'demo_user',
      password: 'password'
    });

    // Create sample character
    const character = await this.createCharacter({
      userId: user.id,
      name: 'Alex Chen',
      age: 28,
      gender: 'non-binary',
      personality: {
        traits: {
          openness: 0.8,
          extraversion: 0.6,
          agreeableness: 0.7,
          conscientiousness: 0.9,
          neuroticism: 0.3
        },
        values: ['creativity', 'honesty', 'growth'],
        motivations: ['helping others', 'learning new things'],
        fears: ['being misunderstood', 'failure'],
        goals: ['build meaningful connections', 'create art']
      },
      physical: {
        height: 175,
        weight: 70,
        build: 'mesomorph',
        hair: {
          color: 'dark brown',
          style: 'short wavy',
          length: 'shoulder length'
        },
        eyes: {
          color: 'brown',
          shape: 'almond'
        },
        skin: {
          tone: 'warm olive',
          type: 'combination'
        },
        measurements: {
          chest: 90,
          waist: 75,
          hips: 85,
          thigh: 55,
          arm: 30
        },
        health: {
          overall: 85,
          conditions: [],
          fitness: 80,
          energy: 75
        },
        injuries: [],
        adaptations: [],
        functionalCapabilities: {
          mobility: 90,
          strength: 85,
          dexterity: 80,
          endurance: 85,
          sensory: 100,
          limitations: [],
          adaptations: []
        }
      },
      memories: [],
      relationships: []
    });

    // Create sample memories
    await this.createMemory({
      type: 'experience',
      content: 'Had a great conversation about art and creativity with someone new',
      emotionalImpact: 0.8,
      importance: 0.7,
      timestamp: new Date(Date.now() - 86400000), // 1 day ago
      tags: [character.id, 'art', 'conversation'],
      relatedMemories: []
    });

    console.log('✅ Sample data seeded successfully');
    console.log(`👤 User: ${user.username} (${user.email})`);
    console.log(`🎭 Character: ${character.name} (ID: ${character.id})`);
  }

  // Clear all data (useful for testing)
  async clearAll(): Promise<void> {
    this.characters.clear();
    this.users.clear();
    this.memories.clear();
    this.relationships.clear();
    this.chatMessages.clear();
    this.authTokens.clear();
    this.conversations.clear();
    this.lifeEvents.clear();
    this.simulationStates.clear();
    this.autonomousActions.clear();
  }

  // Get storage statistics
  getStats(): Record<string, number> {
    return {
      characters: this.characters.size,
      users: this.users.size,
      memories: this.memories.size,
      relationships: this.relationships.size,
      chatMessages: this.chatMessages.size,
      authTokens: this.authTokens.size,
      conversations: this.conversations.size,
      lifeEvents: this.lifeEvents.size,
      simulationStates: this.simulationStates.size,
      autonomousActions: this.autonomousActions.size
    };
  }

  // =====================================================
  // LIFE SIMULATION METHODS
  // =====================================================

  // Life Events
  async createLifeEvent(event: Omit<LifeEvent, 'id'>): Promise<LifeEvent> {
    const id = this.generateId();
    const timestamp = this.generateUniqueTimestamp();

    const newEvent: LifeEvent = {
      ...event,
      id,
      timestamp
    };

    this.lifeEvents.set(id, newEvent);
    return newEvent;
  }

  async getLifeEventsByCharacter(characterId: string, limit: number = 50): Promise<LifeEvent[]> {
    return Array.from(this.lifeEvents.values())
      .filter(event => event.characterId === characterId)
      .sort((a, b) => {
        const timeDiff = b.timestamp.getTime() - a.timestamp.getTime();
        if (timeDiff !== 0) return timeDiff;
        // If timestamps are equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      })
      .slice(0, limit);
  }

  async updateLifeEvent(id: string, updates: Partial<LifeEvent>): Promise<LifeEvent | null> {
    const event = this.lifeEvents.get(id);
    if (!event) return null;

    const updatedEvent = { ...event, ...updates };
    this.lifeEvents.set(id, updatedEvent);
    return updatedEvent;
  }

  async deleteLifeEvent(id: string): Promise<boolean> {
    return this.lifeEvents.delete(id);
  }

  // Simulation State
  async createSimulationState(state: SimulationStatus): Promise<SimulationStatus> {
    this.simulationStates.set(state.characterId, state);
    return state;
  }

  async getSimulationState(characterId: string): Promise<SimulationStatus | null> {
    return this.simulationStates.get(characterId) || null;
  }

  async updateSimulationState(characterId: string, updates: Partial<SimulationStatus>): Promise<SimulationStatus | null> {
    const state = this.simulationStates.get(characterId);
    if (!state) return null;

    const updatedState = { ...state, ...updates };
    this.simulationStates.set(characterId, updatedState);
    return updatedState;
  }

  // Autonomous Actions
  async createAutonomousAction(action: Omit<AutonomousAction, 'id'>): Promise<AutonomousAction> {
    const id = this.generateId();
    const timestamp = this.generateUniqueTimestamp();

    const newAction: AutonomousAction = {
      ...action,
      id,
      timestamp
    };

    this.autonomousActions.set(id, newAction);
    return newAction;
  }

  async getAutonomousActionsByCharacter(characterId: string, limit: number = 50): Promise<AutonomousAction[]> {
    return Array.from(this.autonomousActions.values())
      .filter(action => action.characterId === characterId)
      .sort((a, b) => {
        const timeDiff = b.timestamp.getTime() - a.timestamp.getTime();
        if (timeDiff !== 0) return timeDiff;
        // If timestamps are equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      })
      .slice(0, limit);
  }

  async getPendingAutonomousActions(characterId: string): Promise<AutonomousAction[]> {
    return Array.from(this.autonomousActions.values())
      .filter(action => action.characterId === characterId && !action.executed)
      .sort((a, b) => {
        const priorityDiff = b.priority - a.priority;
        if (priorityDiff !== 0) return priorityDiff;
        
        // If priorities are equal, sort by timestamp descending (newer first)
        const timeDiff = b.timestamp.getTime() - a.timestamp.getTime();
        if (timeDiff !== 0) return timeDiff;
        
        // If timestamps are also equal, sort by ID descending (newer IDs first)
        return b.id.localeCompare(a.id);
      });
  }

  async updateAutonomousAction(id: string, updates: Partial<AutonomousAction>): Promise<AutonomousAction | null> {
    const action = this.autonomousActions.get(id);
    if (!action) return null;

    const updatedAction = { ...action, ...updates };
    this.autonomousActions.set(id, updatedAction);
    return updatedAction;
  }

  async markAutonomousActionExecuted(id: string, result?: any): Promise<boolean> {
    const action = this.autonomousActions.get(id);
    if (!action) return false;

    const updatedAction = {
      ...action,
      executed: true,
      executedAt: new Date(),
      result
    };

    this.autonomousActions.set(id, updatedAction);
    return true;
   }
 }