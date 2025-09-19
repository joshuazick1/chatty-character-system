# Physical Characteristics System

## 🔬 Anthropometric Correlations

The Chatty Character System implements realistic human body proportions and measurements based on established anthropometric data. This ensures characters have anatomically plausible physical characteristics that correlate properly.

## 📏 Height-Based Proportional Relationships

### Primary Body Segments
```typescript
interface AnthropometricRatios {
  // Arm proportions (as percentage of height)
  forearmToHeight: 0.15-0.17;      // 15-17% of height
  upperArmToHeight: 0.18-0.20;     // 18-20% of height
  totalArmToHeight: 0.40-0.45;     // 40-45% of height

  // Leg proportions (as percentage of height)
  thighToHeight: 0.23-0.25;        // 23-25% of height
  lowerLegToHeight: 0.22-0.24;     // 22-24% of height
  totalLegToHeight: 0.45-0.50;     // 45-50% of height

  // Other proportions
  headToHeight: 0.22-0.23;         // 22-23% of height
  handToHeight: 0.11-0.12;         // 11-12% of height
  footToHeight: 0.15-0.16;         // 15-16% of height
}
```

### Example Calculations
```typescript
// For a 175cm (5'9") person
const height = 175;
const measurements = {
  forearm: height * 0.16,     // 28cm
  upperArm: height * 0.19,    // 33.25cm
  totalArm: height * 0.42,    // 73.5cm
  thigh: height * 0.24,       // 42cm
  lowerLeg: height * 0.23,    // 40.25cm
  totalLeg: height * 0.47,    // 82.25cm
  head: height * 0.225,       // 39.375cm
  hand: height * 0.115,       // 20.125cm
  foot: height * 0.155        // 27.125cm
};
```

## ⚖️ BMI-Based Weight Calculations

### BMI Categories & Characteristics
```typescript
interface BMICategory {
  range: [number, number];
  name: string;
  characteristics: string[];
  typicalBuild: string;
}

const bmiCategories: BMICategory[] = [
  {
    range: [0, 18.5],
    name: 'Underweight',
    characteristics: ['Low body fat', 'Visible muscle definition', 'Potential health concerns'],
    typicalBuild: 'ectomorph'
  },
  {
    range: [18.5, 24.9],
    name: 'Normal',
    characteristics: ['Balanced muscle/fat ratio', 'Good energy levels', 'Healthy appearance'],
    typicalBuild: 'mesomorph'
  },
  {
    range: [25, 29.9],
    name: 'Overweight',
    characteristics: ['Higher body fat', 'Reduced definition', 'May affect mobility'],
    typicalBuild: 'endomorph'
  },
  {
    range: [30, Infinity],
    name: 'Obese',
    characteristics: ['High body fat', 'Mobility limitations', 'Health considerations'],
    typicalBuild: 'endomorph'
  }
];
```

### Build Type Modifications
```typescript
interface BuildType {
  name: string;
  bmiModifier: number;        // BMI adjustment factor
  muscleDistribution: string;
  fatDistribution: string;
  strengthProfile: string;
}

const buildTypes: BuildType[] = [
  {
    name: 'ectomorph',
    bmiModifier: -2.0,        // BMI 16-20
    muscleDistribution: 'lean, stringy muscles',
    fatDistribution: 'minimal body fat',
    strengthProfile: 'lower strength, higher endurance'
  },
  {
    name: 'mesomorph',
    bmiModifier: 0,           // BMI 20-25
    muscleDistribution: 'well-defined muscles',
    fatDistribution: 'moderate body fat',
    strengthProfile: 'balanced strength and endurance'
  },
  {
    name: 'endomorph',
    bmiModifier: +2.0,        // BMI 25-30
    muscleDistribution: 'muscles less visible',
    fatDistribution: 'higher body fat',
    strengthProfile: 'higher strength, lower endurance'
  }
];
```

## 🎯 Gender & Age Adjustments

### Gender-Based Modifications
```typescript
interface GenderAdjustments {
  heightModifier: number;     // Percentage adjustment
  weightModifier: number;     // Percentage adjustment
  muscleMassModifier: number; // Percentage adjustment
  fatDistribution: string;
  skeletalStructure: string;
}

const genderAdjustments = {
  male: {
    heightModifier: +7,       // 7% taller on average
    weightModifier: +15,      // 15% heavier on average
    muscleMassModifier: +10,  // 10% more muscle mass
    fatDistribution: 'android pattern (abdominal fat)',
    skeletalStructure: 'broader shoulders, narrower hips'
  },
  female: {
    heightModifier: -7,       // 7% shorter on average
    weightModifier: -15,      // 15% lighter on average
    muscleMassModifier: -10,  // 10% less muscle mass
    fatDistribution: 'gynoid pattern (hip/thigh fat)',
    skeletalStructure: 'narrower shoulders, wider hips'
  }
};
```

