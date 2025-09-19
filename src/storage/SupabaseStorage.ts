import { SupabaseClient, PostgrestError } from '@supabase/supabase-js';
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
import { DatabaseInterface } from './DatabaseInterface';
import { createSupabaseClient } from '../config/supabase';

/**
 * Supabase implementation of the DatabaseInterface
 * Provides persistent storage using Supabase (PostgreSQL)
 */
export class SupabaseStorage implements DatabaseInterface {
  private supabase: SupabaseClient;

  constructor(supabaseClient?: SupabaseClient) {
    this.supabase = supabaseClient || createSupabaseClient();
  }

  // Character operations
  async createCharacter(character: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>): Promise<Character> {
    const { data, error } = await this.supabase
      .from('chatty_characters')
      .insert({
        user_id: character.userId,
        name: character.name,
        age: character.age,
        gender: character.gender,
        personality: character.personality,
        physical_attributes: character.physical
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create character: ${error.message}`);

    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      age: data.age,
      gender: data.gender,
      personality: data.personality,
      physical: data.physical_attributes,
      memories: [],
      relationships: [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  async getCharacter(id: string): Promise<Character | null> {
    const { data, error } = await this.supabase
      .from('chatty_characters')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get character: ${error.message}`);
    }

    // Get associated memories and relationships
    const [memories, relationships] = await Promise.all([
      this.getMemoriesByCharacter(id),
      this.getRelationshipsByCharacter(id)
    ]);

    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      age: data.age,
      gender: data.gender,
      personality: data.personality,
      physical: data.physical_attributes,
      memories,
      relationships,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  async getCharactersByUser(userId: string): Promise<Character[]> {
    const { data, error } = await this.supabase
      .from('chatty_characters')
      .select('*')
      .eq('user_id', userId);

    if (error) throw new Error(`Failed to get characters: ${error.message}`);

    // Get memories and relationships for each character
    const characters = await Promise.all(
      data.map(async (char) => {
        const [memories, relationships] = await Promise.all([
          this.getMemoriesByCharacter(char.id),
          this.getRelationshipsByCharacter(char.id)
        ]);

        return {
          id: char.id,
          userId: char.user_id,
          name: char.name,
          age: char.age,
          gender: char.gender,
          personality: char.personality,
          physical: char.physical_attributes,
          memories,
          relationships,
          createdAt: new Date(char.created_at),
          updatedAt: new Date(char.updated_at)
        };
      })
    );

    return characters;
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null> {
    const updateData: any = {};

    if (updates.name) updateData.name = updates.name;
    if (updates.age) updateData.age = updates.age;
    if (updates.gender) updateData.gender = updates.gender;
    if (updates.personality) updateData.personality = updates.personality;
    if (updates.physical) updateData.physical_attributes = updates.physical;

    const { data, error } = await this.supabase
      .from('chatty_characters')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update character: ${error.message}`);
    }

    // Get associated memories and relationships
    const [memories, relationships] = await Promise.all([
      this.getMemoriesByCharacter(id),
      this.getRelationshipsByCharacter(id)
    ]);

    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      age: data.age,
      gender: data.gender,
      personality: data.personality,
      physical: data.physical_attributes,
      memories,
      relationships,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  async deleteCharacter(id: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_characters')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete character: ${error.message}`);
    return true;
  }

  // User operations
  async createUser(user: Omit<User, 'id' | 'createdAt' | 'lastLogin'>): Promise<User> {
    const { data, error } = await this.supabase
      .from('chatty_users')
      .insert({
        email: user.email,
        username: user.username,
        password_hash: user.password // Assuming password is already hashed
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create user: ${error.message}`);

    return {
      id: data.id,
      email: data.email,
      username: data.username,
      password: data.password_hash,
      createdAt: new Date(data.created_at),
      lastLogin: new Date(data.last_login)
    };
  }

  async getUser(id: string): Promise<User | null> {
    const { data, error } = await this.supabase
      .from('chatty_users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get user: ${error.message}`);
    }

    return {
      id: data.id,
      email: data.email,
      username: data.username,
      password: data.password_hash,
      createdAt: new Date(data.created_at),
      lastLogin: new Date(data.last_login)
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const { data, error } = await this.supabase
      .from('chatty_users')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get user by email: ${error.message}`);
    }

    return {
      id: data.id,
      email: data.email,
      username: data.username,
      password: data.password_hash,
      createdAt: new Date(data.created_at),
      lastLogin: new Date(data.last_login)
    };
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const updateData: any = {};

    if (updates.email) updateData.email = updates.email;
    if (updates.username) updateData.username = updates.username;
    if (updates.password) updateData.password_hash = updates.password;
    if (updates.lastLogin) updateData.last_login = updates.lastLogin;

    const { data, error } = await this.supabase
      .from('chatty_users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update user: ${error.message}`);
    }

    return {
      id: data.id,
      email: data.email,
      username: data.username,
      password: data.password_hash,
      createdAt: new Date(data.created_at),
      lastLogin: new Date(data.last_login)
    };
  }

