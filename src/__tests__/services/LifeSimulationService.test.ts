import { LifeSimulationService, createLifeSimulationService } from '../../services/LifeSimulationService';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { Character, SimulationResult, LifeEvent, AutonomousAction } from '../../types';

// Mock dependencies
jest.mock('../../services/ChatService');
jest.mock('../../services/MemoryRetrievalService');
jest.mock('../../services/AIService');
jest.mock('../../services/HealthSimulationEngine');
jest.mock('../../services/RelationshipDynamicsEngine');
jest.mock('../../services/PersonalityEvolutionEngine');

const mockDb = new InMemoryStorage() as any;

describe('LifeSimulationService', () => {
  let lifeSimulationService: LifeSimulationService;
  let mockChatService: any;
  let mockMemoryService: any;
  let mockAiService: any;
  let mockHealthEngine: any;
  let mockRelationshipEngine: any;
  let mockPersonalityEngine: any;
  let mockDecisionEngine: any;
  let testCharacter: Character;

  beforeAll(() => {
    testCharacter = {
      id: 'test-character-1',
      userId: 'test-user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: {
          openness: 0.7,
          conscientiousness: 0.6,
          extraversion: 0.8,
          agreeableness: 0.7,
          neuroticism: 0.3
        },
        values: ['Honesty', 'Compassion'],
        motivations: ['Help others', 'Learn new things'],
        fears: ['Failure'],
        goals: ['Career success', 'Strong relationships']
      },
      physical: {
        height: 165,
        weight: 60,
        build: 'mesomorph',
        hair: {
          color: 'brown',
          style: 'long',
          length: 'shoulder'
        },
        eyes: {
          color: 'blue',
          shape: 'round'
        },
        skin: {
          tone: 'fair',
          type: 'normal'
        },
        measurements: {},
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
          strength: 80,
          dexterity: 85,
          endurance: 75,
          sensory: 100,
          limitations: [],
          adaptations: []
        }
      },
      relationships: [
        {
          id: 'rel-1',
          characterId: 'test-character-1',
          type: 'friend',
          strength: 0.7,
          trust: 0.8,
          rapport: 0.6,
          tension: 0.2,
          familiarity: 0.5,
          lastInteraction: new Date(Date.now() - 24 * 60 * 60 * 1000),
          history: []
        }
      ],
      memories: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });

  beforeEach(() => {
    // Clear mocks
    jest.clearAllMocks();

    // Create mock services
    mockChatService = {
      processMessage: jest.fn(),
      getConversationHistory: jest.fn()
    };

    mockMemoryService = {
      retrieveRelevantMemories: jest.fn(),
      storeMemory: jest.fn()
    };

    mockAiService = {
      generateResponse: jest.fn(),
      analyzePersonality: jest.fn()
    };

    mockHealthEngine = {
      simulateDailyHealth: jest.fn()
    };

    mockRelationshipEngine = {
      simulateDailyRelationships: jest.fn()
    };

    mockPersonalityEngine = {
      simulateDailyEvolution: jest.fn()
    };

    mockDecisionEngine = {
      generateActions: jest.fn()
    };

    // Mock database methods
    mockDb.getCharacter = jest.fn().mockResolvedValue(testCharacter);
    mockDb.createLifeEvent = jest.fn().mockResolvedValue(undefined);
    mockDb.getLifeEventsByCharacter = jest.fn().mockResolvedValue([]);
    mockDb.getPendingAutonomousActions = jest.fn().mockResolvedValue([]);
    mockDb.createAutonomousAction = jest.fn().mockResolvedValue(undefined);
    mockDb.markAutonomousActionExecuted = jest.fn().mockResolvedValue(undefined);

    // Create service with mocks
    lifeSimulationService = new LifeSimulationService(
      mockDb,
      mockChatService,
      mockMemoryService,
      mockAiService
    );

    // Replace engines with mocks
    (lifeSimulationService as any).healthEngine = mockHealthEngine;
    (lifeSimulationService as any).relationshipEngine = mockRelationshipEngine;
    (lifeSimulationService as any).personalityEngine = mockPersonalityEngine;
    (lifeSimulationService as any).decisionEngine = mockDecisionEngine;
  });

  describe('simulateDay', () => {
    it('should simulate a full day of character life', async () => {
      // Setup mocks
      mockHealthEngine.simulateDailyHealth.mockResolvedValue({
        overallChange: -0.02,
        conditions: [],
        fitnessChange: -0.01,
        energyChange: -0.03,
        description: 'Age-related health changes'
      });

      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([
        {
          relationshipId: 'rel-1',
          type: 'strength',
          change: 0.01,
          reason: 'time decay',
          newValue: 0.71,
          details: {
            trustChange: 0.005,
            familiarityChange: 0.002,
            rapportChange: 0.008,
            tensionChange: 0,
            newTrust: 0.805,
            newFamiliarity: 0.502,
            newRapport: 0.608,
            newTension: 0.2
          }
        }
      ]);

      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue(null);

      const result = await lifeSimulationService.simulateDay(testCharacter.id);

      expect(result).toBeDefined();
      expect(result.characterId).toBe(testCharacter.id);
      expect(result.simulationType).toBe('daily');
      expect(result.duration).toBe(1);
      expect(result.events).toHaveLength(2); // Health + relationship events
      expect(result.changes.health).toBeDefined();
      expect(result.changes.relationships).toHaveLength(1);
      expect(result.changes.personality).toBeNull();
    });

    it('should handle simulation errors gracefully', async () => {
      mockDb.getCharacter.mockRejectedValue(new Error('Database error'));

      await expect(lifeSimulationService.simulateDay('invalid-id'))
        .rejects
        .toThrow('Database error');
    });

    it('should emit simulationComplete event', async () => {
      const eventSpy = jest.fn();
      lifeSimulationService.on('simulationComplete', eventSpy);

      mockHealthEngine.simulateDailyHealth.mockResolvedValue(null);
      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([]);
      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue(null);

      await lifeSimulationService.simulateDay(testCharacter.id);

      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          characterId: testCharacter.id,
          simulationType: 'daily'
        })
      );
    });
  });

  describe('simulateWeek', () => {
    it('should simulate 7 days and aggregate results', async () => {
      mockHealthEngine.simulateDailyHealth.mockResolvedValue({
        overallChange: -0.01,
        conditions: [],
        fitnessChange: -0.005,
        energyChange: -0.015,
        description: 'Weekly health changes'
      });

      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([]);
      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue(null);

      const result = await lifeSimulationService.simulateWeek(testCharacter.id);

      expect(result.simulationType).toBe('weekly');
      expect(result.duration).toBe(7);
      expect(result.events).toHaveLength(7); // 7 daily health events
      expect(result.changes.health).toBeDefined();
    });
  });

  describe('processChatInteraction', () => {
    const interaction = {
      conversationId: 'conv-1',
      message: 'Hello! How are you doing?',
      emotionalImpact: 0.3,
      relationshipImpact: 0.2,
      topics: ['greeting', 'wellbeing']
    };

    it('should process chat interaction and create events', async () => {
      const events = await lifeSimulationService.processChatInteraction(testCharacter.id, interaction);

      expect(events).toHaveLength(3); // Emotional + relationship + personality events
      expect(events[0].type).toBe('emotional_event');
      expect(events[1].type).toBe('relationship_update');
      expect(events[2].type).toBe('personality_insight');
      expect(mockDb.createLifeEvent).toHaveBeenCalledTimes(3);
    });

    it('should handle interactions without relationship impact', async () => {
      const neutralInteraction = {
        ...interaction,
        relationshipImpact: undefined
      };

      const events = await lifeSimulationService.processChatInteraction(testCharacter.id, neutralInteraction);

      expect(events).toHaveLength(2); // Emotional event + personality insights
      expect(events[0].type).toBe('emotional_event');
      expect(events[1].type).toBe('personality_insight');
    });
  });

  describe('generateAutonomousActions', () => {
    it('should generate autonomous actions for character', async () => {
      const mockActions: AutonomousAction[] = [
        {
          id: 'action-1',
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          type: 'message',
          content: 'Just checking in!',
          priority: 0.5,
          context: { checkIn: true },
          timestamp: new Date(),
          executed: false
        }
      ];

      mockDecisionEngine.generateActions.mockResolvedValue(mockActions);

      const actions = await lifeSimulationService.generateAutonomousActions(testCharacter.id);

      expect(actions).toEqual(mockActions);
      expect(mockDecisionEngine.generateActions).toHaveBeenCalledWith(testCharacter, expect.any(Number));
    });
  });

  describe('checkAndTriggerAutonomousActions', () => {
    it('should trigger health-based actions for poor health', async () => {
      const poorHealthCharacter = {
        ...testCharacter,
        physical: {
          ...testCharacter.physical,
          health: {
            ...testCharacter.physical.health,
            overall: 0.2 // Poor health
          }
        }
      };

      mockDb.getCharacter.mockResolvedValue(poorHealthCharacter);

      const actions = await lifeSimulationService.checkAndTriggerAutonomousActions(testCharacter.id);

      expect(actions).toHaveLength(1);
      expect(actions[0].type).toBe('notification');
      expect(actions[0].priority).toBe(0.8);
      expect(mockDb.createAutonomousAction).toHaveBeenCalledWith(actions[0]);
    });

    it('should trigger time-based actions for long inactivity', async () => {
      // Mock simulation age > 7 days
      (lifeSimulationService as any).getSimulationAge = jest.fn().mockResolvedValue(10);

      const actions = await lifeSimulationService.checkAndTriggerAutonomousActions(testCharacter.id);

      expect(actions.some(action => action.type === 'message')).toBe(true);
    });

    it('should trigger milestone-based actions', async () => {
      const recentMilestone: LifeEvent = {
        id: 'milestone-1',
        characterId: testCharacter.id,
        type: 'milestone',
        description: 'Major life achievement',
        impact: { achievement: true },
        timestamp: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
        importance: 0.9
      };

      mockDb.getLifeEventsByCharacter.mockResolvedValue([recentMilestone]);

      const actions = await lifeSimulationService.checkAndTriggerAutonomousActions(testCharacter.id);

      expect(actions.some(action => action.type === 'message')).toBe(true);
      expect(actions.find(action => action.type === 'message')?.priority).toBe(0.7);
    });
  });

  describe('executePendingAutonomousActions', () => {
    it('should execute pending actions successfully', async () => {
      const pendingActions: AutonomousAction[] = [
        {
          id: 'action-1',
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          type: 'message',
          content: 'Test message',
          priority: 0.5,
          context: {},
          timestamp: new Date(),
          executed: false
        }
      ];

      mockDb.getPendingAutonomousActions.mockResolvedValue(pendingActions);

      await lifeSimulationService.executePendingAutonomousActions(testCharacter.id);

      expect(mockDb.markAutonomousActionExecuted).toHaveBeenCalledWith('action-1', { success: true });
    });

    it('should handle execution failures gracefully', async () => {
      const failingAction: AutonomousAction = {
        id: 'action-2',
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        type: 'invalid_type' as any,
        content: 'Test',
        priority: 0.5,
        context: {},
        timestamp: new Date(),
        executed: false
      };

      mockDb.getPendingAutonomousActions.mockResolvedValue([failingAction]);

      await lifeSimulationService.executePendingAutonomousActions(testCharacter.id);

      expect(mockDb.markAutonomousActionExecuted).toHaveBeenCalledWith('action-2', {
        success: false,
        error: expect.any(String)
      });
    });
  });

  describe('getExecutableAutonomousActions', () => {
    it('should return high priority actions immediately', async () => {
      const highPriorityAction: AutonomousAction = {
        id: 'action-1',
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        type: 'notification',
        content: 'Urgent!',
        priority: 0.9, // High priority
        context: {},
        timestamp: new Date(),
        executed: false
      };

      mockDb.getPendingAutonomousActions.mockResolvedValue([highPriorityAction]);

      const executable = await lifeSimulationService.getExecutableAutonomousActions(testCharacter.id);

      expect(executable).toHaveLength(1);
      expect(executable[0].id).toBe('action-1');
    });

    it('should delay medium priority actions', async () => {
      const mediumPriorityAction: AutonomousAction = {
        id: 'action-2',
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        type: 'message',
        content: 'Regular check-in',
        priority: 0.6, // Medium priority
        context: {},
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        executed: false
      };

      mockDb.getPendingAutonomousActions.mockResolvedValue([mediumPriorityAction]);

      const executable = await lifeSimulationService.getExecutableAutonomousActions(testCharacter.id);

      expect(executable).toHaveLength(1); // Should be executable after 2 hours
    });

    it('should delay low priority actions longer', async () => {
      const lowPriorityAction: AutonomousAction = {
        id: 'action-3',
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        type: 'message',
        content: 'Casual message',
        priority: 0.3, // Low priority
        context: {},
        timestamp: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
        executed: false
      };

      mockDb.getPendingAutonomousActions.mockResolvedValue([lowPriorityAction]);

      const executable = await lifeSimulationService.getExecutableAutonomousActions(testCharacter.id);

      expect(executable).toHaveLength(0); // Should wait 30 minutes
    });
  });

  describe('getSimulationStatus', () => {
    it('should return comprehensive simulation status', async () => {
      const status = await lifeSimulationService.getSimulationStatus(testCharacter.id);

      expect(status.characterId).toBe(testCharacter.id);
      expect(status).toHaveProperty('lastSimulation');
      expect(status).toHaveProperty('simulationAge');
      expect(status).toHaveProperty('pendingEventsCount');
      expect(status).toHaveProperty('nextSimulationDue');
      expect(status).toHaveProperty('healthStatus');
      expect(status).toHaveProperty('relationshipSummary');
    });
  });

  describe('syncWithChatContext', () => {
    it('should sync life simulation state with chat context', async () => {
      const syncSpy = jest.spyOn(lifeSimulationService as any, 'getCurrentLifeState');

      await lifeSimulationService.syncWithChatContext(testCharacter.id);

      expect(syncSpy).toHaveBeenCalled();
    });

    it('should handle sync errors gracefully', async () => {
      (lifeSimulationService as any).getCurrentLifeState = jest.fn().mockRejectedValue(new Error('Sync error'));

      // Should not throw
      await expect(lifeSimulationService.syncWithChatContext(testCharacter.id)).resolves.not.toThrow();
    });
  });

  describe('Factory Function', () => {
    it('should create service with default dependencies', () => {
      const service = createLifeSimulationService();
      expect(service).toBeInstanceOf(LifeSimulationService);
    });

    it('should create service with custom dependencies', () => {
      const customService = createLifeSimulationService(mockDb, mockChatService, mockMemoryService, mockAiService);
      expect(customService).toBeInstanceOf(LifeSimulationService);
    });
  });

  describe('Event Handling', () => {
    it('should handle simulation complete events', async () => {
      const handleCompleteSpy = jest.spyOn(lifeSimulationService as any, 'handleSimulationComplete');

      mockHealthEngine.simulateDailyHealth.mockResolvedValue(null);
      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([]);
      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue(null);

      await lifeSimulationService.simulateDay(testCharacter.id);

      expect(handleCompleteSpy).toHaveBeenCalled();
    });

    it('should handle life event triggers', async () => {
      const handleEventSpy = jest.spyOn(lifeSimulationService as any, 'handleLifeEvent');

      const testEvent: LifeEvent = {
        id: 'event-1',
        characterId: testCharacter.id,
        type: 'milestone',
        description: 'Major achievement',
        impact: { achievement: true },
        timestamp: new Date(),
        importance: 0.9
      };

      // Trigger event handling
      (lifeSimulationService as any).emit('lifeEvent', testEvent);

      expect(handleEventSpy).toHaveBeenCalledWith(testEvent);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle character not found errors', async () => {
      mockDb.getCharacter.mockRejectedValue(new Error('Character not found'));

      await expect(lifeSimulationService.simulateDay('nonexistent-id'))
        .rejects
        .toThrow('Character not found');
    });

    it('should handle engine failures gracefully', async () => {
      mockHealthEngine.simulateDailyHealth.mockRejectedValue(new Error('Engine failure'));
      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([]);
      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue(null);

      const result = await lifeSimulationService.simulateDay(testCharacter.id);

      expect(result.events).toHaveLength(0); // No health events due to failure
      expect(result.changes.health).toBeNull();
    });

    it('should handle empty autonomous action results', async () => {
      mockDecisionEngine.generateActions.mockResolvedValue([]);

      const actions = await lifeSimulationService.generateAutonomousActions(testCharacter.id);

      expect(actions).toHaveLength(0);
    });

    it('should handle decision engine fallback for introverted characters', async () => {
      const introvertedCharacter = {
        ...testCharacter,
        personality: {
          ...testCharacter.personality,
          traits: {
            ...testCharacter.personality.traits,
            extraversion: 0.3 // Introverted
          }
        }
      };

      mockDb.getCharacter.mockResolvedValue(introvertedCharacter);
      (lifeSimulationService as any).decisionEngine = null; // Force fallback

      const actions = await lifeSimulationService.generateAutonomousActions(testCharacter.id);

      expect(actions).toHaveLength(1);
      expect(actions[0].content).toBe('Just checking in!');
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complex multi-day simulation chains', async () => {
      mockHealthEngine.simulateDailyHealth.mockResolvedValue({
        overallChange: -0.005,
        conditions: [],
        fitnessChange: 0.01,
        energyChange: -0.01,
        description: 'Balanced daily changes'
      });

      mockRelationshipEngine.simulateDailyRelationships.mockResolvedValue([
        {
          relationshipId: 'rel-1',
          type: 'trust',
          change: 0.02,
          reason: 'consistent interaction',
          newValue: 0.82,
          details: {
            trustChange: 0.02,
            familiarityChange: 0.01,
            rapportChange: 0.015,
            tensionChange: -0.005,
            newTrust: 0.82,
            newFamiliarity: 0.51,
            newRapport: 0.615,
            newTension: 0.195
          }
        }
      ]);

      mockPersonalityEngine.simulateDailyEvolution.mockResolvedValue({
        traitChanges: { conscientiousness: 0.01 },
        insight: 'Growing more disciplined through routine'
      });

      const result = await lifeSimulationService.simulateWeek(testCharacter.id);

      expect(result.duration).toBe(7);
      expect(result.events.length).toBeGreaterThan(7); // Health + relationship + personality events
      expect(result.changes.health).toBeDefined();
      expect(result.changes.relationships).toHaveLength(7); // One per day
      expect(result.changes.personality).toBeDefined();
    });

    it('should process complex chat interactions with multiple impacts', async () => {
      const complexInteraction = {
        conversationId: 'conv-complex',
        message: 'I\'ve been thinking about our future together and I\'m really committed to making this work.',
        emotionalImpact: 0.8,
        relationshipImpact: 0.6,
        topics: ['commitment', 'future', 'relationship', 'emotional']
      };

      const events = await lifeSimulationService.processChatInteraction(testCharacter.id, complexInteraction);

      expect(events.length).toBeGreaterThanOrEqual(2);
      expect(events.some(e => e.type === 'emotional_event')).toBe(true);
      expect(events.some(e => e.type === 'relationship_update')).toBe(true);
      expect(events.some(e => e.type === 'personality_insight')).toBe(true);
    });

    it('should handle autonomous action execution pipeline', async () => {
      // Setup pending actions
      const pendingActions: AutonomousAction[] = [
        {
          id: 'action-1',
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          type: 'message',
          content: 'High priority message',
          priority: 0.9,
          context: { urgent: true },
          timestamp: new Date(),
          executed: false
        },
        {
          id: 'action-2',
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          type: 'notification',
          content: 'Regular notification',
          priority: 0.4,
          context: { routine: true },
          timestamp: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago (too recent for low priority)
          executed: false
        }
      ];

      mockDb.getPendingAutonomousActions.mockResolvedValue(pendingActions);

      // Get executable actions
      const executable = await lifeSimulationService.getExecutableAutonomousActions(testCharacter.id);
      expect(executable).toHaveLength(1); // Only high priority
      expect(executable[0].id).toBe('action-1');

      // Execute actions
      await lifeSimulationService.executePendingAutonomousActions(testCharacter.id);

      expect(mockDb.markAutonomousActionExecuted).toHaveBeenCalledWith('action-1', { success: true });
    });
  });
});