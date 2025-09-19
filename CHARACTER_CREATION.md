# Character Creation Guide

## 🎯 AI-Assisted Character Creation

The Chatty Character System uses intelligent AI assistance to create realistic, medically-plausible characters from minimal user input. This approach eliminates tedious manual configuration while ensuring anatomical accuracy and functional consistency.

## 📝 User Input Requirements

### Minimal Input (3-5 Fields)

#### 1. Basic Demographics
```typescript
interface BasicInfo {
  name: string;              // Character name
  age: number;              // Age in years (18-100)
  gender: string;           // Gender identity (male/female/non-binary/etc.)
  ethnicity?: string;       // Optional ethnic background
}
```

#### 2. Physical Build Profile
```typescript
interface PhysicalProfile {
  build: 'slender' | 'average' | 'athletic' | 'stocky' | 'muscular';
  heightRange: { min: number; max: number }; // cm
  fitness: 'sedentary' | 'moderate' | 'active' | 'athletic';
}
```

#### 3. Personality Description
```typescript
interface PersonalityInput {
  style: string;  // Natural language: "creative artist", "analytical scientist", "social butterfly"
  traits?: string[]; // Optional specific traits to emphasize
}
```

#### 4. Background & Medical History
```typescript
interface BackgroundInfo {
  occupation: string;        // "software engineer", "professional athlete"
  lifestyle: string;         // "urban professional", "rural artist"
  medicalHistory?: {
    injuries: string[];      // "lost right arm in accident", "knee surgery"
    conditions: string[];    // "asthma", "diabetes"
    adaptations: string[];   // "wheelchair user", "prosthetic limb"
  };
}
```

## 🤖 AI Generation Process

### Phase 1: Anthropometric Calculation

**Height-Based Proportions:**
```typescript
// Example: 170cm female, athletic build
const proportions = {
  armLength: 170 * 0.42,      // 71.4cm (42% of height)
  legLength: 170 * 0.48,      // 81.6cm (48% of height)
  headCircumference: 170 * 0.23, // 39.1cm (23% of height)
  handLength: 170 * 0.11      // 18.7cm (11% of height)
};
```

**BMI-Based Weight Calculation:**
```typescript
// Athletic build = BMI 20-23
const targetBMI = 21.5;
const heightM = 1.70;
const weightKg = targetBMI * (heightM * heightM); // 62.1kg
```

### Phase 2: Injury Integration

**Amputation Scenarios:**
```typescript
interface InjuryImpact {
  amputation: {
    location: 'upper_arm' | 'lower_arm' | 'upper_leg' | 'lower_leg';
    level: 'partial' | 'complete';
    side: 'left' | 'right' | 'both';
  };
  functional: {
    mobility: number;        // 0-100% of normal movement
    strength: number;        // 0-100% of normal strength
    endurance: number;       // 0-100% of normal stamina
  };
  adaptations: string[];     // Required adaptive strategies
}
```

**Chronic Condition Effects:**
```typescript
interface ChronicCondition {
  type: 'arthritis' | 'spinal_injury' | 'neurological';
  severity: 1-10;
  affectedAreas: string[];
  functionalLimitations: string[];
  requiredAdaptations: string[];
}
```

### Phase 3: Personality Synthesis

**Big Five Trait Generation:**
```typescript
interface PersonalityTraits {
  openness: number;         // 0-1 (curious vs. consistent)
  extraversion: number;     // 0-1 (outgoing vs. reserved)
  agreeableness: number;    // 0-1 (compassionate vs. challenging)
  conscientiousness: number; // 0-1 (organized vs. flexible)
  neuroticism: number;      // 0-1 (sensitive vs. resilient)
}
```

**Trait-Behavior Correlations:**
- High openness → Creative problem-solving, intellectual curiosity
- High extraversion → Social engagement, leadership tendencies
- High agreeableness → Empathetic responses, cooperative behavior
- High conscientiousness → Reliable follow-through, organizational skills
- High neuroticism → Emotional sensitivity, stress responses

### Phase 4: Memory Seeding

**Backstory-Appropriate Memories:**
```typescript
interface InitialMemory {
  type: 'experience' | 'relationship' | 'achievement' | 'trauma';
  content: string;
  emotionalImpact: number;  // -1 to 1
  importance: number;       // 0-1 for retrieval priority
  tags: string[];          // For fuzzy matching
}
```

## 🎨 Visual & Descriptive Generation

### Appearance Consistency
- **Hair**: Color, style, length with realistic combinations
- **Eyes**: Color, shape with ethnic correlations
- **Skin**: Tone, type with environmental factors
- **Build**: Muscle distribution, body fat percentage

### Functional Descriptions
- **Mobility**: Walking aids, prosthetic descriptions
- **Dexterity**: One-handed adaptations, tool modifications
- **Endurance**: Fatigue patterns, recovery requirements

## 🔧 API Implementation

### Character Creation Endpoint

```typescript
POST /api/characters/create
Content-Type: application/json

{
  "basicInfo": {
    "name": "Alex Chen",
    "age": 28,
    "gender": "non-binary"
  },
  "physicalProfile": {
    "build": "athletic",
    "heightRange": { "min": 165, "max": 175 },
    "fitness": "active"
  },
  "personality": {
    "style": "creative artist with social anxiety"
  },
  "background": {
    "occupation": "graphic designer",
    "lifestyle": "urban creative",
    "medicalHistory": {
      "injuries": ["lost right arm in car accident"],
      "conditions": [],
      "adaptations": ["prosthetic arm user"]
    }
  }
}
```

### Response Structure

```typescript
interface CharacterCreationResponse {
  success: boolean;
  character: {
    id: string;
    name: string;
    age: number;
    gender: string;
    personality: PersonalityTraits;
    physical: PhysicalAttributes;
    health: HealthProfile;
    memories: InitialMemory[];
    adaptations: string[];
  };
  generation: {
    processingTime: number;
    confidence: number;
    warnings: string[];
  };
}
```

## ✅ Validation & Quality Assurance

### Anatomical Validation
- **Proportional Checks**: Ensure measurements fall within realistic ranges
- **BMI Validation**: Weight appropriate for height and build type
- **Functional Consistency**: Injury effects match physical capabilities

### Medical Plausibility
- **Recovery Timelines**: Realistic healing progress for injuries
- **Functional Impacts**: Appropriate limitations for conditions
- **Adaptive Strategies**: Logical accommodations for disabilities

### Personality Consistency
- **Trait Correlations**: Behaviors align with Big Five dimensions
- **Age Appropriateness**: Maturity level matches chronological age
- **Cultural Fit**: Values and behaviors consistent with background

## 🔄 Iterative Refinement

### User Feedback Integration
- **Adjustment Requests**: "Make them more outgoing" or "add artistic talent"
- **Physical Modifications**: "They're shorter than expected" or "different build type"
- **Medical Updates**: "They use a wheelchair" or "have chronic pain"

### AI Learning Loop
- **Success Metrics**: User satisfaction, conversation quality, character consistency
- **Pattern Recognition**: Common adjustment requests inform future generation
- **Quality Improvements**: Iterative refinement of generation algorithms

This AI-assisted approach creates rich, realistic characters while maintaining user control and ensuring medical and anatomical accuracy.