  // Memory operations
  async createMemory(memory: Omit<Memory, 'id'>): Promise<Memory> {
    const { data, error } = await this.supabase
      .from('chatty_memories')
      .insert({
        character_id: memory.tags[0], // Use first tag as character ID
        type: memory.type,
        content: memory.content,
        emotional_impact: memory.emotionalImpact,
        importance: memory.importance,
        timestamp: memory.timestamp.toISOString(),
        tags: memory.tags,
        related_memories: memory.relatedMemories,
        last_accessed: memory.lastAccessed?.toISOString(),
        access_count: memory.accessCount || 0,
        decay_rate: memory.decayRate,
        consolidation_level: memory.consolidationLevel,
        original_importance: memory.originalImportance
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create memory: ${error.message}`);

    return {
      id: data.id,
      type: data.type,
      content: data.content,
      emotionalImpact: parseFloat(data.emotional_impact),
      importance: parseFloat(data.importance),
      timestamp: new Date(data.timestamp),
      tags: data.tags || [],
      relatedMemories: data.related_memories || [],
      lastAccessed: data.last_accessed ? new Date(data.last_accessed) : undefined,
      accessCount: data.access_count || 0,
      decayRate: data.decay_rate || undefined,
      consolidationLevel: data.consolidation_level || undefined,
      originalImportance: data.original_importance || undefined
    };
  }

  async getMemoriesByCharacter(characterId: string): Promise<Memory[]> {
    const { data, error } = await this.supabase
      .from('chatty_memories')
      .select('*')
      .eq('character_id', characterId)
      .order('timestamp', { ascending: false });

    if (error) throw new Error(`Failed to get memories: ${error.message}`);

    return data.map(memory => ({
      id: memory.id,
      type: memory.type,
      content: memory.content,
      emotionalImpact: parseFloat(memory.emotional_impact),
      importance: parseFloat(memory.importance),
      timestamp: new Date(memory.timestamp),
      tags: memory.tags || [],
      relatedMemories: memory.related_memories || [],
      lastAccessed: memory.last_accessed ? new Date(memory.last_accessed) : undefined,
      accessCount: memory.access_count || 0,
      decayRate: memory.decay_rate || undefined,
      consolidationLevel: memory.consolidation_level || undefined,
      originalImportance: memory.original_importance || undefined
    }));
  }

  async getMemory(id: string): Promise<Memory | null> {
    const { data, error } = await this.supabase
      .from('chatty_memories')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get memory: ${error.message}`);
    }

    return {
      id: data.id,
      type: data.type,
      content: data.content,
      emotionalImpact: parseFloat(data.emotional_impact),
      importance: parseFloat(data.importance),
      timestamp: new Date(data.timestamp),
      tags: data.tags || [],
      relatedMemories: data.related_memories || [],
      lastAccessed: data.last_accessed ? new Date(data.last_accessed) : undefined,
      accessCount: data.access_count || 0,
      decayRate: data.decay_rate || undefined,
      consolidationLevel: data.consolidation_level || undefined,
      originalImportance: data.original_importance || undefined
    };
  }

