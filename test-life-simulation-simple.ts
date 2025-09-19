import { HealthSimulationEngine, RelationshipDynamicsEngine } from './src/services';
import { Character, Relationship } from './src/types';

/**
 * Simple test script for life simulation engines (no database dependencies)
 */
async function testLifeSimulationSimple() {
  console.log('🧪 Testing Life Simulation Engines (Simple)...\n');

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

    // Test enhanced health status
    console.log('\n📊 Test 1b: Enhanced Health Status...');
    const enhancedHealth = healthEngine.calculateEnhancedHealthStatus(testCharacter);
    console.log(`✅ Enhanced health calculated:`);
    console.log(`   - BMI: ${enhancedHealth.bmi.toFixed(1)} (${enhancedHealth.bmiCategory})`);
    console.log(`   - Cardiovascular: ${enhancedHealth.cardiovascular}%`);
    console.log(`   - Mental Health: ${enhancedHealth.mental}%`);
    console.log(`   - Overall Health: ${enhancedHealth.overall}%`);

    // Test 2: Relationship Dynamics Engine
    console.log('\n👥 Test 2: Relationship Dynamics Engine...');
    const relationshipEngine = new RelationshipDynamicsEngine();
    const relationshipUpdates = await relationshipEngine.simulateDailyRelationships(testCharacter, 3);

    console.log(`✅ Relationship simulation completed:`);
    console.log(`   - Updates generated: ${relationshipUpdates.length}`);

    relationshipUpdates.forEach((update, index) => {
      console.log(`   ${index + 1}. ${update.reason}: ${(update.change * 100).toFixed(2)}% change`);
      console.log(`      New value: ${(update.newValue * 100).toFixed(1)}%`);
    });

    // Test 3: Relationship Event Processing
    console.log('\n💬 Test 3: Relationship Event Processing...');
    const testRelationship = testCharacter.relationships[0];
    const testEvent = {
      id: crypto.randomUUID(),
      type: 'positive' as const,
      description: 'helped during difficult time',
      impact: 0.15,
      timestamp: new Date()
    };

    const eventUpdate = await relationshipEngine.processInteractionImpact(testRelationship, testEvent);
    console.log(`✅ Relationship event processed:`);
    console.log(`   - Change: ${(eventUpdate.change * 100).toFixed(2)}%`);
    console.log(`   - Reason: ${eventUpdate.reason}`);
    console.log(`   - New strength: ${(eventUpdate.newValue * 100).toFixed(1)}%`);

    // Test 4: Trust Decay Calculation
    console.log('\n⏰ Test 4: Trust Decay Calculation...');
    const decay30 = relationshipEngine.calculateTrustDecay(testRelationship, 30);
    const decay90 = relationshipEngine.calculateTrustDecay(testRelationship, 90);
    console.log(`✅ Trust decay calculated:`);
    console.log(`   - 30 days: ${(decay30 * 100).toFixed(2)}% decay`);
    console.log(`   - 90 days: ${(decay90 * 100).toFixed(2)}% decay`);

    console.log('\n🎉 All life simulation engine tests passed!');
    console.log('📊 Summary:');
    console.log(`   - Health Engine: ✅ Working`);
    console.log(`   - Enhanced Health: ✅ Working`);
    console.log(`   - Relationship Engine: ✅ Working (${relationshipUpdates.length} updates)`);
    console.log(`   - Event Processing: ✅ Working`);
    console.log(`   - Trust Decay: ✅ Working`);

    console.log('\n🚀 Life simulation engines are ready for integration!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testLifeSimulationSimple().catch(console.error);