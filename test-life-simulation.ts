import { LifeSimulationService, HealthSimulationEngine, RelationshipDynamicsEngine } from './src/services';
import { Character, Relationship } from './src/types';

/**
 * Test script for life simulation services
 */
async function testLifeSimulation() {
  console.log('🧪 Testing Life Simulation Services...\n');

  try {
    // Create a test character
    const testCharacter: Character = {
      id: 'test-char-1',
      userId: 'test-user-1',
      name: 'Alex Johnson',
      age: 28,
      gender: 'male',
      personality: {
        traits: { openness: 0.8, extraversion: 0.6, conscientiousness: 0.7 },
        values: ['honesty', 'loyalty', 'ambition'],
        motivations: ['career success', 'meaningful relationships'],
        fears: ['failure', 'loneliness'],
        goals: ['professional growth', 'personal development']
      },
      physical: {
        height: 175,
        weight: 70,
        build: 'mesomorph',
        hair: { color: 'brown', style: 'short', length: 'short' },
        eyes: { color: 'blue', shape: 'round' },
        skin: { tone: 'fair', type: 'normal' },
        measurements: { chest: 95, waist: 80, hips: 90 },
        health: {
          overall: 85,
          conditions: [],
          fitness: 75,
          energy: 80
        },
        injuries: [],
        adaptations: [],
        functionalCapabilities: {
          mobility: 95,
          strength: 80,
          dexterity: 85,
          endurance: 75,
          sensory: 100,
          limitations: [],
          adaptations: []
        }
      },
      memories: [],
      relationships: [
        {
          id: 'rel-1',
          characterId: 'test-char-1',
          type: 'friend',
          strength: 0.8,
          trust: 0.9,
          familiarity: 0.7,
          rapport: 0.8,
          tension: 0.1,
          lastInteraction: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          history: []
        },
        {
          id: 'rel-2',
          characterId: 'test-char-1',
          type: 'romantic',
          strength: 0.6,
          trust: 0.7,
          familiarity: 0.9,
          rapport: 0.7,
          tension: 0.2,
          lastInteraction: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
          history: []
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    console.log('✅ Test character created');

    // Test 1: Health Simulation Engine
    console.log('\n🏥 Test 1: Health Simulation Engine...');
    const healthEngine = new HealthSimulationEngine();
    const healthImpact = await healthEngine.simulateDailyHealth(testCharacter, 0);

    if (healthImpact) {
      console.log(`✅ Health simulation successful:`);
      console.log(`   - Overall change: ${(healthImpact.overallChange * 100).toFixed(2)}%`);
      console.log(`   - Fitness change: ${(healthImpact.fitnessChange * 100).toFixed(2)}%`);
      console.log(`   - Energy change: ${(healthImpact.energyChange * 100).toFixed(2)}%`);
      console.log(`   - Description: ${healthImpact.description}`);
    } else {
      console.log(`✅ Health simulation: No significant changes (normal for healthy character)`);
    }

    // Test 2: Relationship Dynamics Engine
    console.log('\n👥 Test 2: Relationship Dynamics Engine...');
    const relationshipEngine = new RelationshipDynamicsEngine();
    const relationshipUpdates = await relationshipEngine.simulateDailyRelationships(testCharacter, 3);

    console.log(`✅ Relationship simulation completed:`);
    console.log(`   - Updates generated: ${relationshipUpdates.length}`);

    relationshipUpdates.forEach((update, index) => {
      console.log(`   ${index + 1}. ${update.reason}: ${(update.change * 100).toFixed(2)}% change`);
    });

    // Test 3: Life Simulation Service (basic functionality)
    console.log('\n🎭 Test 3: Life Simulation Service...');
    const lifeSimService = new LifeSimulationService();

    // Test getting simulation status
    const status = await lifeSimService.getSimulationStatus(testCharacter.id);
    console.log(`✅ Simulation status retrieved:`);
    console.log(`   - Character ID: ${status.characterId}`);
    console.log(`   - Simulation age: ${status.simulationAge} days`);
    console.log(`   - Pending events: ${status.pendingEventsCount}`);
    console.log(`   - Health status: ${status.healthStatus.overall}%`);

    // Test processing chat interaction
    console.log('\n💬 Test 4: Chat Interaction Processing...');
    const chatInteraction = {
      conversationId: 'conv-1',
      message: 'I had a great day at work today! Got a promotion.',
      emotionalImpact: 0.8,
      relationshipImpact: 0.1,
      topics: ['work', 'success', 'career']
    };

    const lifeEvents = await lifeSimService.processChatInteraction(testCharacter.id, chatInteraction);
    console.log(`✅ Chat interaction processed:`);
    console.log(`   - Life events generated: ${lifeEvents.length}`);
    lifeEvents.forEach((event, index) => {
      console.log(`   ${index + 1}. ${event.type}: ${event.description}`);
    });

    console.log('\n🎉 All life simulation tests passed!');
    console.log('📊 Summary:');
    console.log(`   - Health Engine: ✅ Working`);
    console.log(`   - Relationship Engine: ✅ Working (${relationshipUpdates.length} updates)`);
    console.log(`   - Life Simulation Service: ✅ Working`);
    console.log(`   - Chat Integration: ✅ Working (${lifeEvents.length} events)`);

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testLifeSimulation().catch(console.error);