  async updateMemory(id: string, updates: Partial<Memory>): Promise<Memory | null> {
    const updateData: any = {};

    if (updates.type) updateData.type = updates.type;
    if (updates.content) updateData.content = updates.content;
    if (updates.emotionalImpact !== undefined) updateData.emotional_impact = updates.emotionalImpact;
    if (updates.importance !== undefined) updateData.importance = updates.importance;
    if (updates.timestamp) updateData.timestamp = updates.timestamp.toISOString();
    if (updates.tags) updateData.tags = updates.tags;
    if (updates.relatedMemories) updateData.related_memories = updates.relatedMemories;
    if (updates.lastAccessed) updateData.last_accessed = updates.lastAccessed.toISOString();
    if (updates.accessCount !== undefined) updateData.access_count = updates.accessCount;
    if (updates.decayRate !== undefined) updateData.decay_rate = updates.decayRate;
    if (updates.consolidationLevel !== undefined) updateData.consolidation_level = updates.consolidationLevel;
    if (updates.originalImportance !== undefined) updateData.original_importance = updates.originalImportance;

    const { data, error } = await this.supabase
      .from('chatty_memories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update memory: ${error.message}`);
    }

    return {
      id: data.id,
      type: data.type,
      content: data.content,
      emotionalImpact: parseFloat(data.emotional_impact),
      importance: parseFloat(data.importance),
      timestamp: new Date(data.timestamp),
      tags: data.tags || [],
      relatedMemories: data.related_memories || [],
      lastAccessed: data.last_accessed ? new Date(data.last_accessed) : undefined,
      accessCount: data.access_count || 0,
      decayRate: data.decay_rate || undefined,
      consolidationLevel: data.consolidation_level || undefined,
      originalImportance: data.original_importance || undefined
    };
  }

  async deleteMemory(id: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_memories')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete memory: ${error.message}`);
    return true;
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

    const { data, error } = await this.supabase
      .from('chatty_memories')
      .select('*')
      .eq('character_id', characterId)
      .or(`last_accessed.is.null,last_accessed.lt.${new Date(thresholdTime).toISOString()}`);

    if (error) throw new Error(`Failed to get memories needing aging: ${error.message}`);

    return data.map(memory => ({
      id: memory.id,
      type: memory.type,
      content: memory.content,
      emotionalImpact: parseFloat(memory.emotional_impact),
      importance: parseFloat(memory.importance),
      timestamp: new Date(memory.timestamp),
      tags: memory.tags || [],
      relatedMemories: memory.related_memories || [],
      lastAccessed: memory.last_accessed ? new Date(memory.last_accessed) : undefined,
      accessCount: memory.access_count || 0,
      decayRate: memory.decay_rate || undefined,
      consolidationLevel: memory.consolidation_level || undefined,
      originalImportance: memory.original_importance || undefined
    }));
  }

  async archiveOldMemories(characterId: string, olderThanDays: number): Promise<number> {
    const thresholdTime = new Date(Date.now() - (olderThanDays * 24 * 60 * 60 * 1000));

    // First, get memories that need archiving
    const { data: memoriesToArchive, error: selectError } = await this.supabase
      .from('chatty_memories')
      .select('id, tags, importance')
      .eq('character_id', characterId)
      .lt('timestamp', thresholdTime.toISOString())
      .lt('importance', 0.1);

    if (selectError) throw new Error(`Failed to get memories for archiving: ${selectError.message}`);

    if (!memoriesToArchive || memoriesToArchive.length === 0) {
      return 0;
    }

    // Archive them by updating each memory individually
    let archivedCount = 0;
    for (const memory of memoriesToArchive) {
      const updatedTags = [...(memory.tags || []), 'archived'];
      const { error: updateError } = await this.supabase
        .from('chatty_memories')
        .update({
          tags: updatedTags,
          importance: 0.05
        })
        .eq('id', memory.id);

      if (!updateError) {
        archivedCount++;
      }
    }

    return archivedCount;
  }

  // Relationship operations
  async createRelationship(relationship: Omit<Relationship, 'id'>): Promise<Relationship> {
    const { data, error } = await this.supabase
      .from('chatty_relationships')
      .insert({
        character_id: relationship.characterId,
        type: relationship.type,
        strength: relationship.strength,
        trust: relationship.trust,
        last_interaction: relationship.lastInteraction.toISOString(),
        history: relationship.history
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create relationship: ${error.message}`);

    return {
      id: data.id,
      characterId: data.character_id,
      type: data.type,
      strength: parseFloat(data.strength),
      trust: parseFloat(data.trust),
      lastInteraction: new Date(data.last_interaction),
      history: data.history || []
    };
  }

  async getRelationshipsByCharacter(characterId: string): Promise<Relationship[]> {
    const { data, error } = await this.supabase
      .from('chatty_relationships')
      .select('*')
      .eq('character_id', characterId);

    if (error) throw new Error(`Failed to get relationships: ${error.message}`);

    return data.map(rel => ({
      id: rel.id,
      characterId: rel.character_id,
      type: rel.type,
      strength: parseFloat(rel.strength),
      trust: parseFloat(rel.trust),
      lastInteraction: new Date(rel.last_interaction),
      history: rel.history || []
    }));
  }

  async updateRelationship(id: string, updates: Partial<Relationship>): Promise<Relationship | null> {
    const updateData: any = {};

    if (updates.type) updateData.type = updates.type;
    if (updates.strength !== undefined) updateData.strength = updates.strength;
    if (updates.trust !== undefined) updateData.trust = updates.trust;
    if (updates.lastInteraction) updateData.last_interaction = updates.lastInteraction.toISOString();
    if (updates.history) updateData.history = updates.history;

    const { data, error } = await this.supabase
      .from('chatty_relationships')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update relationship: ${error.message}`);
    }

    return {
      id: data.id,
      characterId: data.character_id,
      type: data.type,
      strength: parseFloat(data.strength),
      trust: parseFloat(data.trust),
      lastInteraction: new Date(data.last_interaction),
      history: data.history || []
    };
  }

