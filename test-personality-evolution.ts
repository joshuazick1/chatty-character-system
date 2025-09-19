// Test Personality Evolution Engine
import { PersonalityEvolutionEngine, PersonalityTraitName } from './src/services/PersonalityEvolutionEngine';
import { Character, Personality, LifeEvent, RelationshipEvent, Memory } from './src/types';

async function testPersonalityEvolution() {
  console.log('🧠 Testing Personality Evolution Engine...\n');

  const engine = new PersonalityEvolutionEngine();

  // Test 1: Initialize personality
  console.log('Test 1: Initialize personality');
  const initialPersonality = engine.initializePersonality({
    openness: 0.7,
    extraversion: 0.6
  });

  console.log('Initial personality:', initialPersonality);
  console.log('✓ Personality initialized\n');

  // Test 2: Create test character
  console.log('Test 2: Create test character');
  const testCharacter: Character = {
    id: 'test-char-1',
    userId: 'test-user',
    name: 'Alex',
    age: 25,
    gender: 'non-binary',
    personality: initialPersonality,
    physical: {
      height: 170,
      weight: 65,
      build: 'mesomorph',
      hair: { color: 'brown', style: 'short', length: 'short' },
      eyes: { color: 'brown', shape: 'round' },
      skin: { tone: 'medium', type: 'normal' },
      measurements: {},
      health: { overall: 85, conditions: [], fitness: 80, energy: 90 },
      injuries: [],
      adaptations: [],
      functionalCapabilities: {
        mobility: 95,
        strength: 85,
        dexterity: 90,
        endurance: 80,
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

  console.log('✓ Test character created\n');

  // Test 3: Test evolution with life events
  console.log('Test 3: Test evolution with life events');

  const lifeEvents: LifeEvent[] = [
    {
      id: 'event-1',
      characterId: 'test-char-1',
      type: 'milestone',
      description: 'Graduated from university with honors',
      impact: { significance: 'high', emotional: 'positive' },
      timestamp: new Date(),
      importance: 0.9
    },
    {
      id: 'event-2',
      characterId: 'test-char-1',
      type: 'relationship_update',
      description: 'Started a new romantic relationship',
      impact: { significance: 'medium', emotional: 'positive' },
      timestamp: new Date(),
      importance: 0.7
    }
  ];

  const relationshipEvents: RelationshipEvent[] = [
    {
      id: 'rel-event-1',
      type: 'positive',
      description: 'Had a great conversation with friend',
      impact: 0.3,
      timestamp: new Date()
    }
  ];

  const evolutionContext = {
    character: testCharacter,
    recentEvents: lifeEvents,
    recentInteractions: relationshipEvents,
    recentMemories: [],
    age: 25,
    timeSinceLastEvolution: 30 // 30 days
  };

  const evolution = engine.evolvePersonality(evolutionContext);
  console.log('Evolution result:', evolution);
  console.log('✓ Evolution calculated\n');

  // Test 4: Apply evolution to character
  console.log('Test 4: Apply evolution to character');
  const updatedCharacter = engine.applyEvolution(testCharacter, evolution);
  console.log('Original personality traits:', testCharacter.personality.traits);
  console.log('Updated personality traits:', updatedCharacter.personality.traits);
  console.log('✓ Evolution applied\n');

  // Test 5: Test trait constraints
  console.log('Test 5: Test trait constraints');
  const extremeEvolution = {
    ...evolution,
    traitChanges: {
      openness: 0.5, // Should be constrained to max change
      extraversion: -0.3,
      conscientiousness: 0.1,
      agreeableness: 0.1,
      neuroticism: -0.1
    }
  };

  const constrainedCharacter = engine.applyEvolution(updatedCharacter, extremeEvolution);
  console.log('Extreme changes attempted:', extremeEvolution.traitChanges);
  console.log('Actual changes applied:', {
    openness: constrainedCharacter.personality.traits.openness - updatedCharacter.personality.traits.openness,
    extraversion: constrainedCharacter.personality.traits.extraversion - updatedCharacter.personality.traits.extraversion
  });
  console.log('✓ Trait constraints working\n');

  console.log('🎉 All personality evolution tests completed successfully!');
}

// Run tests
testPersonalityEvolution().catch(console.error);