### Age-Based Changes
```typescript
interface AgeEffects {
  heightChange: number;       // cm per decade after 30
  muscleLoss: number;         // percentage per decade
  metabolismChange: number;   // percentage change
  recoveryTime: number;       // multiplier for recovery
  flexibility: number;        // percentage decrease
}

const ageEffects = {
  '20-30': { heightChange: 0, muscleLoss: 0, metabolismChange: 0 },
  '30-40': { heightChange: -0.5, muscleLoss: -2, metabolismChange: -5 },
  '40-50': { heightChange: -1.0, muscleLoss: -5, metabolismChange: -10 },
  '50-60': { heightChange: -1.5, muscleLoss: -8, metabolismChange: -15 },
  '60+': { heightChange: -2.0, muscleLoss: -12, metabolismChange: -20 }
};
```

## 🏥 Injury & Disability Integration

### Amputation Impact Modeling
```typescript
interface AmputationProfile {
  location: string;
  level: 'partial' | 'complete';
  side: 'left' | 'right' | 'both';
  functional: {
    mobility: number;          // 0-100% of normal
    strength: number;          // 0-100% of normal
    dexterity: number;         // 0-100% of normal
    endurance: number;         // 0-100% of normal
  };
  compensatory: {
    muscleGain: number;        // Percentage increase in remaining limbs
    postureChanges: string[];
    movementPatterns: string[];
  };
  adaptations: {
    prosthetic: boolean;
    assistiveDevices: string[];
    environmentalMods: string[];
  };
}
```

### Chronic Condition Effects
```typescript
interface ChronicCondition {
  type: string;
  severity: 1-10;
  affectedSystems: string[];
  functional: {
    mobility: number;
    strength: number;
    endurance: number;
    pain: number;              // Baseline pain level 0-10
  };
  progression: {
    rate: 'stable' | 'slow' | 'moderate' | 'rapid';
    triggers: string[];
    management: string[];
  };
  adaptations: string[];
}
```

### Recovery & Rehabilitation
```typescript
interface RecoveryProfile {
  injury: string;
  severity: 1-10;
  timeline: {
    acute: number;             // Days for initial healing
    subacute: number;          // Weeks for recovery
    chronic: number;           // Months for full adaptation
  };
  milestones: {
    mobility: string[];
    strength: string[];
    function: string[];
  };
  complications: string[];
  successFactors: string[];
}
```

## 🔧 Implementation Details

### Measurement Validation
```typescript
interface MeasurementValidation {
  checkProportions: (measurements: BodyMeasurements) => ValidationResult;
  validateBMI: (height: number, weight: number, build: string) => ValidationResult;
  assessFunctional: (measurements: BodyMeasurements, injuries: Injury[]) => FunctionalAssessment;
}

interface ValidationResult {
  valid: boolean;
  score: number;              // 0-100 confidence score
  issues: string[];
  suggestions: string[];
}
```

### Dynamic Updates
```typescript
interface PhysicalUpdate {
  trigger: 'age' | 'injury' | 'lifestyle' | 'medical';
  changes: {
    measurements: Partial<BodyMeasurements>;
    health: Partial<HealthStatus>;
    capabilities: Partial<FunctionalCapabilities>;
  };
  timeline: {
    immediate: PhysicalChange[];
    gradual: PhysicalChange[];
    longTerm: PhysicalChange[];
  };
}
```

## 📊 Statistical Distributions

### Height Percentiles (Adult)
```typescript
const heightPercentiles = {
  male: {
    '5th': 163,    // cm
    '25th': 170,
    '50th': 175,   // median
    '75th': 180,
    '95th': 188
  },
  female: {
    '5th': 150,
    '25th': 157,
    '50th': 162,   // median
    '75th': 168,
    '95th': 175
  }
};
```

### Weight Ranges by BMI
```typescript
const weightRanges = {
  // For 170cm (5'7") person
  'underweight': { min: 49, max: 56 },    // BMI < 18.5
  'normal': { min: 56, max: 68 },         // BMI 18.5-24.9
  'overweight': { min: 68, max: 82 },     // BMI 25-29.9
  'obese': { min: 82, max: 100 }          // BMI 30+
};
```

This comprehensive system ensures characters have realistic, medically-plausible physical characteristics that evolve naturally over time and respond appropriately to injuries and lifestyle changes.