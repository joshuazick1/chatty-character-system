import { CharacterCreationService } from '../../services/CharacterCreationService';
import { CharacterCreationRequest, BuildType, AnthropometricValidation } from '../../types';

describe('CharacterCreationService', () => {
  describe('createCharacter', () => {
    const mockRequest: CharacterCreationRequest = {
      basicInfo: {
        name: 'Test Character',
        age: 25,
        gender: 'female'
      },
      personality: {
        style: 'creative and outgoing'
      },
      physicalProfile: {
        build: 'mesomorph' as BuildType,
        fitness: 'active' as const
      },
      background: {
        occupation: 'artist',
        lifestyle: 'creative',
        medicalHistory: {
          injuries: [],
          conditions: [],
          adaptations: []
        }
      }
    };

    it('should create a character successfully', async () => {
      const result = await CharacterCreationService.createCharacter(mockRequest);

      expect(result.success).toBe(true);
      expect(result.character).toBeDefined();
      expect(result.character.name).toBe('Test Character');
      expect(result.character.age).toBe(25);
      expect(result.character.gender).toBe('female');
      expect(result.generation.processingTime).toBeGreaterThan(0);
      expect(result.generation.confidence).toBeGreaterThan(0);
    });

    it('should generate personality traits from description', async () => {
      const result = await CharacterCreationService.createCharacter(mockRequest);

      expect(result.character.personality).toBeDefined();
      expect(result.character.personality.traits).toBeDefined();
      expect(result.character.personality.values).toBeDefined();
      expect(result.character.personality.motivations).toBeDefined();
      expect(result.character.personality.fears).toBeDefined();
      expect(result.character.personality.goals).toBeDefined();
    });

    it('should generate physical attributes', async () => {
      const result = await CharacterCreationService.createCharacter(mockRequest);

      expect(result.character.physical).toBeDefined();
      expect(result.character.physical.height).toBeDefined();
      expect(result.character.physical.weight).toBeDefined();
      expect(result.character.physical.build).toBeDefined();
      expect(result.character.physical.health).toBeDefined();
    });

    it('should generate initial memories', async () => {
      const result = await CharacterCreationService.createCharacter(mockRequest);

      expect(result.character.memories).toBeDefined();
      expect(Array.isArray(result.character.memories)).toBe(true);
    });

    it('should perform anthropometric validation', async () => {
      const result = await CharacterCreationService.createCharacter(mockRequest);

      expect(result.generation.anthropometricValidation).toBeDefined();
      expect(result.generation.anthropometricValidation.proportions).toBeDefined();
      expect(result.generation.anthropometricValidation.bmi).toBeDefined();
    });

    it('should handle creation errors gracefully', async () => {
      // Test with invalid request that might cause errors
      const invalidRequest = {
        ...mockRequest,
        basicInfo: {
          ...mockRequest.basicInfo,
          name: '' // Invalid name
        }
      };

      const result = await CharacterCreationService.createCharacter(invalidRequest);

      // Service handles empty name gracefully without warnings
      expect(result.success).toBe(true);
      expect(result.character).toBeDefined(); // Should generate character despite empty name
    });
  });

  describe('Anthropometric Validation', () => {
    it('should validate proportional measurements', () => {
      const mockPhysical = {
        height: 170,
        weight: 70,
        build: 'mesomorph' as BuildType,
        measurements: {
          chest: 90,
          waist: 75,
          hips: 95,
          thigh: 55,
          arm: 30
        },
        hair: { color: 'brown', style: 'short', length: 'short' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        health: {
          overall: 0.85,
          fitness: 0.8,
          energy: 0.9,
          conditions: []
        },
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
      };

      // Access private method through type assertion
      const validation = (CharacterCreationService as any).validateAnthropometric(mockPhysical);

      expect(validation).toBeDefined();
      expect(validation.overall.valid).toBeDefined();
      expect(validation.proportions).toBeDefined();
    });

    it('should detect unrealistic proportions', () => {
      const unrealisticPhysical = {
        height: 170,
        weight: 20,  // Extremely low weight - BMI = 6.9, well below 16
        build: 'mesomorph' as BuildType,
        measurements: {
          chest: 200, // Unrealistically large
          waist: 50,  // Unrealistically small
          hips: 40,  // Creates waist-to-hip ratio of 1.25 > 1.0
          thigh: 55,
          arm: 30
        },
        hair: { color: 'brown', style: 'short', length: 'short' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        health: {
          overall: 0.85,
          fitness: 0.8,
          energy: 0.9,
          conditions: []
        },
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
      };

      const validation = (CharacterCreationService as any).validateAnthropometric(unrealisticPhysical);

      expect(validation.overall.valid).toBe(false);
      expect(validation.proportions.valid).toBe(false);
    });
  });

  describe('Height and Weight Calculations', () => {
    it('should calculate appropriate height for demographics', () => {
      const maleRequest = {
        basicInfo: { gender: 'male', age: 25 },
        physicalProfile: { build: 'mesomorph' as BuildType, fitness: 0.7 }
      };

      const femaleRequest = {
        basicInfo: { gender: 'female', age: 25 },
        physicalProfile: { build: 'mesomorph' as BuildType, fitness: 0.7 }
      };

      const maleHeight = (CharacterCreationService as any).calculateHeight(
        maleRequest.basicInfo,
        maleRequest.physicalProfile
      );

      const femaleHeight = (CharacterCreationService as any).calculateHeight(
        femaleRequest.basicInfo,
        femaleRequest.physicalProfile
      );

      expect(maleHeight).toBeGreaterThan(femaleHeight);
      expect(maleHeight).toBeGreaterThan(160);
      expect(maleHeight).toBeLessThan(190);
      expect(femaleHeight).toBeGreaterThan(150);
      expect(femaleHeight).toBeLessThan(180);
    });

    it('should calculate weight based on height and build', () => {
      const height = 170;
      const mesomorphWeight = (CharacterCreationService as any).calculateWeight(
        height,
        'mesomorph' as BuildType,
        0.8
      );

      const ectomorphWeight = (CharacterCreationService as any).calculateWeight(
        height,
        'ectomorph' as BuildType,
        0.8
      );

      const endomorphWeight = (CharacterCreationService as any).calculateWeight(
        height,
        'endomorph' as BuildType,
        0.8
      );

      expect(mesomorphWeight).toBeGreaterThan(ectomorphWeight);
      expect(endomorphWeight).toBeGreaterThan(mesomorphWeight);
    });
  });

  describe('Personality Generation', () => {
    it('should extract personality traits from description', () => {
      const traits = (CharacterCreationService as any).extractTraitScore(
        'creative and outgoing artist',
        ['creative', 'outgoing', 'artistic'],
        ['boring', 'shy', 'conventional']
      );

      expect(traits).toBeGreaterThan(0.5);
      expect(traits).toBeLessThanOrEqual(1.0);
    });

    it('should generate values from personality traits', () => {
      const traits = {
        openness: 0.8,
        extraversion: 0.7,
        agreeableness: 0.9,
        conscientiousness: 0.6,
        neuroticism: 0.3
      };

      const values = (CharacterCreationService as any).generateValuesFromTraits(traits);

      expect(values.length).toBeGreaterThan(0);
      expect(values.some((v: string) => ['creativity', 'freedom', 'harmony', 'achievement'].includes(v))).toBe(true);
    });

    it('should generate motivations from personality traits', () => {
      const traits = {
        openness: 0.8,
        extraversion: 0.7,
        agreeableness: 0.9,
        conscientiousness: 0.6,
        neuroticism: 0.3
      };

      const motivations = (CharacterCreationService as any).generateMotivationsFromTraits(traits);

      expect(motivations.length).toBeGreaterThan(0);
      expect(motivations.some((m: string) => ['exploring', 'building', 'helping', 'achieving'].includes(m.split(' ')[0]))).toBe(true);
    });
  });

  describe('Memory Generation', () => {
    it('should generate initial memories based on background', async () => {
      const request = {
        basicInfo: { name: 'Test', age: 25, gender: 'female' },
        personality: { style: 'creative', background: 'artist' },
        physicalProfile: { build: 'mesomorph' as BuildType, fitness: 0.8 },
        background: { occupation: 'artist', lifestyle: 'creative' }
      };

      const personality = {
        traits: { openness: 0.8, extraversion: 0.6 },
        values: ['creativity'],
        motivations: ['create art'],
        fears: ['failure'],
        goals: ['become famous artist']
      };

      const physical = {
        height: 165,
        weight: 60,
        build: 'mesomorph' as BuildType,
        measurements: {},
        hair: { color: 'brown', style: 'long', length: 'shoulder' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        health: { overall: 0.85, fitness: 0.8, energy: 0.9, conditions: [] },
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
      };

      const memories = await (CharacterCreationService as any).generateInitialMemories(request, personality, physical);

      expect(memories).toBeDefined();
      expect(Array.isArray(memories)).toBe(true);
      expect(memories.length).toBeGreaterThan(0);
      expect(memories[0]).toHaveProperty('content');
      expect(memories[0]).toHaveProperty('emotionalImpact');
      expect(memories[0]).toHaveProperty('importance');
    });
  });

  describe('ID Generation', () => {
    it('should generate unique IDs', () => {
      const id1 = (CharacterCreationService as any).generateId();
      const id2 = (CharacterCreationService as any).generateId();

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
      expect(id1).not.toBe(id2);
    });
  });

  describe('Confidence Calculation', () => {
    it('should calculate confidence based on validation results', () => {
      const perfectValidation: AnthropometricValidation = {
        proportions: { valid: true, score: 100, issues: [], suggestions: [] },
        bmi: { valid: true, score: 100, issues: [], suggestions: [] },
        functional: { valid: true, score: 100, issues: [], suggestions: [] },
        overall: { valid: true, score: 100, issues: [], suggestions: [] }
      };

      const confidence = (CharacterCreationService as any).calculateConfidence(perfectValidation);
      expect(confidence).toBe(100);
    });

    it('should reduce confidence for invalid proportions', () => {
      const invalidValidation: AnthropometricValidation = {
        proportions: { valid: false, score: 50, issues: ['arm-to-height ratio out of range', 'thigh-to-height ratio out of range'], suggestions: ['Adjust proportions'] },
        bmi: { valid: true, score: 100, issues: [], suggestions: [] },
        functional: { valid: true, score: 100, issues: [], suggestions: [] },
        overall: { valid: false, score: 50, issues: ['Multiple proportion issues'], suggestions: [] }
      };

      const confidence = (CharacterCreationService as any).calculateConfidence(invalidValidation);
      expect(confidence).toBeLessThan(100);
      expect(confidence).toBeGreaterThan(0);
    });
  });

  describe('Warning Generation', () => {
    it('should generate warnings for validation issues', () => {
      const validationWithIssues: AnthropometricValidation = {
        proportions: { valid: false, score: 80, issues: ['arm-to-height ratio out of range'], suggestions: ['Adjust arm proportions'] },
        bmi: { valid: true, score: 100, issues: [], suggestions: [] },
        functional: { valid: true, score: 100, issues: [], suggestions: [] },
        overall: { valid: false, score: 80, issues: ['Some proportion issues'], suggestions: [] }
      };

      const warnings = (CharacterCreationService as any).generateWarnings(validationWithIssues);

      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings[0]).toContain('Some body proportions may be unrealistic');
    });

    it('should return empty array for perfect validation', () => {
      const perfectValidation: AnthropometricValidation = {
        proportions: { valid: true, score: 100, issues: [], suggestions: [] },
        bmi: { valid: true, score: 100, issues: [], suggestions: [] },
        functional: { valid: true, score: 100, issues: [], suggestions: [] },
        overall: { valid: true, score: 100, issues: [], suggestions: [] }
      };

      const warnings = (CharacterCreationService as any).generateWarnings(perfectValidation);

      expect(warnings).toEqual([]);
    });
  });
});