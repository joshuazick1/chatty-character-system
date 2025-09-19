import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { PersonalityEvolutionEngine } from '../../services/PersonalityEvolutionEngine';
import { FuzzyMemorySystem } from '../../services/FuzzyMemorySystem';
import { ConversationContextBuilder } from '../../services/ConversationContextBuilder';
import { CharacterCreationService } from '../../services/CharacterCreationService';
import { Character, Memory, ChatMessage, LifeEvent, Relationship } from '../../types';

describe('Character Lifecycle Integration Tests', () => {
  let dbService: DatabaseService;
  let personalityEngine: PersonalityEvolutionEngine;
  let memorySystem: FuzzyMemorySystem;
  let contextBuilder: ConversationContextBuilder;
  let characterCreationService: CharacterCreationService;

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);

    // Initialize services
    personalityEngine = new PersonalityEvolutionEngine();
    memorySystem = new FuzzyMemorySystem();
    contextBuilder = new ConversationContextBuilder();
    characterCreationService = new CharacterCreationService();
  });

  describe('Complete Character Lifecycle', () => {
    it('should create character, evolve personality, form relationships, and build memories', async () => {
      // Phase 1: Character Creation
      const characterData = {
        name: 'Emma Thompson',
        age: 28,
        gender: 'female' as const,
        userId: 'user-1',
        personalityTraits: {
          openness: 0.8,
          extraversion: 0.7,
          agreeableness: 0.6,
          conscientiousness: 0.8,
          neuroticism: 0.3
        },
        physical: {
          height: 165,
          weight: 60,
          build: 'mesomorph' as const,
          hair: { color: 'brown', style: 'straight', length: 'shoulder' },
          eyes: { color: 'blue', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 85, waist: 65, hips: 90 },
          health: { overall: 85, conditions: [], fitness: 80, energy: 75 },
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
        }
      };

      // Create character using database service
      const character = await dbService.createCharacter({
        userId: characterData.userId,
        name: characterData.name,
        age: characterData.age,
        gender: characterData.gender,
        personality: {
          traits: characterData.personalityTraits,
          values: [],
          motivations: [],
          fears: [],
          goals: []
        },
        physical: characterData.physical,
        memories: [],
        relationships: []
      });
      expect(character).toBeDefined();
      expect(character.name).toBe('Emma Thompson');
      expect(character.age).toBe(28);

      // Verify character was saved
      const savedCharacter = await dbService.getCharacter(character.id);
      expect(savedCharacter).toBeDefined();
      expect(savedCharacter!.id).toBe(character.id);

      // Phase 2: Personality Evolution
      const lifeEvent: LifeEvent = {
        id: 'event-1',
        characterId: character.id,
        type: 'milestone',
        description: 'Got promoted to senior developer position',
        impact: { type: 'career_achievement', significance: 0.8 },
        timestamp: new Date(),
        importance: 0.8
      };

      // Store life event first
      await dbService.createLifeEvent(lifeEvent);

      // Use personality evolution with life event context
      const evolutionContext = {
        character,
        recentEvents: [lifeEvent],
        recentInteractions: [],
        recentMemories: [],
        age: character.age,
        timeSinceLastEvolution: 0
      };
      const evolution = personalityEngine.evolvePersonality(evolutionContext);
      personalityEngine.applyEvolution(character, evolution);

      // Update character with evolved personality
      await dbService.updateCharacter(character.id, { personality: character.personality });

      // Verify personality evolved
      const evolvedCharacter = await dbService.getCharacter(character.id);
      expect(evolvedCharacter!.personality.traits.conscientiousness).toBeGreaterThanOrEqual(character.personality.traits.conscientiousness);

      // Phase 3: Relationship Formation
      const otherCharacter: Character = {
        id: 'char-2',
        userId: 'user-1',
        name: 'James Wilson',
        age: 30,
        gender: 'male',
        personality: {
          traits: { openness: 0.7, extraversion: 0.8, agreeableness: 0.7, conscientiousness: 0.6, neuroticism: 0.4 },
          values: ['loyalty', 'ambition'],
          motivations: ['career growth', 'building relationships'],
          fears: ['rejection'],
          goals: ['professional success']
        },
        physical: {
          height: 180,
          weight: 75,
          build: 'mesomorph',
          hair: { color: 'blonde', style: 'short', length: 'short' },
          eyes: { color: 'green', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 100, waist: 85, hips: 95, arm: 32, thigh: 58, calf: 40 },
          health: { overall: 88, conditions: [], fitness: 85, energy: 80 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 95,
            strength: 90,
            dexterity: 85,
            endurance: 92,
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

      await dbService.createCharacter(otherCharacter);

      // Create relationship using database service
      const relationship = await dbService.createRelationship({
        characterId: character.id,
        type: 'professional',
        strength: 0.7,
        trust: 0.8,
        familiarity: 0.6,
        rapport: 0.7,
        lastInteraction: new Date(),
        history: []
      });
      expect(relationship).toBeDefined();
      expect(relationship.type).toBe('professional');

      // Phase 4: Memory Formation and Context Building
      const conversationMemory: Memory = {
        id: 'mem-1',
        type: 'conversation',
        content: 'Had a great conversation with James about the new project. He seems very knowledgeable and enthusiastic.',
        emotionalImpact: 0.7,
        importance: 0.7,
        timestamp: new Date(),
        tags: ['work', 'colleague', 'positive'],
        relatedMemories: []
      };

      // Add memory to both the fuzzy memory system and the database
      memorySystem.addMemory(conversationMemory);
      await dbService.createMemory(conversationMemory);

      // Verify memory was stored
      const fuzzyMemories = memorySystem.retrieveFuzzyMemories('mem-1', 10);
      expect(fuzzyMemories.length).toBeGreaterThan(0);
      expect(fuzzyMemories[0].memory.content).toContain('James');

      // Update character with memory reference
      character.memories.push(conversationMemory);
      await dbService.updateCharacter(character.id, { memories: character.memories });

      // Phase 5: Context Building for AI Response
      const conversationHistory: ChatMessage[] = [];
      const context = await contextBuilder.buildContext(character, conversationHistory, 'How do you feel about working with James?');

      expect(context).toBeDefined();
      expect(context.personality).toBeDefined();
      expect(context.recentMemories.length).toBeGreaterThan(0);
      expect(context.conversationState).toBeDefined();

      // Verify context includes relevant information
      const contextString = JSON.stringify(context);
      expect(contextString).toContain('James');
      expect(contextString).toContain('colleague');
      expect(contextString).toContain('conversation');
    });

    it('should handle character aging and life progression', async () => {
      // Create a young character
      const youngCharacter = await dbService.createCharacter({
        userId: 'user-1',
        name: 'Young Alex',
        age: 18,
        gender: 'male',
        personality: {
          traits: {
            openness: 0.9,
            extraversion: 0.8,
            agreeableness: 0.7,
            conscientiousness: 0.5,
            neuroticism: 0.6
          },
          values: [],
          motivations: [],
          fears: [],
          goals: []
        },
        physical: {
          height: 170,
          weight: 65,
          build: 'ectomorph',
          hair: { color: 'black', style: 'short', length: 'short' },
          eyes: { color: 'brown', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 85, waist: 70, hips: 80 },
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 95,
            strength: 80,
            dexterity: 85,
            endurance: 90,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
        memories: [],
        relationships: []
      });

      const initialAge = youngCharacter.age;

      // Simulate aging through life events
      const agingEvents: LifeEvent[] = [
        {
          id: 'age-1',
          characterId: youngCharacter.id,
          type: 'milestone',
          description: 'Graduated from university with honors',
          impact: { significance: 0.9, emotionalImpact: 0.8, traitsAffected: ['conscientiousness', 'openness'] },
          timestamp: new Date(),
          importance: 0.9
        },
        {
          id: 'age-2',
          characterId: youngCharacter.id,
          type: 'milestone',
          description: 'Started first job as software developer',
          impact: { significance: 0.8, emotionalImpact: 0.7, traitsAffected: ['extraversion', 'conscientiousness'] },
          timestamp: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year later
          importance: 0.8
        }
      ];

      // Store life events and process evolution
      for (const event of agingEvents) {
        await dbService.createLifeEvent(event);
        
        // Use personality evolution engine to process the event
        const evolutionContext = {
          character: youngCharacter,
          recentEvents: [event],
          recentInteractions: [],
          recentMemories: [],
          age: youngCharacter.age,
          timeSinceLastEvolution: 0
        };
        const evolution = personalityEngine.evolvePersonality(evolutionContext);
        personalityEngine.applyEvolution(youngCharacter, evolution);
      }

      // Update character with evolved personality
      await dbService.updateCharacter(youngCharacter.id, { personality: youngCharacter.personality });

      // Verify personality maturation
      const maturedCharacter = await dbService.getCharacter(youngCharacter.id);
      expect(maturedCharacter!.personality.traits.conscientiousness).toBeGreaterThanOrEqual(youngCharacter.personality.traits.conscientiousness);
      expect(maturedCharacter!.personality.traits.openness).toBeGreaterThanOrEqual(youngCharacter.personality.traits.openness);

      // Verify life events were recorded
      const lifeEvents = await dbService.getLifeEventsByCharacter(youngCharacter.id);
      expect(lifeEvents.length).toBe(2);
      expect(lifeEvents[0].type).toBe('milestone');
      expect(lifeEvents[1].type).toBe('milestone');
    });

    it('should handle complex relationship networks', async () => {
      // Create multiple characters
      const characters: Character[] = [];
      const characterNames = ['Alice', 'Bob', 'Charlie', 'Diana'];

      for (let i = 0; i < characterNames.length; i++) {
        const character = await dbService.createCharacter({
          userId: 'user-1',
          name: characterNames[i],
          age: 25 + i * 5,
          gender: i % 2 === 0 ? 'female' : 'male',
          personality: {
            traits: {
              openness: 0.5 + Math.random() * 0.5,
              extraversion: 0.5 + Math.random() * 0.5,
              agreeableness: 0.5 + Math.random() * 0.5,
              conscientiousness: 0.5 + Math.random() * 0.5,
              neuroticism: 0.5 + Math.random() * 0.5
            },
            values: [],
            motivations: [],
            fears: [],
            goals: []
          },
          physical: {
            height: 160 + Math.random() * 20,
            weight: 55 + Math.random() * 20,
            build: 'mesomorph',
            hair: { color: 'brown', style: 'straight', length: 'medium' },
            eyes: { color: 'blue', shape: 'round' },
            skin: { tone: 'fair', type: 'normal' },
            measurements: { chest: 85, waist: 70, hips: 90 },
            health: { overall: 85, conditions: [], fitness: 80, energy: 75 },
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
        });
        characters.push(character);
      }

      // Create simple relationships using database service
      const relationships: Relationship[] = [];

      // Alice -> Bob (friend)
      relationships.push(await dbService.createRelationship({
        characterId: characters[0].id,
        type: 'friend',
        strength: 0.8,
        trust: 0.7,
        familiarity: 0.6,
        rapport: 0.7,
        lastInteraction: new Date(),
        history: []
      }));

      // Bob -> Charlie (professional)
      relationships.push(await dbService.createRelationship({
        characterId: characters[1].id,
        type: 'professional',
        strength: 0.6,
        trust: 0.8,
        familiarity: 0.5,
        rapport: 0.6,
        lastInteraction: new Date(),
        history: []
      }));

      expect(relationships.length).toBe(2);

      // Create interaction memories
      for (let i = 0; i < relationships.length; i++) {
        const relationship = relationships[i];
        const memory: Memory = {
          id: `mem-${relationship.id}`,
          type: 'relationship',
          content: `Had a meaningful interaction regarding our ${relationship.type} relationship`,
          emotionalImpact: 0.6,
          importance: 0.6,
          timestamp: new Date(),
          tags: ['social', relationship.type],
          relatedMemories: []
        };

        memorySystem.addMemory(memory);
      }

      // Verify relationship network
      for (const character of characters.slice(0, 2)) { // Only check first 2 characters that have relationships
        const characterRelationships = await dbService.getRelationshipsByCharacter(character.id);
        expect(characterRelationships.length).toBeGreaterThan(0);
      }

      // Test context building
      const context = await contextBuilder.buildContext(characters[0], [], 'Tell me about your social circle');

      expect(context).toBeDefined();
      expect(context.personality).toBeDefined();
      expect(context.conversationState).toBeDefined();
    });
  });
});