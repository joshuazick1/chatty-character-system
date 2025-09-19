import { SupabaseStorage } from '../../storage/SupabaseStorage';
import { SupabaseClient } from '@supabase/supabase-js';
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
} from '../../types';

// Mock Supabase client
jest.mock('@supabase/supabase-js');
jest.mock('../../config/supabase');

describe('SupabaseStorage', () => {
  let storage: SupabaseStorage;
  let mockSupabase: any;

  // Test data fixtures
  const mockCharacterData = {
    userId: 'user-1',
    name: 'Test Character',
    age: 25,
    gender: 'female' as const,
    personality: {
      traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
      values: ['creativity'],
      motivations: ['helping others'],
      fears: ['failure'],
      goals: ['build connections']
    },
    physical: {
      height: 165,
      weight: 60,
      build: 'mesomorph' as const,
      hair: { color: 'brown', style: 'long', length: 'shoulder' },
      eyes: { color: 'blue', shape: 'round' },
      skin: { tone: 'fair', type: 'normal' },
      measurements: { chest: 85, waist: 65, hips: 90, thigh: 50, arm: 25 },
      health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
      injuries: [],
      adaptations: [],
      functionalCapabilities: {
        mobility: 95,
        strength: 85,
        dexterity: 90,
        endurance: 88,
        sensory: 100,
        limitations: [],
        adaptations: []
      }
    },
    memories: [],
    relationships: []
  };

  const mockDbCharacterResponse = {
    id: 'char-1',
    user_id: 'user-1',
    name: 'Test Character',
    age: 25,
    gender: 'female',
    personality: mockCharacterData.personality,
    physical_attributes: mockCharacterData.physical,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  };

  const mockUserData = {
    email: 'test@example.com',
    username: 'testuser',
    password: 'hashedpassword123'
  };

  const mockDbUserResponse = {
    id: 'user-1',
    email: 'test@example.com',
    username: 'testuser',
    password_hash: 'hashedpassword123',
    created_at: '2023-01-01T00:00:00Z',
    last_login: '2023-01-01T00:00:00Z'
  };

  const mockMemoryData = {
    type: 'experience' as const,
    content: 'Had a great conversation about art',
    emotionalImpact: 0.8,
    importance: 0.7,
    timestamp: new Date('2023-01-01T12:00:00Z'),
    tags: ['char-1', 'art', 'positive'],
    relatedMemories: [],
    accessCount: 0,
    decayRate: 0.1,
    consolidationLevel: 1.0,
    originalImportance: 0.7
  };

  const mockDbMemoryResponse = {
    id: 'mem-1',
    character_id: 'char-1',
    type: 'experience',
    content: 'Had a great conversation about art',
    emotional_impact: '0.8',
    importance: '0.7',
    timestamp: '2023-01-01T12:00:00Z',
    tags: ['char-1', 'art', 'positive'],
    related_memories: [],
    last_accessed: null,
    access_count: 0,
    decay_rate: 0.1,
    consolidation_level: 1.0,
    original_importance: 0.7
  };

  // Helper to create comprehensive mock chain
  const createMockChain = (response: any, error: any = null) => {
    // Ensure response is properly formatted - preserve arrays
    const mockData = error ? null : response;
    
    // Create the terminal result that resolves to the mock data
    const terminalResult = { data: mockData, error };
    
    // Create a chainable mock that implements all Supabase query methods
    const chainable: any = {
      // Terminal methods that return the final result
      single: jest.fn().mockResolvedValue(terminalResult),
      then: jest.fn().mockResolvedValue(terminalResult),
      
      // Query builder methods - all return this chainable instance
      eq: jest.fn(),
      neq: jest.fn(), 
      order: jest.fn(),
      limit: jest.fn(),
      range: jest.fn(),
      or: jest.fn(),
      lt: jest.fn(),
      gt: jest.fn(),
      gte: jest.fn(),
      lte: jest.fn(),
      in: jest.fn(),
      contains: jest.fn(),
      select: jest.fn(),
      
      // For direct promise resolution (makes the chain thenable)
      data: mockData,
      error: error
    };
    
    // Make all chainable methods return the same instance
    Object.keys(chainable).forEach(key => {
      if (typeof chainable[key] === 'function' && key !== 'single' && key !== 'then') {
        chainable[key].mockReturnValue(chainable);
      }
    });
    
    // Make the chainable object itself a promise that resolves to terminalResult
    // This handles cases where the chain is awaited directly without .single()
    chainable.then = jest.fn().mockImplementation((onResolve) => {
      return Promise.resolve(terminalResult).then(onResolve);
    });
    
    return {
      // Main operations
      select: jest.fn().mockReturnValue(chainable),
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue(chainable),
        single: jest.fn().mockResolvedValue(terminalResult)
      }),
       update: jest.fn().mockReturnValue(chainable),
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ data: null, error }),
        neq: jest.fn().mockResolvedValue({ data: null, error })
      }),
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue(chainable),
        single: jest.fn().mockResolvedValue(terminalResult)
      }),
      
      // Direct access to chain methods
      eq: chainable.eq,
      neq: chainable.neq,
      order: chainable.order,
      limit: chainable.limit,
      range: chainable.range,
      or: chainable.or,
      lt: chainable.lt,
      gt: chainable.gt,
      gte: chainable.gte,
      lte: chainable.lte,
      in: chainable.in,
      contains: chainable.contains,
      single: chainable.single,
      then: chainable.then,
      data: chainable.data,
      error: chainable.error
    };
  };

  beforeEach(() => {
    // Create a comprehensive mock for Supabase client
    mockSupabase = {
      from: jest.fn()
    };

    // Mock the createSupabaseClient function
    const mockCreateSupabaseClient = jest.fn().mockReturnValue(mockSupabase);
    require('../../config/supabase').createSupabaseClient = mockCreateSupabaseClient;

    storage = new SupabaseStorage(mockSupabase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with provided Supabase client', () => {
      const customClient = {} as SupabaseClient;
      const storageWithClient = new SupabaseStorage(customClient);
      expect(storageWithClient).toBeDefined();
    });

    it('should create default Supabase client when none provided', () => {
      const storageDefault = new SupabaseStorage();
      expect(storageDefault).toBeDefined();
    });
  });

  describe('Character Operations', () => {
    beforeEach(() => {
      // Mock getMemoriesByCharacter and getRelationshipsByCharacter
      jest.spyOn(storage, 'getMemoriesByCharacter').mockResolvedValue([]);
      jest.spyOn(storage, 'getRelationshipsByCharacter').mockResolvedValue([]);
    });

    describe('createCharacter', () => {
      it('should create a character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbCharacterResponse));

        const result = await storage.createCharacter(mockCharacterData);

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(result).toEqual({
          id: 'char-1',
          userId: 'user-1',
          name: 'Test Character',
          age: 25,
          gender: 'female',
          personality: mockCharacterData.personality,
          physical: mockCharacterData.physical,
          memories: [],
          relationships: [],
          createdAt: new Date('2023-01-01T00:00:00Z'),
          updatedAt: new Date('2023-01-01T00:00:00Z')
        });
      });

      it('should handle character creation errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database connection failed' }));

        await expect(storage.createCharacter(mockCharacterData))
          .rejects.toThrow('Failed to create character: Database connection failed');
      });
    });

    describe('getCharacter', () => {
      it('should get a character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbCharacterResponse));

        const result = await storage.getCharacter('char-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(result).toEqual({
          id: 'char-1',
          userId: 'user-1',
          name: 'Test Character',
          age: 25,
          gender: 'female',
          personality: mockCharacterData.personality,
          physical: mockCharacterData.physical,
          memories: [],
          relationships: [],
          createdAt: new Date('2023-01-01T00:00:00Z'),
          updatedAt: new Date('2023-01-01T00:00:00Z')
        });
      });

      it('should return null for non-existent character', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.getCharacter('non-existent');
        expect(result).toBeNull();
      });

      it('should handle get character errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getCharacter('char-1'))
          .rejects.toThrow('Failed to get character: Database error');
      });
    });

    describe('getCharactersByUser', () => {
      it('should get characters by user successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain([mockDbCharacterResponse]));

        const result = await storage.getCharactersByUser('user-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('char-1');
      });

      it('should handle get characters by user errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getCharactersByUser('user-1'))
          .rejects.toThrow('Failed to get characters: Database error');
      });
    });

    describe('updateCharacter', () => {
      it('should update character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain({
          ...mockDbCharacterResponse,
          name: 'Updated Character'
        }));

        const result = await storage.updateCharacter('char-1', { name: 'Updated Character' });

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(result?.name).toBe('Updated Character');
      });

      it('should return null for non-existent character update', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.updateCharacter('non-existent', { name: 'Updated' });
        expect(result).toBeNull();
      });

      it('should handle character update errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Update failed' }));

        await expect(storage.updateCharacter('char-1', { name: 'Updated' }))
          .rejects.toThrow('Failed to update character: Update failed');
      });

      it('should update all character fields', async () => {
        const updatedData = {
          ...mockDbCharacterResponse,
          name: 'New Name',
          age: 30,
          gender: 'male' as const,
          personality: { ...mockCharacterData.personality, traits: { ...mockCharacterData.personality.traits, openness: 0.9 } },
          physical_attributes: { ...mockCharacterData.physical, height: 180 }
        };

        mockSupabase.from.mockReturnValue(createMockChain(updatedData));

        const updates = {
          name: 'New Name',
          age: 30,
          gender: 'male' as const,
          personality: updatedData.personality,
          physical: updatedData.physical_attributes
        };

        const result = await storage.updateCharacter('char-1', updates);

        expect(result?.name).toBe('New Name');
        expect(result?.age).toBe(30);
        expect(result?.gender).toBe('male');
      });
    });

    describe('deleteCharacter', () => {
      it('should delete character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null));

        const result = await storage.deleteCharacter('char-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(result).toBe(true);
      });

      it('should handle character deletion errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Delete failed' }));

        await expect(storage.deleteCharacter('char-1'))
          .rejects.toThrow('Failed to delete character: Delete failed');
      });
    });
  });

  describe('User Operations', () => {
    describe('createUser', () => {
      it('should create user successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbUserResponse));

        const result = await storage.createUser(mockUserData);

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_users');
        expect(result).toEqual({
          id: 'user-1',
          email: 'test@example.com',
          username: 'testuser',
          password: 'hashedpassword123',
          createdAt: new Date('2023-01-01T00:00:00Z'),
          lastLogin: new Date('2023-01-01T00:00:00Z')
        });
      });

      it('should handle user creation errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Email already exists' }));

        await expect(storage.createUser(mockUserData))
          .rejects.toThrow('Failed to create user: Email already exists');
      });
    });

    describe('getUser', () => {
      it('should get user successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbUserResponse));

        const result = await storage.getUser('user-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_users');
        expect(result?.id).toBe('user-1');
        expect(result?.email).toBe('test@example.com');
      });

      it('should return null for non-existent user', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.getUser('non-existent');
        expect(result).toBeNull();
      });

      it('should handle get user errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getUser('user-1'))
          .rejects.toThrow('Failed to get user: Database error');
      });
    });

    describe('getUserByEmail', () => {
      it('should get user by email successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbUserResponse));

        const result = await storage.getUserByEmail('test@example.com');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_users');
        expect(result?.email).toBe('test@example.com');
      });

      it('should return null for non-existent email', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.getUserByEmail('nonexistent@example.com');
        expect(result).toBeNull();
      });

      it('should handle get user by email errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getUserByEmail('test@example.com'))
          .rejects.toThrow('Failed to get user by email: Database error');
      });
    });

    describe('updateUser', () => {
      it('should update user successfully', async () => {
        const updatedUser = { ...mockDbUserResponse, username: 'newusername' };
        mockSupabase.from.mockReturnValue(createMockChain(updatedUser));

        const result = await storage.updateUser('user-1', { username: 'newusername' });

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_users');
        expect(result?.username).toBe('newusername');
      });

      it('should return null for non-existent user update', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.updateUser('non-existent', { username: 'newusername' });
        expect(result).toBeNull();
      });

      it('should handle user update errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Update failed' }));

        await expect(storage.updateUser('user-1', { username: 'newusername' }))
          .rejects.toThrow('Failed to update user: Update failed');
      });

      it('should update all user fields', async () => {
        const updatedUser = {
          ...mockDbUserResponse,
          email: 'newemail@example.com',
          username: 'newusername',
          password_hash: 'newhashedpassword',
          last_login: '2023-02-01T00:00:00Z'
        };

        mockSupabase.from.mockReturnValue(createMockChain(updatedUser));

        const updates = {
          email: 'newemail@example.com',
          username: 'newusername',
          password: 'newhashedpassword',
          lastLogin: new Date('2023-02-01T00:00:00Z')
        };

        const result = await storage.updateUser('user-1', updates);

        expect(result?.email).toBe('newemail@example.com');
        expect(result?.username).toBe('newusername');
        expect(result?.password).toBe('newhashedpassword');
        expect(result?.lastLogin).toEqual(new Date('2023-02-01T00:00:00Z'));
      });
    });
  });

  describe('Memory Operations', () => {
    describe('createMemory', () => {
      it('should create memory successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbMemoryResponse));

        const result = await storage.createMemory(mockMemoryData);

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result).toEqual({
          id: 'mem-1',
          type: 'experience',
          content: 'Had a great conversation about art',
          emotionalImpact: 0.8,
          importance: 0.7,
          timestamp: new Date('2023-01-01T12:00:00Z'),
          tags: ['char-1', 'art', 'positive'],
          relatedMemories: [],
          lastAccessed: undefined,
          accessCount: 0,
          decayRate: 0.1,
          consolidationLevel: 1.0,
          originalImportance: 0.7
        });
      });

      it('should handle memory creation errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.createMemory(mockMemoryData))
          .rejects.toThrow('Failed to create memory: Database error');
      });
    });

    describe('getMemoriesByCharacter', () => {
      beforeEach(() => {
        // Remove the mock to test the actual method
        jest.restoreAllMocks();
      });

      it('should get memories by character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain([mockDbMemoryResponse]));

        const result = await storage.getMemoriesByCharacter('char-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('mem-1');
      });

      it('should handle get memories by character errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getMemoriesByCharacter('char-1'))
          .rejects.toThrow('Failed to get memories: Database error');
      });
    });

    describe('getMemory', () => {
      it('should get memory successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbMemoryResponse));

        const result = await storage.getMemory('mem-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result?.id).toBe('mem-1');
        expect(result?.content).toBe('Had a great conversation about art');
      });

      it('should return null for non-existent memory', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.getMemory('non-existent');
        expect(result).toBeNull();
      });

      it('should handle get memory errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getMemory('mem-1'))
          .rejects.toThrow('Failed to get memory: Database error');
      });
    });

    describe('updateMemory', () => {
      it('should update memory successfully', async () => {
        const updatedMemory = { ...mockDbMemoryResponse, content: 'Updated memory content' };
        mockSupabase.from.mockReturnValue(createMockChain(updatedMemory));

        const result = await storage.updateMemory('mem-1', { content: 'Updated memory content' });

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result?.content).toBe('Updated memory content');
      });

      it('should return null for non-existent memory update', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.updateMemory('non-existent', { content: 'Updated' });
        expect(result).toBeNull();
      });

      it('should handle memory update errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Update failed' }));

        await expect(storage.updateMemory('mem-1', { content: 'Updated' }))
          .rejects.toThrow('Failed to update memory: Update failed');
      });

      it('should update all memory fields', async () => {
        const updatedMemory = {
          ...mockDbMemoryResponse,
          type: 'reflection',
          content: 'New content',
          emotional_impact: '0.9',
          importance: '0.8',
          timestamp: '2023-02-01T12:00:00Z',
          tags: ['new', 'tags'],
          related_memories: ['rel-1'],
          last_accessed: '2023-02-01T13:00:00Z',
          access_count: 5,
          decay_rate: 0.2,
          consolidation_level: 0.8,
          original_importance: 0.8
        };

        mockSupabase.from.mockReturnValue(createMockChain(updatedMemory));

        const updates = {
          type: 'event' as const,
          content: 'New content',
          emotionalImpact: 0.9,
          importance: 0.8,
          timestamp: new Date('2023-02-01T12:00:00Z'),
          tags: ['new', 'tags'],
          relatedMemories: ['rel-1'],
          lastAccessed: new Date('2023-02-01T13:00:00Z'),
          accessCount: 5,
          decayRate: 0.2,
          consolidationLevel: 0.8,
          originalImportance: 0.8
        };

        const result = await storage.updateMemory('mem-1', updates);

        expect(result?.type).toBe('reflection');
        expect(result?.content).toBe('New content');
        expect(result?.emotionalImpact).toBe(0.9);
        expect(result?.importance).toBe(0.8);
        expect(result?.accessCount).toBe(5);
      });
    });

    describe('deleteMemory', () => {
      it('should delete memory successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null));

        const result = await storage.deleteMemory('mem-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result).toBe(true);
      });

      it('should handle memory deletion errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Delete failed' }));

        await expect(storage.deleteMemory('mem-1'))
          .rejects.toThrow('Failed to delete memory: Delete failed');
      });
    });

    describe('updateMemoriesBatch', () => {
      beforeEach(() => {
        // Mock updateMemory for batch operations
        jest.spyOn(storage, 'updateMemory')
          .mockResolvedValueOnce({ ...mockMemoryData, id: 'mem-1', content: 'Updated 1' } as Memory)
          .mockResolvedValueOnce({ ...mockMemoryData, id: 'mem-2', content: 'Updated 2' } as Memory)
          .mockResolvedValueOnce(null);
      });

      it('should update memories in batch successfully', async () => {
        const updates = [
          { id: 'mem-1', updates: { content: 'Updated 1' } },
          { id: 'mem-2', updates: { content: 'Updated 2' } },
          { id: 'mem-3', updates: { content: 'Updated 3' } }
        ];

        const result = await storage.updateMemoriesBatch(updates);

        expect(result).toHaveLength(2); // Only successful updates
        expect(result[0].content).toBe('Updated 1');
        expect(result[1].content).toBe('Updated 2');
      });
    });

    describe('getMemoriesNeedingAging', () => {
      it('should get memories needing aging successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain([mockDbMemoryResponse]));

        const result = await storage.getMemoriesNeedingAging('char-1', 30);

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('mem-1');
      });

      it('should handle get memories needing aging errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getMemoriesNeedingAging('char-1', 30))
          .rejects.toThrow('Failed to get memories needing aging: Database error');
      });
    });

    describe('archiveOldMemories', () => {
      it('should archive old memories successfully', async () => {
        const memoriesToArchive = [
          { id: 'mem-1', tags: ['old'], importance: 0.05 },
          { id: 'mem-2', tags: [], importance: 0.08 }
        ];

        // Mock select operation to return memories to archive
        const selectMock = createMockChain(memoriesToArchive);
        
        // Mock update operations to succeed
        const updateMock = createMockChain(null);
        
        mockSupabase.from
          .mockReturnValueOnce(selectMock)  // First call for select
          .mockReturnValue(updateMock);     // Subsequent calls for updates

        const result = await storage.archiveOldMemories('char-1', 90);

        expect(result).toBe(2); // Both memories archived
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
      });

      it('should return 0 when no memories need archiving', async () => {
        mockSupabase.from.mockReturnValue(createMockChain([]));

        const result = await storage.archiveOldMemories('char-1', 90);

        expect(result).toBe(0);
      });

      it('should handle archive memories errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.archiveOldMemories('char-1', 90))
          .rejects.toThrow('Failed to get memories for archiving: Database error');
      });

       it('should handle partial archiving failures', async () => {
         const memoriesToArchive = [
           { id: 'mem-1', tags: ['old'], importance: 0.05 },
           { id: 'mem-2', tags: [], importance: 0.08 }
         ];

         // Mock select to return memories
         const selectMock = createMockChain(memoriesToArchive);
         
         // Mock first update to succeed
         const firstUpdateMock = createMockChain(null); // Success (no error)
         
         // Mock second update to fail  
         const secondUpdateMock = createMockChain(null, { message: 'Update failed' });

         mockSupabase.from
           .mockReturnValueOnce(selectMock)
           .mockReturnValueOnce(firstUpdateMock)
           .mockReturnValueOnce(secondUpdateMock);

         const result = await storage.archiveOldMemories('char-1', 90);

         expect(result).toBe(1); // Only one memory archived successfully
       });
    });
  });

  describe('Relationship Operations', () => {
    const mockRelationshipData = {
      characterId: 'char-1',
      type: 'friend' as const,
      strength: 0.8,
      trust: 0.7,
      lastInteraction: new Date('2023-01-01T12:00:00Z'),
      history: [
        {
          id: 'event-1',
          type: 'positive' as const,
          description: 'Met at coffee shop',
          impact: 0.3,
          timestamp: new Date('2023-01-01T10:00:00Z')
        },
        {
          id: 'event-2', 
          type: 'positive' as const,
          description: 'Shared interests in art',
          impact: 0.2,
          timestamp: new Date('2023-01-01T11:00:00Z')
        }
      ]
    };

    const mockDbRelationshipResponse = {
      id: 'rel-1',
      character_id: 'char-1',
      type: 'friend',
      strength: '0.8',
      trust: '0.7',
      last_interaction: '2023-01-01T12:00:00Z',
      history: [
        {
          id: 'event-1',
          type: 'positive',
          description: 'Met at coffee shop',
          impact: 0.3,
          timestamp: new Date('2023-01-01T10:00:00Z')
        },
        {
          id: 'event-2',
          type: 'positive', 
          description: 'Shared interests in art',
          impact: 0.2,
          timestamp: new Date('2023-01-01T11:00:00Z')
        }
      ]
    };

    describe('createRelationship', () => {
      it('should create relationship successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(mockDbRelationshipResponse));

        const result = await storage.createRelationship(mockRelationshipData);

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_relationships');
        expect(result).toEqual({
          id: 'rel-1',
          characterId: 'char-1',
          type: 'friend',
          strength: 0.8,
          trust: 0.7,
          lastInteraction: new Date('2023-01-01T12:00:00Z'),
          history: [
            {
              id: 'event-1',
              type: 'positive',
              description: 'Met at coffee shop',
              impact: 0.3,
              timestamp: new Date('2023-01-01T10:00:00Z')
            },
            {
              id: 'event-2',
              type: 'positive',
              description: 'Shared interests in art',
              impact: 0.2,
              timestamp: new Date('2023-01-01T11:00:00Z')
            }
          ]
        });
      });

      it('should handle relationship creation errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.createRelationship(mockRelationshipData))
          .rejects.toThrow('Failed to create relationship: Database error');
      });
    });

    describe('getRelationshipsByCharacter', () => {
      beforeEach(() => {
        // Remove the mock to test the actual method
        jest.restoreAllMocks();
      });

      it('should get relationships by character successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain([mockDbRelationshipResponse]));

        const result = await storage.getRelationshipsByCharacter('char-1');

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_relationships');
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('rel-1');
        expect(result[0].strength).toBe(0.8);
      });

      it('should handle get relationships by character errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Database error' }));

        await expect(storage.getRelationshipsByCharacter('char-1'))
          .rejects.toThrow('Failed to get relationships: Database error');
      });
    });

    describe('updateRelationship', () => {
      it('should update relationship successfully', async () => {
        const updatedRelationship = { ...mockDbRelationshipResponse, strength: '0.9' };
        mockSupabase.from.mockReturnValue(createMockChain(updatedRelationship));

        const result = await storage.updateRelationship('rel-1', { strength: 0.9 });

        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_relationships');
        expect(result?.strength).toBe(0.9);
      });

      it('should return null for non-existent relationship update', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { code: 'PGRST116', message: 'Not found' }));

        const result = await storage.updateRelationship('non-existent', { strength: 0.9 });
        expect(result).toBeNull();
      });

      it('should handle relationship update errors', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null, { message: 'Update failed' }));

        await expect(storage.updateRelationship('rel-1', { strength: 0.9 }))
          .rejects.toThrow('Failed to update relationship: Update failed');
      });

      it('should update all relationship fields', async () => {
        const updatedRelationship = {
          ...mockDbRelationshipResponse,
          type: 'romantic',
          strength: '0.95',
          trust: '0.9',
          last_interaction: '2023-02-01T12:00:00Z',
          history: [
            {
              id: 'event-3',
              type: 'positive',
              description: 'Updated history',
              impact: 0.4,
              timestamp: '2023-02-01T12:00:00Z'
            }
          ]
        };

        mockSupabase.from.mockReturnValue(createMockChain(updatedRelationship));

        const updates = {
          type: 'romantic' as const,
          strength: 0.95,
          trust: 0.9,
          lastInteraction: new Date('2023-02-01T12:00:00Z'),
          history: [
            {
              id: 'event-3',
              type: 'positive' as const,
              description: 'Updated history',
              impact: 0.4,
              timestamp: new Date('2023-02-01T12:00:00Z')
            }
          ]
        };

        const result = await storage.updateRelationship('rel-1', updates);

        expect(result?.type).toBe('romantic');
        expect(result?.strength).toBe(0.95);
        expect(result?.trust).toBe(0.9);
        expect(result?.history).toHaveLength(1);
        expect(result?.history[0].description).toBe('Updated history');
      });
    });
  });

  describe('Utility Methods', () => {
    describe('seedSampleData', () => {
      it('should seed sample data successfully', async () => {
        await expect(storage.seedSampleData()).resolves.not.toThrow();
      });
    });

    describe('clearAll', () => {
      it('should clear all data successfully', async () => {
        mockSupabase.from.mockReturnValue(createMockChain(null));

        await expect(storage.clearAll()).resolves.not.toThrow();
        
        // Verify all tables are cleared
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_auth_tokens');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_chat_messages');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_conversations');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_memories');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_relationships');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_characters');
        expect(mockSupabase.from).toHaveBeenCalledWith('chatty_users');
      });
    });

    describe('getStats', () => {
      it('should return stats object with correct structure', () => {
        const stats = storage.getStats();
        
        expect(typeof stats).toBe('object');
        expect(stats).toHaveProperty('users', 0);
        expect(stats).toHaveProperty('characters', 0);
        expect(stats).toHaveProperty('memories', 0);
        expect(stats).toHaveProperty('relationships', 0);
        expect(stats).toHaveProperty('chatMessages', 0);
        expect(stats).toHaveProperty('conversations', 0);
        expect(stats).toHaveProperty('authTokens', 0);
        expect(stats).toHaveProperty('lifeEvents', 0);
        expect(stats).toHaveProperty('simulationStates', 0);
        expect(stats).toHaveProperty('autonomousActions', 0);
      });
    });
  });

  describe('DatabaseFactory Integration', () => {
    it('should create SupabaseStorage instance via DatabaseFactory', () => {
      const { DatabaseFactory } = require('../../storage/DatabaseInterface');
      const supabaseStorage = DatabaseFactory.create('supabase');
      expect(supabaseStorage).toBeDefined();
      expect(supabaseStorage).toBeInstanceOf(SupabaseStorage);
    });

    it('should throw error for unsupported database type', () => {
      const { DatabaseFactory } = require('../../storage/DatabaseInterface');
      expect(() => DatabaseFactory.create('unsupported' as any)).toThrow('Unknown database type: unsupported');
    });
  });
});