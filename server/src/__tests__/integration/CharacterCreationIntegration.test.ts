import { CharacterCreationService } from '../../services/CharacterCreationService';
import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { CharacterCreationRequest, Character } from '../../types';

describe('Character Creation Integration Tests', () => {
  let dbService: DatabaseService;

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);
  });

  describe('Complete Character Creation Flow', () => {
    it('should create a complete character from request to database storage', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'Alex Thompson',
          age: 28,
          gender: 'male',
          ethnicity: 'caucasian'
        },
        physicalProfile: {
          build: 'mesomorph',
          heightRange: { min: 175, max: 185 },
          fitness: 'active'
        },
        personality: {
          style: 'outgoing and creative, loves meeting new people and trying new things, but can be a bit disorganized at times'
        },
        background: {
          occupation: 'graphic designer',
          lifestyle: 'urban professional',
          medicalHistory: {
            injuries: ['sprained ankle from hiking'],
            conditions: [],
            adaptations: []
          }
        }
      };

      // Step 1: Generate character using CharacterCreationService
      const response = await CharacterCreationService.createCharacter(request);

      expect(response.success).toBe(true);
      expect(response.character).toBeDefined();
      expect(response.generation.confidence).toBeGreaterThan(0);

      // Step 2: Set the user ID (normally done by the API layer)
      const character = response.character;
      character.userId = 'user-123';

      // Step 3: Save to database using DatabaseService
      const characterForDb = {
        userId: character.userId,
        name: character.name,
        age: character.age,
        gender: character.gender,
        personality: character.personality,
        physical: character.physical,
        memories: character.memories,
        relationships: character.relationships
      };
      const savedCharacter = await dbService.createCharacter(characterForDb);

      expect(savedCharacter).toBeDefined();
      expect(savedCharacter.id).toBeDefined();
      expect(savedCharacter.name).toBe('Alex Thompson');
      expect(savedCharacter.age).toBe(28);
      expect(savedCharacter.userId).toBe('user-123');

      // Step 4: Verify character was saved correctly by retrieving it
      const retrievedCharacter = await dbService.getCharacter(savedCharacter.id);

      expect(retrievedCharacter).toBeDefined();
      expect(retrievedCharacter!.name).toBe('Alex Thompson');
      expect(retrievedCharacter!.personality.traits).toBeDefined();
      expect(retrievedCharacter!.physical.height).toBeGreaterThan(0);
      expect(retrievedCharacter!.memories.length).toBeGreaterThan(0);

      // Step 5: Verify character appears in user's character list
      const userCharacters = await dbService.getCharactersByUser('user-123');

      expect(userCharacters).toHaveLength(1);
      expect(userCharacters[0].id).toBe(savedCharacter.id);
    });

    it('should handle character creation with medical history and adaptations', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'Jordan Chen',
          age: 35,
          gender: 'non-binary'
        },
        physicalProfile: {
          build: 'ectomorph',
          fitness: 'moderate'
        },
        personality: {
          style: 'introverted and analytical, prefers deep conversations over small talk'
        },
        background: {
          occupation: 'software engineer',
          lifestyle: 'tech professional',
          medicalHistory: {
            injuries: ['amputated left arm above elbow in car accident'],
            conditions: ['mild anxiety'],
            adaptations: ['uses prosthetic arm for daily tasks']
          }
        }
      };

      // Generate and save character
      const response = await CharacterCreationService.createCharacter(request);
      expect(response.success).toBe(true);

      const character = response.character;
      character.userId = 'user-456';

      const savedCharacter = await dbService.createCharacter(character);

      // Verify medical history is properly handled
      expect(savedCharacter.physical.injuries).toHaveLength(1);
      expect(savedCharacter.physical.injuries[0].type).toBe('amputation');
      expect(savedCharacter.physical.injuries[0].amputation).toBeDefined();
      expect(savedCharacter.physical.adaptations).toContain('Adapted to life with complete amputation');

      // Verify functional capabilities are adjusted
      expect(savedCharacter.physical.functionalCapabilities.mobility).toBeLessThan(100);
      expect(savedCharacter.physical.functionalCapabilities.strength).toBeLessThan(100);
      expect(savedCharacter.physical.functionalCapabilities.limitations).toContain('Limited arm function due to amputation');

      // Verify anthropometric validation caught the amputation impact
      expect(response.generation.anthropometricValidation.functional.valid).toBe(false); // Amputation affects functionality
    });

    it('should create character with realistic anthropometric proportions', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'Maria Rodriguez',
          age: 42,
          gender: 'female'
        },
        physicalProfile: {
          build: 'endomorph',
          heightRange: { min: 160, max: 170 },
          fitness: 'sedentary'
        },
        personality: {
          style: 'warm and compassionate, enjoys helping others and building strong relationships'
        },
        background: {
          occupation: 'teacher',
          lifestyle: 'family-oriented'
        }
      };

      const response = await CharacterCreationService.createCharacter(request);
      expect(response.success).toBe(true);

      const character = response.character;
      character.userId = 'user-789';

      const savedCharacter = await dbService.createCharacter(character);

      // Verify anthropometric proportions are realistic
      const physical = savedCharacter.physical;
      const heightM = physical.height / 100;
      const bmi = physical.weight / (heightM * heightM);

      expect(bmi).toBeGreaterThan(16);
      expect(bmi).toBeLessThan(40);

      // Verify measurements are proportional
      const armLength = physical.measurements.arm ||
        ((physical.measurements.forearm || 0) + (physical.measurements.upperArm || 0));
      expect(armLength).toBeGreaterThan(0);
      expect(physical.measurements.waist || 0).toBeGreaterThan(0);
      expect((physical.measurements.hips || 0) > (physical.measurements.waist || 0)).toBe(true);

      // Verify validation results
      expect(response.generation.anthropometricValidation.overall.valid).toBe(true);
      expect(response.generation.confidence).toBeGreaterThan(70);
    });

    it('should generate appropriate memories based on background', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'David Kim',
          age: 31,
          gender: 'male'
        },
        physicalProfile: {
          build: 'mesomorph',
          fitness: 'athletic'
        },
        personality: {
          style: 'adventurous and open-minded, loves exploring new places and trying new experiences'
        },
        background: {
          occupation: 'photographer',
          lifestyle: 'travel enthusiast',
          medicalHistory: {
            injuries: ['broken leg from skiing accident'],
            conditions: [],
            adaptations: []
          }
        }
      };

      const response = await CharacterCreationService.createCharacter(request);
      expect(response.success).toBe(true);

      const character = response.character;
      character.userId = 'user-101';

      const savedCharacter = await dbService.createCharacter(character);

      // Verify memories were generated
      expect(savedCharacter.memories.length).toBeGreaterThan(0);

      // Check for occupation-related memory
      const occupationMemory = savedCharacter.memories.find(m =>
        m.content.includes('photographer') || m.tags.includes('photographer')
      );
      expect(occupationMemory).toBeDefined();

      // Check for injury-related memory
      const injuryMemory = savedCharacter.memories.find(m =>
        m.content.includes('injury') || m.tags.includes('injury')
      );
      expect(injuryMemory).toBeDefined();

      // Check for personality-related memory
      const personalityMemory = savedCharacter.memories.find(m =>
        m.tags.includes('personality') || m.tags.includes('openness')
      );
      expect(personalityMemory).toBeDefined();
    });

    it('should handle edge cases and validation failures gracefully', async () => {
      // Create a request that might cause validation issues
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'Test Character',
          age: 25,
          gender: 'female'
        },
        physicalProfile: {
          build: 'custom', // This might cause issues
          fitness: 'moderate'
        },
        personality: {
          style: 'balanced personality with no strong traits'
        },
        background: {
          occupation: 'unemployed',
          lifestyle: 'minimal'
        }
      };

      const response = await CharacterCreationService.createCharacter(request);

      // Should still succeed even with potential edge cases
      expect(response.success).toBe(true);
      expect(response.character).toBeDefined();

      // Should have some form of validation
      expect(response.generation.anthropometricValidation).toBeDefined();

      // Should be saveable to database
      const character = response.character;
      character.userId = 'user-edge';

      const savedCharacter = await dbService.createCharacter(character);
      expect(savedCharacter).toBeDefined();
      expect(savedCharacter.id).toBeDefined();
    });

    it('should maintain data integrity across the creation and storage process', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: {
          name: 'Sarah Johnson',
          age: 29,
          gender: 'female'
        },
        physicalProfile: {
          build: 'mesomorph',
          fitness: 'active'
        },
        personality: {
          style: 'confident and ambitious, driven to succeed in career while maintaining work-life balance'
        },
        background: {
          occupation: 'marketing manager',
          lifestyle: 'career-focused professional'
        }
      };

      // Generate character
      const response = await CharacterCreationService.createCharacter(request);
      const originalCharacter = response.character;

      // Save to database
      originalCharacter.userId = 'user-integrity';
      const savedCharacter = await dbService.createCharacter(originalCharacter);

      // Retrieve and compare
      const retrievedCharacter = await dbService.getCharacter(savedCharacter.id);

      expect(retrievedCharacter).toBeDefined();
      expect(retrievedCharacter!.name).toBe(originalCharacter.name);
      expect(retrievedCharacter!.age).toBe(originalCharacter.age);
      expect(retrievedCharacter!.gender).toBe(originalCharacter.gender);

      // Verify personality traits are preserved
      expect(retrievedCharacter!.personality.traits).toEqual(originalCharacter.personality.traits);
      expect(retrievedCharacter!.personality.values).toEqual(originalCharacter.personality.values);

      // Verify physical attributes are preserved
      expect(retrievedCharacter!.physical.height).toBe(originalCharacter.physical.height);
      expect(retrievedCharacter!.physical.build).toBe(originalCharacter.physical.build);

      // Verify memories are preserved
      expect(retrievedCharacter!.memories).toHaveLength(originalCharacter.memories.length);
    });
  });

  describe('Batch Character Creation', () => {
    it('should handle multiple character creations efficiently', async () => {
      const requests: CharacterCreationRequest[] = [
        {
          basicInfo: { name: 'Alice', age: 25, gender: 'female' },
          physicalProfile: { build: 'ectomorph', fitness: 'active' },
          personality: { style: 'creative and outgoing' },
          background: { occupation: 'artist', lifestyle: 'bohemian' }
        },
        {
          basicInfo: { name: 'Bob', age: 30, gender: 'male' },
          physicalProfile: { build: 'mesomorph', fitness: 'athletic' },
          personality: { style: 'disciplined and focused' },
          background: { occupation: 'engineer', lifestyle: 'technical' }
        },
        {
          basicInfo: { name: 'Charlie', age: 35, gender: 'male' },
          physicalProfile: { build: 'endomorph', fitness: 'moderate' },
          personality: { style: 'compassionate and patient' },
          background: { occupation: 'teacher', lifestyle: 'educational' }
        }
      ];

      const startTime = Date.now();

      // Create all characters
      const characters: Character[] = [];
      for (const request of requests) {
        const response = await CharacterCreationService.createCharacter(request);
        expect(response.success).toBe(true);

        const character = response.character;
        character.userId = 'user-batch';
        characters.push(character);
      }

      // Save all to database
      const savedCharacters: any[] = [];
      for (const character of characters) {
        const characterForDb = {
          userId: character.userId,
          name: character.name,
          age: character.age,
          gender: character.gender,
          personality: character.personality,
          physical: character.physical,
          memories: character.memories,
          relationships: character.relationships
        };
        const saved = await dbService.createCharacter(characterForDb) as any;
        savedCharacters.push(saved);
      }

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Verify all characters were created and saved
      expect(savedCharacters).toHaveLength(3);
      savedCharacters.forEach((saved: any, index: number) => {
        expect(saved.id).toBeDefined();
        expect(saved.name).toBe(requests[index].basicInfo.name);
      });

      // Verify they all appear in user list
      const userCharacters = await dbService.getCharactersByUser('user-batch');
      expect(userCharacters).toHaveLength(3);

      // Performance check - should complete within reasonable time
      expect(totalTime).toBeLessThan(5000); // 5 seconds max for 3 characters
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle database errors gracefully', async () => {
      const request: CharacterCreationRequest = {
        basicInfo: { name: 'Error Test', age: 25, gender: 'male' },
        physicalProfile: { build: 'mesomorph', fitness: 'moderate' },
        personality: { style: 'balanced personality' },
        background: { occupation: 'tester', lifestyle: 'testing' }
      };

      // Generate character successfully
      const response = await CharacterCreationService.createCharacter(request);
      expect(response.success).toBe(true);

      const character = response.character;
      character.userId = 'user-error';

      // Save successfully
      const savedCharacter = await dbService.createCharacter(character);
      expect(savedCharacter).toBeDefined();

      // Try to retrieve non-existent character
      const nonExistent = await dbService.getCharacter('non-existent-id');
      expect(nonExistent).toBeNull();

      // Verify existing character is still accessible
      const existing = await dbService.getCharacter(savedCharacter.id);
      expect(existing).toBeDefined();
      expect(existing!.id).toBe(savedCharacter.id);
    });

    it('should handle malformed requests appropriately', async () => {
      // Test with minimal request data
      const minimalRequest: CharacterCreationRequest = {
        basicInfo: { name: 'Minimal', age: 25, gender: 'female' },
        physicalProfile: { build: 'mesomorph', fitness: 'moderate' },
        personality: { style: 'neutral' },
        background: { occupation: 'unknown', lifestyle: 'standard' }
      };

      const response = await CharacterCreationService.createCharacter(minimalRequest);
      expect(response.success).toBe(true);

      // Should still generate a valid character
      const character = response.character;
      expect(character.name).toBe('Minimal');
      expect(character.personality.traits).toBeDefined();
      expect(character.physical.height).toBeGreaterThan(0);

      // Should be saveable
      character.userId = 'user-minimal';
      const saved = await dbService.createCharacter(character);
      expect(saved).toBeDefined();
    });
  });
});