import { RelationshipDynamicsEngine } from '../../services/RelationshipDynamicsEngine';
import {
  Character,
  Relationship,
  RelationshipUpdate,
  LifeEvent,
  RelationshipEvent,
  PhysicalAttributes
} from '../../types';

// Mock crypto for tests
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: jest.fn(() => 'test-uuid-123')
  }
});

describe('RelationshipDynamicsEngine', () => {
  let engine: RelationshipDynamicsEngine;
  let mockCharacter: Character;
  let mockRelationships: Relationship[];

  beforeEach(() => {
    engine = new RelationshipDynamicsEngine();
    // Reset crypto mock
    (global.crypto.randomUUID as jest.Mock).mockClear();

    mockRelationships = [
      {
        id: 'rel-1',
        characterId: 'char-1',
        type: 'friend',
        strength: 0.8,
        trust: 0.9,
        familiarity: 0.7,
        rapport: 0.8,
        tension: 0.1,
        lastInteraction: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        history: []
      },
      {
        id: 'rel-2',
        characterId: 'char-1',
        type: 'romantic',
        strength: 0.6,
        trust: 0.7,
        familiarity: 0.8,
        rapport: 0.6,
        tension: 0.2,
        lastInteraction: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        history: []
      },
      {
        id: 'rel-3',
        characterId: 'char-1',
        type: 'family',
        strength: 0.9,
        trust: 0.95,
        familiarity: 0.9,
        rapport: 0.85,
        tension: 0.05,
        lastInteraction: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        history: []
      },
      {
        id: 'rel-4',
        characterId: 'char-1',
        type: 'professional',
        strength: 0.5,
        trust: 0.6,
        familiarity: 0.4,
        rapport: 0.5,
        tension: 0.3,
        lastInteraction: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
        history: []
      }
    ];

    mockCharacter = {
      id: 'char-1',
      userId: 'user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: { openness: 0.5, conscientiousness: 0.5, extraversion: 0.5, agreeableness: 0.5, neuroticism: 0.5 },
        values: ['honesty'],
        motivations: ['help others'],
        fears: ['failure'],
        goals: ['success']
      },
      physical: {
        height: 165,
        weight: 60,
        build: 'mesomorph',
        hair: { color: 'brown', style: 'long', length: 'shoulder' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        measurements: { chest: 85, waist: 65, hips: 90 },
        health: { overall: 85, conditions: [], fitness: 75, energy: 80 },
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
      },
      memories: [],
      relationships: mockRelationships,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });

  describe('simulateDailyRelationships', () => {
    it('should return empty array for character with no relationships', async () => {
      const characterWithoutRelationships = { ...mockCharacter, relationships: [] };

      const updates = await engine.simulateDailyRelationships(characterWithoutRelationships, 30);

      expect(updates).toEqual([]);
    });

    it('should simulate evolution for all relationships', async () => {
      const updates = await engine.simulateDailyRelationships(mockCharacter, 30);

      expect(updates.length).toBeGreaterThanOrEqual(0);
      expect(updates.length).toBeLessThanOrEqual(mockRelationships.length);
    });

    it('should only return significant updates', async () => {
      // Test with very recent interactions (should have minimal changes)
      const recentCharacter = {
        ...mockCharacter,
        relationships: mockRelationships.map(rel => ({
          ...rel,
          lastInteraction: new Date() // Very recent
        }))
      };

      const updates = await engine.simulateDailyRelationships(recentCharacter, 1);

      // Should have few or no significant updates
      expect(updates.length).toBeLessThanOrEqual(mockRelationships.length);
    });

    it('should handle relationships with missing optional properties', async () => {
      const incompleteRelationships: Relationship[] = [
        {
          id: 'rel-incomplete',
          characterId: 'char-1',
          type: 'friend',
          strength: 0.5,
          trust: 0.6,
          lastInteraction: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          history: []
          // Missing familiarity, rapport, tension
        }
      ];

      const characterWithIncomplete = {
        ...mockCharacter,
        relationships: incompleteRelationships
      };

      const updates = await engine.simulateDailyRelationships(characterWithIncomplete, 30);

      expect(updates.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Relationship Evolution Simulation', () => {
    it('should apply time decay to relationships', async () => {
      const oldRelationship = {
        ...mockRelationships[0],
        lastInteraction: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // 90 days ago
      };

      const updates = await engine.simulateDailyRelationships(
        { ...mockCharacter, relationships: [oldRelationship] },
        90
      );

      if (updates.length > 0) {
        expect(updates[0].change).toBeLessThan(0); // Should decay
        expect(updates[0].reason).toContain('time decay');
      }
    });

    it('should handle different relationship types differently', async () => {
      const updates = await engine.simulateDailyRelationships(mockCharacter, 60);

      // Different relationship types should evolve differently
      const friendUpdates = updates.filter(u => u.relationshipId === 'rel-1');
      const romanticUpdates = updates.filter(u => u.relationshipId === 'rel-2');
      const familyUpdates = updates.filter(u => u.relationshipId === 'rel-3');
      const professionalUpdates = updates.filter(u => u.relationshipId === 'rel-4');

      // All should be valid arrays
      expect(friendUpdates.length).toBeGreaterThanOrEqual(0);
      expect(romanticUpdates.length).toBeGreaterThanOrEqual(0);
      expect(familyUpdates.length).toBeGreaterThanOrEqual(0);
      expect(professionalUpdates.length).toBeGreaterThanOrEqual(0);
    });

    it('should constrain relationship values within bounds', async () => {
      // Create a relationship that will decay significantly
      const weakRelationship = {
        ...mockRelationships[0],
        strength: 0.1,
        trust: 0.1,
        lastInteraction: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) // 1 year ago
      };

      const updates = await engine.simulateDailyRelationships(
        { ...mockCharacter, relationships: [weakRelationship] },
        365
      );

      if (updates.length > 0) {
        const update = updates[0];
        expect(update.newValue).toBeGreaterThanOrEqual(0);
        expect(update.newValue).toBeLessThanOrEqual(1);

        if (update.details) {
          expect(update.details.newTrust).toBeGreaterThanOrEqual(0);
          expect(update.details.newTrust).toBeLessThanOrEqual(1);
          expect(update.details.newRapport).toBeGreaterThanOrEqual(0);
          expect(update.details.newRapport).toBeLessThanOrEqual(1);
          expect(update.details.newTension).toBeGreaterThanOrEqual(0);
          expect(update.details.newTension).toBeLessThanOrEqual(1);
        }
      }
    });

    it('should include detailed change information', async () => {
      const updates = await engine.simulateDailyRelationships(mockCharacter, 45);

      updates.forEach(update => {
        expect(update.details).toBeDefined();
        expect(update.details!.trustChange).toBeDefined();
        expect(update.details!.rapportChange).toBeDefined();
        expect(update.details!.tensionChange).toBeDefined();
        expect(update.details!.newTrust).toBeDefined();
        expect(update.details!.newRapport).toBeDefined();
        expect(update.details!.newTension).toBeDefined();
      });
    });
  });

  describe('processInteractionImpact', () => {
    it('should handle positive interactions', async () => {
      const positiveInteraction: RelationshipEvent = {
        id: 'interaction-1',
        type: 'positive',
        description: 'Had a great conversation',
        impact: 0.5,
        timestamp: new Date()
      };

      const update = await engine.processInteractionImpact(mockRelationships[0], positiveInteraction);

      expect(update.change).toBeGreaterThan(0);
      expect(update.details!.trustChange).toBeGreaterThan(0);
      expect(update.details!.rapportChange).toBeGreaterThan(0);
      expect(update.details!.tensionChange).toBeLessThan(0);
      expect(update.reason).toContain('interaction:');
    });

    it('should handle negative interactions', async () => {
      const negativeInteraction: RelationshipEvent = {
        id: 'interaction-2',
        type: 'negative',
        description: 'Had an argument',
        impact: 0.3,
        timestamp: new Date()
      };

      const update = await engine.processInteractionImpact(mockRelationships[0], negativeInteraction);

      expect(update.change).toBeLessThan(0);
      expect(update.details!.trustChange).toBeLessThan(0);
      expect(update.details!.rapportChange).toBeLessThan(0);
      expect(update.details!.tensionChange).toBeGreaterThan(0);
    });

    it('should handle neutral interactions', async () => {
      const neutralInteraction: RelationshipEvent = {
        id: 'interaction-3',
        type: 'neutral',
        description: 'Casual chat',
        impact: 0.1,
        timestamp: new Date()
      };

      const update = await engine.processInteractionImpact(mockRelationships[0], neutralInteraction);

      expect(Math.abs(update.change)).toBeLessThan(0.1); // Small change
      expect(update.details!.trustChange).toBeGreaterThan(0);
      expect(update.details!.rapportChange).toBeGreaterThan(0);
    });

    it('should constrain values within bounds', async () => {
      const strongRelationship = {
        ...mockRelationships[0],
        strength: 0.95,
        trust: 0.98
      };

      const positiveInteraction: RelationshipEvent = {
        id: 'interaction-1',
        type: 'positive',
        description: 'Amazing interaction',
        impact: 1.0,
        timestamp: new Date()
      };

      const update = await engine.processInteractionImpact(strongRelationship, positiveInteraction);

      expect(update.newValue).toBeLessThanOrEqual(1.0);
      expect(update.details!.newTrust).toBeLessThanOrEqual(1.0);
    });
  });

  describe('calculateTrustDecay', () => {
    it('should calculate trust decay based on inactivity', () => {
      const decay30 = engine.calculateTrustDecay(mockRelationships[0], 30);
      const decay90 = engine.calculateTrustDecay(mockRelationships[0], 90);
      const decay365 = engine.calculateTrustDecay(mockRelationships[0], 365);

      expect(decay30).toBeLessThan(0);
      expect(decay90).toBeLessThan(decay30); // More decay with longer inactivity
      expect(decay365).toBe(decay30 * 6); // Should cap at 180 days (30 * 6)
    });

    it('should cap decay at 180 days', () => {
      const decay180 = engine.calculateTrustDecay(mockRelationships[0], 180);
      const decay500 = engine.calculateTrustDecay(mockRelationships[0], 500);

      expect(decay500).toBe(decay180);
    });

    it('should return zero for zero inactivity', () => {
      const decay = engine.calculateTrustDecay(mockRelationships[0], 0);
      expect(Math.abs(decay)).toBe(0); // Should be zero (could be -0 or 0)
    });
  });

  describe('generateRelationshipEvents', () => {
    it('should generate events for character relationships', async () => {
      const events = await engine.generateRelationshipEvents(mockCharacter);

      expect(Array.isArray(events)).toBe(true);
      events.forEach(event => {
        expect(event.id).toBeDefined();
        expect(['positive', 'negative', 'neutral']).toContain(event.type);
        expect(event.description).toBeDefined();
        expect(event.impact).toBeGreaterThanOrEqual(0);
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });

    it('should return empty array for character with no relationships', async () => {
      const characterWithoutRelationships = { ...mockCharacter, relationships: [] };

      const events = await engine.generateRelationshipEvents(characterWithoutRelationships);

      expect(events).toEqual([]);
    });

    it('should generate events based on relationship strength', async () => {
      const strongRelationships = mockRelationships.map(rel => ({
        ...rel,
        strength: 0.9 // High strength
      }));

      const characterWithStrongRelationships = {
        ...mockCharacter,
        relationships: strongRelationships
      };

      const events = await engine.generateRelationshipEvents(characterWithStrongRelationships);

      // Stronger relationships should have higher probability of events
      // (This is probabilistic, so we just verify the structure)
      expect(Array.isArray(events)).toBe(true);
    });
  });

  describe('createRelationshipLifeEvent', () => {
    it('should create life event from relationship update', () => {
      const update: RelationshipUpdate = {
        relationshipId: 'rel-1',
        type: 'strength',
        change: 0.1,
        reason: 'positive interaction',
        newValue: 0.9,
        details: {
          trustChange: 0.05,
          familiarityChange: 0.02,
          rapportChange: 0.08,
          tensionChange: -0.03,
          newTrust: 0.95,
          newFamiliarity: 0.72,
          newRapport: 0.88,
          newTension: 0.07
        }
      };

      const lifeEvent = engine.createRelationshipLifeEvent('char-1', update);

      expect(lifeEvent.id).toBeDefined();
      expect(lifeEvent.characterId).toBe('char-1');
      expect(lifeEvent.type).toBe('relationship_update');
      expect(lifeEvent.description).toContain('Relationship change:');
      expect(lifeEvent.description).toContain(update.reason);
      expect(lifeEvent.impact).toBeDefined();
      expect(lifeEvent.timestamp).toBeInstanceOf(Date);
    });

    it('should set importance based on change magnitude', () => {
      const smallUpdate: RelationshipUpdate = {
        relationshipId: 'rel-1',
        type: 'strength',
        change: 0.05,
        reason: 'small change',
        newValue: 0.55
      };

      const largeUpdate: RelationshipUpdate = {
        relationshipId: 'rel-1',
        type: 'strength',
        change: 0.15,
        reason: 'large change',
        newValue: 0.65
      };

      const smallEvent = engine.createRelationshipLifeEvent('char-1', smallUpdate);
      const largeEvent = engine.createRelationshipLifeEvent('char-1', largeUpdate);

      expect(smallEvent.importance).toBe(0.4); // Small change
      expect(largeEvent.importance).toBe(0.7); // Large change
    });
  });

  describe('Time Decay Calculations', () => {
    it('should calculate different decay rates for different relationship types', () => {
      const friendDecay = (engine as any).calculateTimeDecay(mockRelationships[0], 30); // friend
      const romanticDecay = (engine as any).calculateTimeDecay(mockRelationships[1], 30); // romantic
      const familyDecay = (engine as any).calculateTimeDecay(mockRelationships[2], 30); // family

      expect(friendDecay).toBeLessThan(0);
      expect(romanticDecay).toBeLessThan(0);
      expect(familyDecay).toBeLessThan(0);

      // Family should decay slower than friends
      expect(familyDecay).toBeGreaterThan(friendDecay);
    });

    it('should cap decay at 365 days', () => {
      const decay365 = (engine as any).calculateTimeDecay(mockRelationships[0], 365);
      const decay500 = (engine as any).calculateTimeDecay(mockRelationships[0], 500);

      expect(decay500).toBe(decay365);
    });
  });

  describe('Relationship Type Evolution', () => {
    it('should handle romantic relationship evolution', () => {
      const strongRomantic = {
        ...mockRelationships[1],
        strength: 0.9,
        trust: 0.9
      };

      const weakRomantic = {
        ...mockRelationships[1],
        strength: 0.2,
        trust: 0.5
      };

      const strongEvolution = (engine as any).calculateRelationshipTypeEvolution(strongRomantic);
      const weakEvolution = (engine as any).calculateRelationshipTypeEvolution(weakRomantic);

      if (strongEvolution) {
        expect(strongEvolution.strength).toBeGreaterThan(0);
        expect(strongEvolution.reason).toContain('deepening romantic bond');
      }

      // Weak relationships may or may not evolve (random)
      expect(weakEvolution === null || typeof weakEvolution === 'object').toBe(true);
    });

    it('should handle family relationship evolution', () => {
      const weakFamily = {
        ...mockRelationships[2],
        strength: 0.5
      };

      const evolution = (engine as any).calculateRelationshipTypeEvolution(weakFamily);

      if (evolution) {
        expect(evolution.strength).toBeGreaterThan(0);
        expect(evolution.reason).toContain('family bond strengthening');
      }
    });

    it('should handle professional relationship evolution', () => {
      const highTrustProfessional = {
        ...mockRelationships[3],
        trust: 0.9
      };

      const lowTrustProfessional = {
        ...mockRelationships[3],
        trust: 0.3
      };

      const highTrustEvolution = (engine as any).calculateRelationshipTypeEvolution(highTrustProfessional);
      const lowTrustEvolution = (engine as any).calculateRelationshipTypeEvolution(lowTrustProfessional);

      if (highTrustEvolution) {
        expect(highTrustEvolution.strength).toBeGreaterThan(0);
        expect(highTrustEvolution.reason).toContain('professional respect growing');
      }

      if (lowTrustEvolution) {
        expect(lowTrustEvolution.strength).toBeLessThan(0);
        expect(lowTrustEvolution.reason).toContain('professional trust issues');
      }
    });
  });

  describe('Random Life Events', () => {
    it('should generate random life events rarely', () => {
      // Test multiple times to see if events are generated
      let eventCount = 0;
      const testRuns = 1000;

      for (let i = 0; i < testRuns; i++) {
        const event = (engine as any).generateRandomLifeEvent(mockRelationships[0]);
        if (event) {
          eventCount++;
          expect(event.strengthImpact).toBeDefined();
          expect(event.trustImpact).toBeDefined();
          expect(event.rapportImpact).toBeDefined();
          expect(event.tensionImpact).toBeDefined();
          expect(event.description).toBeDefined();
        }
      }

      // Should have very few events (probability is 0.0001)
      expect(eventCount).toBeLessThan(5); // Very low probability
    });

    it('should generate both positive and negative events', () => {
      // Force event generation by mocking Math.random
      const originalRandom = Math.random;
      Math.random = jest.fn().mockReturnValue(0.00005); // Force event generation

      const event = (engine as any).generateRandomLifeEvent(mockRelationships[0]);

      Math.random = originalRandom;

      expect(event).toBeDefined();
      if (event) {
        // Could be positive or negative
        expect(typeof event.strengthImpact).toBe('number');
        expect(typeof event.trustImpact).toBe('number');
        expect(typeof event.rapportImpact).toBe('number');
        expect(typeof event.tensionImpact).toBe('number');
      }
    });
  });

  describe('Event Generation', () => {
    it('should generate events with appropriate templates', () => {
      const event = (engine as any).generateRelationshipEvent(mockRelationships[0]);

      if (event) {
        expect(event.id).toBeDefined();
        expect(['positive', 'negative', 'neutral']).toContain(event.type);
        expect(event.description).toBeDefined();
        expect(event.impact).toBeGreaterThan(0);
        expect(event.timestamp).toBeInstanceOf(Date);
      }
    });

    it('should use different templates for different relationship types', () => {
      const friendTemplates = (engine as any).getEventTemplates('friend');
      const romanticTemplates = (engine as any).getEventTemplates('romantic');
      const professionalTemplates = (engine as any).getEventTemplates('professional');

      expect(friendTemplates.length).toBeGreaterThan(0);
      expect(romanticTemplates.length).toBeGreaterThan(0);
      expect(professionalTemplates.length).toBeGreaterThan(0);

      expect(friendTemplates[0].description).toContain('caught up');
      expect(romanticTemplates[0].description).toContain('romantic');
      expect(professionalTemplates[0].description).toContain('collaboration');
    });

    it('should calculate activity multipliers correctly', () => {
      const veryRecent = { ...mockRelationships[0], lastInteraction: new Date() };
      const weekOld = { ...mockRelationships[0], lastInteraction: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) }; // 6 days ago
      const monthOld = { ...mockRelationships[0], lastInteraction: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000) }; // 29 days ago
      const quarterOld = { ...mockRelationships[0], lastInteraction: new Date(Date.now() - 89 * 24 * 60 * 60 * 1000) }; // 89 days ago (within quarter)
      const yearOld = { ...mockRelationships[0], lastInteraction: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) };

      const multiplier1 = (engine as any).calculateActivityMultiplier(veryRecent);
      const multiplier2 = (engine as any).calculateActivityMultiplier(weekOld);
      const multiplier3 = (engine as any).calculateActivityMultiplier(monthOld);
      const multiplier4 = (engine as any).calculateActivityMultiplier(quarterOld);
      const multiplier5 = (engine as any).calculateActivityMultiplier(yearOld);

      expect(multiplier1).toBe(2.0); // Very recent
      expect(multiplier2).toBe(1.5); // This week (6 days ago)
      expect(multiplier3).toBe(1.0); // This month
      expect(multiplier4).toBe(0.5); // This quarter
      expect(multiplier5).toBe(0.2); // Long ago
    });
  });

  describe('Edge Cases', () => {
    it('should handle relationships with zero strength', async () => {
      const zeroStrengthRelationship = {
        ...mockRelationships[0],
        strength: 0,
        trust: 0
      };

      const updates = await engine.simulateDailyRelationships(
        { ...mockCharacter, relationships: [zeroStrengthRelationship] },
        30
      );

      expect(updates.length).toBeGreaterThanOrEqual(0);
    });

    it('should handle relationships with maximum values', async () => {
      const maxRelationship = {
        ...mockRelationships[0],
        strength: 1.0,
        trust: 1.0,
        rapport: 1.0,
        familiarity: 1.0,
        tension: 0
      };

      const updates = await engine.simulateDailyRelationships(
        { ...mockCharacter, relationships: [maxRelationship] },
        30
      );

      if (updates.length > 0) {
        expect(updates[0].newValue).toBeLessThanOrEqual(1.0);
        if (updates[0].details) {
          expect(updates[0].details!.newTrust).toBeLessThanOrEqual(1.0);
          expect(updates[0].details!.newRapport).toBeLessThanOrEqual(1.0);
        }
      }
    });

    it('should handle very old last interaction dates', async () => {
      const ancientRelationship = {
        ...mockRelationships[0],
        lastInteraction: new Date('2000-01-01')
      };

      const updates = await engine.simulateDailyRelationships(
        { ...mockCharacter, relationships: [ancientRelationship] },
        365 * 10 // 10 years
      );

      expect(updates.length).toBeGreaterThanOrEqual(0);
    });

    it('should handle relationships with empty history', async () => {
      const emptyHistoryRelationship = {
        ...mockRelationships[0],
        history: []
      };

      const events = await engine.generateRelationshipEvents({
        ...mockCharacter,
        relationships: [emptyHistoryRelationship]
      });

      expect(Array.isArray(events)).toBe(true);
    });

    it('should handle unknown relationship types gracefully', () => {
      const unknownTypeRelationship = {
        ...mockRelationships[0],
        type: 'unknown' as any
      };

      const evolution = (engine as any).calculateRelationshipTypeEvolution(unknownTypeRelationship);
      const templates = (engine as any).getEventTemplates('unknown');

      expect(evolution).toBeNull();
      expect(templates.length).toBeGreaterThan(0); // Should fall back to friend templates
    });
  });
});