  // Chat operations
  async createChatMessage(message: Omit<ChatMessage, 'id'>): Promise<ChatMessage> {
    const { data, error } = await this.supabase
      .from('chatty_chat_messages')
      .insert({
        conversation_id: message.conversationId,
        character_id: message.characterId,
        user_id: message.userId,
        content: message.content,
        sender: message.sender,
        message_type: message.messageType,
        timestamp: message.timestamp.toISOString(),
        edited_at: message.editedAt?.toISOString(),
        context: message.context,
        metadata: message.metadata,
        reactions: message.reactions || [],
        thread_id: message.threadId,
        reply_to_id: message.replyToId
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create chat message: ${error.message}`);

    return {
      id: data.id,
      conversationId: data.conversation_id,
      characterId: data.character_id,
      userId: data.user_id,
      content: data.content,
      sender: data.sender,
      messageType: data.message_type,
      timestamp: new Date(data.timestamp),
      editedAt: data.edited_at ? new Date(data.edited_at) : undefined,
      context: data.context,
      metadata: data.metadata,
      reactions: data.reactions || [],
      threadId: data.thread_id,
      replyToId: data.reply_to_id
    };
  }

  async getChatMessages(characterId: string, limit: number = 50): Promise<ChatMessage[]> {
    const { data, error } = await this.supabase
      .from('chatty_chat_messages')
      .select('*')
      .eq('character_id', characterId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`Failed to get chat messages: ${error.message}`);

    return data.map(msg => ({
      id: msg.id,
      conversationId: msg.conversation_id,
      characterId: msg.character_id,
      userId: msg.user_id,
      content: msg.content,
      sender: msg.sender,
      messageType: msg.message_type,
      timestamp: new Date(msg.timestamp),
      editedAt: msg.edited_at ? new Date(msg.edited_at) : undefined,
      context: msg.context,
      metadata: msg.metadata,
      reactions: msg.reactions || [],
      threadId: msg.thread_id,
      replyToId: msg.reply_to_id
    })).reverse(); // Return in chronological order
  }

  async getChatMessagesByConversation(conversationId: string, limit: number = 50, offset: number = 0): Promise<ChatMessage[]> {
    const { data, error } = await this.supabase
      .from('chatty_chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('timestamp', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to get conversation messages: ${error.message}`);

    return data.map(msg => ({
      id: msg.id,
      conversationId: msg.conversation_id,
      characterId: msg.character_id,
      userId: msg.user_id,
      content: msg.content,
      sender: msg.sender,
      messageType: msg.message_type,
      timestamp: new Date(msg.timestamp),
      editedAt: msg.edited_at ? new Date(msg.edited_at) : undefined,
      context: msg.context,
      metadata: msg.metadata,
      reactions: msg.reactions || [],
      threadId: msg.thread_id,
      replyToId: msg.reply_to_id
    }));
  }

  // Conversation operations
  async createConversation(conversation: Omit<Conversation, 'id'>): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from('chatty_conversations')
      .insert({
        character_id: conversation.characterId,
        user_id: conversation.userId,
        title: conversation.title,
        started_at: conversation.startedAt.toISOString(),
        last_message_at: conversation.lastMessageAt.toISOString(),
        message_count: conversation.messageCount,
        status: conversation.status,
        tags: conversation.tags,
        summary: conversation.summary,
        participants: conversation.participants,
        metadata: conversation.metadata
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create conversation: ${error.message}`);

    return {
      id: data.id,
      characterId: data.character_id,
      userId: data.user_id,
      title: data.title,
      startedAt: new Date(data.started_at),
      lastMessageAt: new Date(data.last_message_at),
      messageCount: data.message_count,
      status: data.status,
      tags: data.tags || [],
      summary: data.summary,
      participants: data.participants || [],
      metadata: data.metadata || {}
    };
  }

  async getConversation(id: string): Promise<Conversation | null> {
    const { data, error } = await this.supabase
      .from('chatty_conversations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get conversation: ${error.message}`);
    }

    return {
      id: data.id,
      characterId: data.character_id,
      userId: data.user_id,
      title: data.title,
      startedAt: new Date(data.started_at),
      lastMessageAt: new Date(data.last_message_at),
      messageCount: data.message_count,
      status: data.status,
      tags: data.tags || [],
      summary: data.summary,
      participants: data.participants || [],
      metadata: data.metadata || {}
    };
  }

  async getConversationsByUser(userId: string): Promise<Conversation[]> {
    const { data, error } = await this.supabase
      .from('chatty_conversations')
      .select('*')
      .eq('user_id', userId)
      .order('last_message_at', { ascending: false });

    if (error) throw new Error(`Failed to get conversations: ${error.message}`);

    return data.map(conv => ({
      id: conv.id,
      characterId: conv.character_id,
      userId: conv.user_id,
      title: conv.title,
      startedAt: new Date(conv.started_at),
      lastMessageAt: new Date(conv.last_message_at),
      messageCount: conv.message_count,
      status: conv.status,
      tags: conv.tags || [],
      summary: conv.summary,
      participants: conv.participants || [],
      metadata: conv.metadata || {}
    }));
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | null> {
    const updateData: any = {};

    if (updates.title) updateData.title = updates.title;
    if (updates.lastMessageAt) updateData.last_message_at = updates.lastMessageAt.toISOString();
    if (updates.messageCount !== undefined) updateData.message_count = updates.messageCount;
    if (updates.status) updateData.status = updates.status;
    if (updates.tags) updateData.tags = updates.tags;
    if (updates.summary) updateData.summary = updates.summary;
    if (updates.participants) updateData.participants = updates.participants;
    if (updates.metadata) updateData.metadata = updates.metadata;

    const { data, error } = await this.supabase
      .from('chatty_conversations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update conversation: ${error.message}`);
    }

    return {
      id: data.id,
      characterId: data.character_id,
      userId: data.user_id,
      title: data.title,
      startedAt: new Date(data.started_at),
      lastMessageAt: new Date(data.last_message_at),
      messageCount: data.message_count,
      status: data.status,
      tags: data.tags || [],
      summary: data.summary,
      participants: data.participants || [],
      metadata: data.metadata || {}
    };
  }

  async deleteConversation(id: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_conversations')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete conversation: ${error.message}`);
    return true;
  }

  // Auth operations
  async createAuthToken(token: Omit<AuthToken, 'id'>): Promise<AuthToken> {
    const { data, error } = await this.supabase
      .from('chatty_auth_tokens')
      .insert({
        user_id: token.userId,
        token: token.token,
        expires_at: token.expiresAt.toISOString()
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create auth token: ${error.message}`);

    return {
      id: data.id,
      userId: data.user_id,
      token: data.token,
      expiresAt: new Date(data.expires_at),
      createdAt: new Date(data.created_at)
    };
  }

  async getAuthToken(token: string): Promise<AuthToken | null> {
    const { data, error } = await this.supabase
      .from('chatty_auth_tokens')
      .select('*')
      .eq('token', token)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get auth token: ${error.message}`);
    }

    return {
      id: data.id,
      userId: data.user_id,
      token: data.token,
      expiresAt: new Date(data.expires_at),
      createdAt: new Date(data.created_at)
    };
  }

  async deleteAuthToken(token: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_auth_tokens')
      .delete()
      .eq('token', token);

    if (error) throw new Error(`Failed to delete auth token: ${error.message}`);
    return true;
  }

  // Utility methods
  async seedSampleData(): Promise<void> {
    // This would seed sample data similar to InMemoryStorage
    // For now, we'll keep it simple
    console.log('✅ Supabase storage initialized - no sample data seeded');
  }

  async clearAll(): Promise<void> {
    // Clear all data in reverse dependency order
    await this.supabase.from('chatty_auth_tokens').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_chat_messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_conversations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_memories').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_relationships').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_characters').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await this.supabase.from('chatty_users').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  }

  getStats(): Record<string, number> {
    // This would require separate queries to count each table
    // For now, return empty stats
    return {
      users: 0,
      characters: 0,
      memories: 0,
      relationships: 0,
      chatMessages: 0,
      conversations: 0,
      authTokens: 0,
      lifeEvents: 0,
      simulationStates: 0,
      autonomousActions: 0
    };
  }

  // =====================================================
  // LIFE SIMULATION METHODS
  // =====================================================

  // Life Events
  async createLifeEvent(event: Omit<LifeEvent, 'id'>): Promise<LifeEvent> {
    const { data, error } = await this.supabase
      .from('chatty_life_events')
      .insert({
        character_id: event.characterId,
        type: event.type,
        description: event.description,
        impact: event.impact,
        importance: event.importance,
        related_memories: event.relatedMemories
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create life event: ${error.message}`);

    return {
      id: data.id,
      characterId: data.character_id,
      type: data.type,
      description: data.description,
      impact: data.impact,
      timestamp: new Date(data.created_at),
      importance: parseFloat(data.importance),
      relatedMemories: data.related_memories || []
    };
  }

  async getLifeEventsByCharacter(characterId: string, limit: number = 50): Promise<LifeEvent[]> {
    const { data, error } = await this.supabase
      .from('chatty_life_events')
      .select('*')
      .eq('character_id', characterId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`Failed to get life events: ${error.message}`);

    return data.map(event => ({
      id: event.id,
      characterId: event.character_id,
      type: event.type,
      description: event.description,
      impact: event.impact,
      timestamp: new Date(event.created_at),
      importance: parseFloat(event.importance),
      relatedMemories: event.related_memories || []
    }));
  }

  async updateLifeEvent(id: string, updates: Partial<LifeEvent>): Promise<LifeEvent | null> {
    const updateData: any = {};

    if (updates.type) updateData.type = updates.type;
    if (updates.description) updateData.description = updates.description;
    if (updates.impact !== undefined) updateData.impact = updates.impact;
    if (updates.importance !== undefined) updateData.importance = updates.importance;
    if (updates.relatedMemories) updateData.related_memories = updates.relatedMemories;

    const { data, error } = await this.supabase
      .from('chatty_life_events')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update life event: ${error.message}`);
    }

    return {
      id: data.id,
      characterId: data.character_id,
      type: data.type,
      description: data.description,
      impact: data.impact,
      timestamp: new Date(data.created_at),
      importance: parseFloat(data.importance),
      relatedMemories: data.related_memories || []
    };
  }

  async deleteLifeEvent(id: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_life_events')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete life event: ${error.message}`);
    return true;
  }

  // Simulation State
  async createSimulationState(state: SimulationStatus): Promise<SimulationStatus> {
    const { data, error } = await this.supabase
      .from('chatty_simulation_state')
      .upsert({
        character_id: state.characterId,
        last_simulation: state.lastSimulation.toISOString(),
        simulation_age_days: state.simulationAge,
        pending_events_count: state.pendingEventsCount,
        next_simulation_due: state.nextSimulationDue.toISOString(),
        health_snapshot: state.healthStatus,
        relationship_summary: state.relationshipSummary
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create simulation state: ${error.message}`);

    return {
      characterId: data.character_id,
      lastSimulation: new Date(data.last_simulation),
      simulationAge: data.simulation_age_days,
      pendingEventsCount: data.pending_events_count,
      nextSimulationDue: new Date(data.next_simulation_due),
      healthStatus: data.health_snapshot,
      relationshipSummary: data.relationship_summary
    };
  }

  async getSimulationState(characterId: string): Promise<SimulationStatus | null> {
    const { data, error } = await this.supabase
      .from('chatty_simulation_state')
      .select('*')
      .eq('character_id', characterId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get simulation state: ${error.message}`);
    }

    return {
      characterId: data.character_id,
      lastSimulation: new Date(data.last_simulation),
      simulationAge: data.simulation_age_days,
      pendingEventsCount: data.pending_events_count,
      nextSimulationDue: new Date(data.next_simulation_due),
      healthStatus: data.health_snapshot,
      relationshipSummary: data.relationship_summary
    };
  }

  async updateSimulationState(characterId: string, updates: Partial<SimulationStatus>): Promise<SimulationStatus | null> {
    const updateData: any = {};

    if (updates.lastSimulation) updateData.last_simulation = updates.lastSimulation.toISOString();
    if (updates.simulationAge !== undefined) updateData.simulation_age_days = updates.simulationAge;
    if (updates.pendingEventsCount !== undefined) updateData.pending_events_count = updates.pendingEventsCount;
    if (updates.nextSimulationDue) updateData.next_simulation_due = updates.nextSimulationDue.toISOString();
    if (updates.healthStatus) updateData.health_snapshot = updates.healthStatus;
    if (updates.relationshipSummary !== undefined) updateData.relationship_summary = updates.relationshipSummary;

    const { data, error } = await this.supabase
      .from('chatty_simulation_state')
      .update(updateData)
      .eq('character_id', characterId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update simulation state: ${error.message}`);
    }

    return {
      characterId: data.character_id,
      lastSimulation: new Date(data.last_simulation),
      simulationAge: data.simulation_age_days,
      pendingEventsCount: data.pending_events_count,
      nextSimulationDue: new Date(data.next_simulation_due),
      healthStatus: data.health_snapshot,
      relationshipSummary: data.relationship_summary
    };
  }

  // Autonomous Actions
  async createAutonomousAction(action: Omit<AutonomousAction, 'id'>): Promise<AutonomousAction> {
    const { data, error } = await this.supabase
      .from('chatty_autonomous_actions')
      .insert({
        character_id: action.characterId,
        user_id: action.userId,
        type: action.type,
        content: action.content,
        priority: action.priority,
        context: action.context,
        executed: action.executed,
        result: action.result
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create autonomous action: ${error.message}`);

    return {
      id: data.id,
      characterId: data.character_id,
      userId: data.user_id,
      type: data.type,
      content: data.content,
      priority: parseFloat(data.priority),
      context: data.context,
      timestamp: new Date(data.created_at),
      executed: data.executed,
      result: data.result
    };
  }

  async getAutonomousActionsByCharacter(characterId: string, limit: number = 50): Promise<AutonomousAction[]> {
    const { data, error } = await this.supabase
      .from('chatty_autonomous_actions')
      .select('*')
      .eq('character_id', characterId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`Failed to get autonomous actions: ${error.message}`);

    return data.map(action => ({
      id: action.id,
      characterId: action.character_id,
      userId: action.user_id,
      type: action.type,
      content: action.content,
      priority: parseFloat(action.priority),
      context: action.context,
      timestamp: new Date(action.created_at),
      executed: action.executed,
      result: action.result
    }));
  }

  async getPendingAutonomousActions(characterId: string): Promise<AutonomousAction[]> {
    const { data, error } = await this.supabase
      .from('chatty_autonomous_actions')
      .select('*')
      .eq('character_id', characterId)
      .eq('executed', false)
      .order('priority', { ascending: false });

    if (error) throw new Error(`Failed to get pending autonomous actions: ${error.message}`);

    return data.map(action => ({
      id: action.id,
      characterId: action.character_id,
      userId: action.user_id,
      type: action.type,
      content: action.content,
      priority: parseFloat(action.priority),
      context: action.context,
      timestamp: new Date(action.created_at),
      executed: action.executed,
      result: action.result
    }));
  }

  async updateAutonomousAction(id: string, updates: Partial<AutonomousAction>): Promise<AutonomousAction | null> {
    const updateData: any = {};

    if (updates.type) updateData.type = updates.type;
    if (updates.content) updateData.content = updates.content;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.context !== undefined) updateData.context = updates.context;
    if (updates.executed !== undefined) updateData.executed = updates.executed;
    if (updates.result !== undefined) updateData.result = updates.result;

    const { data, error } = await this.supabase
      .from('chatty_autonomous_actions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to update autonomous action: ${error.message}`);
    }

    return {
      id: data.id,
      characterId: data.character_id,
      userId: data.user_id,
      type: data.type,
      content: data.content,
      priority: parseFloat(data.priority),
      context: data.context,
      timestamp: new Date(data.created_at),
      executed: data.executed,
      result: data.result
    };
  }

  async markAutonomousActionExecuted(id: string, result?: any): Promise<boolean> {
    const { error } = await this.supabase
      .from('chatty_autonomous_actions')
      .update({
        executed: true,
        result
      })
      .eq('id', id);

    if (error) throw new Error(`Failed to mark autonomous action executed: ${error.message}`);
    return true;
  }
}