import {
  Character,
  CharacterCreationRequest,
  CharacterCreationResponse,
  PhysicalAttributes,
  Personality,
  Memory,
  BuildType,
  AnthropometricValidation,
  ValidationResult,
  BodyMeasurements,
  FunctionalCapabilities,
  Injury,
  AmputationDetails,
  FunctionalImpact,
  HairDescription,
  EyeDescription,
  SkinDescription,
  HealthStatus
} from '../types';

/**
 * Service for AI-assisted character creation with realistic physical characteristics
 */
export class CharacterCreationService {
  private static readonly ANTHROPOMETRIC_CONSTANTS = {
    heightPercentiles: {
      male: { '5th': 163, '25th': 170, '50th': 175, '75th': 180, '95th': 188 },
      female: { '5th': 150, '25th': 157, '50th': 162, '75th': 168, '95th': 175 }
    },
    proportionalRatios: {
      forearmToHeight: [0.15, 0.17] as [number, number],
      upperArmToHeight: [0.18, 0.20] as [number, number],
      thighToHeight: [0.23, 0.25] as [number, number],
      lowerLegToHeight: [0.22, 0.24] as [number, number],
      headToHeight: [0.22, 0.23] as [number, number],
      handToHeight: [0.11, 0.12] as [number, number]
    },
    buildModifiers: {
      ectomorph: { bmiModifier: -2.0, muscleDistribution: 'lean, stringy muscles', fatDistribution: 'minimal body fat' },
      mesomorph: { bmiModifier: 0, muscleDistribution: 'well-defined muscles', fatDistribution: 'moderate body fat' },
      endomorph: { bmiModifier: +2.0, muscleDistribution: 'muscles less visible', fatDistribution: 'higher body fat' },
      custom: { bmiModifier: 0, muscleDistribution: 'custom distribution', fatDistribution: 'custom distribution' }
    }
  };

  /**
   * Create a character using AI-assisted generation
   */
  static async createCharacter(request: CharacterCreationRequest): Promise<CharacterCreationResponse> {
    const startTime = Date.now();

    try {
      // Generate personality from natural language description
      const personality = await this.generatePersonality(request);

      // Generate physical attributes with realistic correlations
      const physical = await this.generatePhysicalAttributes(request);

      // Generate initial memories based on background
      const memories = await this.generateInitialMemories(request, personality, physical);

      // Create character object
      const character: Character = {
        id: this.generateId(),
        userId: 'system', // Will be set by calling service
        name: request.basicInfo.name,
        age: request.basicInfo.age,
        gender: request.basicInfo.gender,
        personality,
        physical,
        memories,
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Validate anthropometric proportions
      const validation = this.validateAnthropometric(character.physical);

      const processingTime = Date.now() - startTime;

      return {
        success: true,
        character,
        generation: {
          processingTime,
          confidence: this.calculateConfidence(validation),
          warnings: this.generateWarnings(validation),
          anthropometricValidation: validation
        }
      };

    } catch (error) {
      return {
        success: false,
        character: {} as Character,
        generation: {
          processingTime: Date.now() - startTime,
          confidence: 0,
          warnings: [error instanceof Error ? error.message : 'Unknown error occurred'],
          anthropometricValidation: this.createEmptyValidation()
        }
      };
    }
  }

  /**
   * Generate personality from natural language description
   */
  private static async generatePersonality(request: CharacterCreationRequest): Promise<Personality> {
    // In a real implementation, this would call an AI service
    // For now, we'll use rule-based generation
    const style = request.personality.style.toLowerCase();

    // Extract personality traits from description
    const traits: Record<string, number> = {
      openness: this.extractTraitScore(style, ['creative', 'open', 'curious', 'imaginative'], ['conventional', 'traditional', 'practical']),
      extraversion: this.extractTraitScore(style, ['outgoing', 'social', 'extroverted', 'talkative'], ['introverted', 'shy', 'quiet', 'reserved']),
      agreeableness: this.extractTraitScore(style, ['kind', 'compassionate', 'helpful', 'cooperative'], ['competitive', 'critical', 'blunt', 'selfish']),
      conscientiousness: this.extractTraitScore(style, ['organized', 'responsible', 'reliable', 'disciplined'], ['careless', 'disorganized', 'impulsive', 'lazy']),
      neuroticism: this.extractTraitScore(style, ['anxious', 'sensitive', 'emotional', 'worried'], ['calm', 'stable', 'confident', 'relaxed'])
    };

    // Generate values, motivations, fears, and goals based on traits
    const values = this.generateValuesFromTraits(traits);
    const motivations = this.generateMotivationsFromTraits(traits);
    const fears = this.generateFearsFromTraits(traits);
    const goals = this.generateGoalsFromTraits(traits);

    return {
      traits,
      values,
      motivations,
      fears,
      goals
    };
  }

  /**
   * Generate realistic physical attributes with anthropometric correlations
   */
  private static async generatePhysicalAttributes(request: CharacterCreationRequest): Promise<PhysicalAttributes> {
    const { basicInfo, physicalProfile, background } = request;

    // Determine height based on demographics and preferences
    const height = this.calculateHeight(basicInfo, physicalProfile);

    // Calculate weight based on height, build type, and BMI
    const weight = this.calculateWeight(height, physicalProfile.build, physicalProfile.fitness);

    // Generate proportional measurements
    const measurements = this.generateMeasurements(height);

    // Generate appearance features
    const hair = this.generateHairDescription();
    const eyes = this.generateEyeDescription();
    const skin = this.generateSkinDescription();

    // Generate health status
    const health = this.generateHealthStatus(physicalProfile.fitness, background.medicalHistory);

    // Handle injuries and adaptations
    const injuries = this.processMedicalHistory(background.medicalHistory);
    const adaptations = this.generateAdaptations(injuries);

    // Calculate functional capabilities
    const functionalCapabilities = this.calculateFunctionalCapabilities(health, injuries);

    return {
      height,
      weight,
      build: physicalProfile.build,
      hair,
      eyes,
      skin,
      measurements,
      health,
      injuries,
      adaptations,
      functionalCapabilities
    };
  }

  /**
   * Calculate realistic height based on demographics
   */
  private static calculateHeight(basicInfo: CharacterCreationRequest['basicInfo'], physicalProfile: CharacterCreationRequest['physicalProfile']): number {
    const { gender, age } = basicInfo;
    const { heightRange } = physicalProfile;

    // Get base height from percentiles
    const percentiles = this.ANTHROPOMETRIC_CONSTANTS.heightPercentiles[gender as 'male' | 'female'] || this.ANTHROPOMETRIC_CONSTANTS.heightPercentiles.female;
    let baseHeight = percentiles['50th']; // median height

    // Apply age adjustments (height peaks at 20-25, slight loss after 30)
    if (age < 20) {
      baseHeight -= (20 - age) * 0.5; // Growing period
    } else if (age > 30) {
      baseHeight -= (age - 30) * 0.1; // Age-related loss
    }

    // Apply user preferences if specified
    if (heightRange) {
      const range = heightRange.max - heightRange.min;
      const midPoint = (heightRange.max + heightRange.min) / 2;
      baseHeight = midPoint + (Math.random() - 0.5) * (range * 0.3); // Add some variation
    }

    return Math.round(baseHeight);
  }

  /**
   * Calculate weight based on height, build type, and fitness level
   */
  private static calculateWeight(height: number, build: BuildType, fitness: string): number {
    const heightM = height / 100;

    // Base BMI calculation
    let targetBMI = 22; // Healthy average

    // Adjust BMI based on build type
    const buildModifier = this.ANTHROPOMETRIC_CONSTANTS.buildModifiers[build].bmiModifier;
    targetBMI += buildModifier;

    // Adjust based on fitness level
    switch (fitness) {
      case 'sedentary': targetBMI += 2; break;
      case 'moderate': targetBMI += 0; break;
      case 'active': targetBMI -= 1; break;
      case 'athletic': targetBMI -= 2; break;
    }

    // Ensure BMI is within reasonable bounds
    targetBMI = Math.max(18, Math.min(35, targetBMI));

    const weight = targetBMI * (heightM * heightM);
    return Math.round(weight * 10) / 10; // Round to 1 decimal place
  }

  /**
   * Generate proportional body measurements
   */
  private static generateMeasurements(height: number): BodyMeasurements {
    const ratios = this.ANTHROPOMETRIC_CONSTANTS.proportionalRatios;

    return {
      forearm: Math.round(height * this.randomInRange(ratios.forearmToHeight)),
      upperArm: Math.round(height * this.randomInRange(ratios.upperArmToHeight)),
      arm: Math.round(height * (ratios.forearmToHeight[1] + ratios.upperArmToHeight[1])), // Total arm
      thigh: Math.round(height * this.randomInRange(ratios.thighToHeight)),
      calf: Math.round(height * this.randomInRange(ratios.lowerLegToHeight)),
      chest: Math.round(height * 0.25 + Math.random() * 10), // Chest circumference
      waist: Math.round(height * 0.22 + Math.random() * 8),  // Waist circumference
      hips: Math.round(height * 0.24 + Math.random() * 10),  // Hip circumference
      neck: Math.round(height * 0.12 + Math.random() * 3),   // Neck circumference
      wrist: Math.round(height * 0.04 + Math.random() * 2),  // Wrist circumference
      ankle: Math.round(height * 0.06 + Math.random() * 2)   // Ankle circumference
    };
  }

  /**
   * Generate initial memories based on character background
   */
  private static async generateInitialMemories(
    request: CharacterCreationRequest,
    personality: Personality,
    physical: PhysicalAttributes
  ): Promise<Memory[]> {
    const memories: Memory[] = [];

    // Generate core memories based on background
    if (request.background.occupation) {
      memories.push({
        id: this.generateId(),
        type: 'experience',
        content: `Started working as a ${request.background.occupation}, finding ${personality.traits.openness > 0.6 ? 'great satisfaction' : 'steady employment'} in the role.`,
        emotionalImpact: personality.traits.openness > 0.6 ? 0.7 : 0.4,
        importance: 0.6,
        timestamp: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000), // Random within last year
        tags: ['career', 'work', request.background.occupation],
        relatedMemories: []
      });
    }

    // Generate memories related to physical condition/injuries
    if (physical.injuries.length > 0) {
      const injury = physical.injuries[0];
      memories.push({
        id: this.generateId(),
        type: 'experience',
        content: `Experienced a significant ${injury.type} injury that has shaped ${injury.amputation ? 'their adaptation to life with a prosthetic' : 'their approach to physical activities'}.`,
        emotionalImpact: -0.6,
        importance: 0.8,
        timestamp: new Date(Date.now() - Math.random() * 730 * 24 * 60 * 60 * 1000), // Random within last 2 years
        tags: ['injury', 'recovery', 'adaptation'],
        relatedMemories: []
      });
    }

    // Generate personality-related memories
    const dominantTrait = Object.entries(personality.traits).reduce((a, b) => personality.traits[a[0]] > personality.traits[b[0]] ? a : b);
    memories.push({
      id: this.generateId(),
      type: 'experience',
      content: `Discovered their ${dominantTrait[0]} nature through a meaningful experience that reinforced their core personality traits.`,
      emotionalImpact: 0.5,
      importance: 0.5,
      timestamp: new Date(Date.now() - Math.random() * 1095 * 24 * 60 * 60 * 1000), // Random within last 3 years
      tags: ['personality', 'growth', dominantTrait[0]],
      relatedMemories: []
    });

    return memories;
  }

  /**
   * Validate anthropometric proportions
   */
  private static validateAnthropometric(physical: PhysicalAttributes): AnthropometricValidation {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // Check BMI validity
    const heightM = physical.height / 100;
    const bmi = physical.weight / (heightM * heightM);

    if (bmi < 16 || bmi > 40) {
      issues.push(`BMI of ${bmi.toFixed(1)} is outside realistic range (16-40)`);
      suggestions.push('Consider adjusting height, weight, or build type for more realistic proportions');
    }

    // Check proportional measurements
    const measurements = physical.measurements;
    if (measurements.arm && measurements.forearm && measurements.upperArm) {
      const totalArm = measurements.forearm + measurements.upperArm;
      const ratio = Math.abs(measurements.arm - totalArm) / measurements.arm;
      if (ratio > 0.1) {
        issues.push('Arm measurements are inconsistent with total arm length');
        suggestions.push('Arm components should roughly equal total arm measurement');
      }
    }

    // Check waist-to-hip ratio
    if (measurements.waist && measurements.hips) {
      const whr = measurements.waist / measurements.hips;
      if (whr > 1.0) {
        issues.push('Waist-to-hip ratio suggests unrealistic body proportions');
        suggestions.push('Typical waist-to-hip ratios range from 0.7-0.9 for healthy adults');
      }
    }

    const proportionsValid = issues.length === 0;
    const bmiValid = bmi >= 16 && bmi <= 40;
    const functionalValid = physical.functionalCapabilities.mobility > 20; // Basic mobility check

    return {
      proportions: {
        valid: proportionsValid,
        score: proportionsValid ? 95 : 60,
        issues: proportionsValid ? [] : issues,
        suggestions: proportionsValid ? [] : suggestions
      },
      bmi: {
        valid: bmiValid,
        score: bmiValid ? 90 : 50,
        issues: bmiValid ? [] : [`BMI ${bmi.toFixed(1)} is outside healthy range`],
        suggestions: bmiValid ? [] : ['Consider adjusting build type or fitness level']
      },
      functional: {
        valid: functionalValid,
        score: physical.functionalCapabilities.mobility,
        issues: functionalValid ? [] : ['Functional capabilities may be too limited'],
        suggestions: functionalValid ? [] : ['Review injury impacts on mobility']
      },
      overall: {
        valid: proportionsValid && bmiValid && functionalValid,
        score: (proportionsValid ? 95 : 60) * 0.4 + (bmiValid ? 90 : 50) * 0.4 + physical.functionalCapabilities.mobility * 0.2,
        issues: [...issues],
        suggestions: [...suggestions]
      }
    };
  }

  // Helper methods
  private static extractTraitScore(text: string, positiveWords: string[], negativeWords: string[]): number {
    let score = 0.5; // Base neutral score

    positiveWords.forEach(word => {
      if (text.includes(word)) score += 0.1;
    });

    negativeWords.forEach(word => {
      if (text.includes(word)) score -= 0.1;
    });

    return Math.max(0, Math.min(1, score));
  }

  private static generateValuesFromTraits(traits: Record<string, number>): string[] {
    const values: string[] = [];

    if (traits.openness > 0.7) values.push('creativity', 'innovation');
    if (traits.agreeableness > 0.7) values.push('compassion', 'harmony');
    if (traits.conscientiousness > 0.7) values.push('responsibility', 'excellence');
    if (traits.extraversion > 0.7) values.push('connection', 'community');

    return values.length > 0 ? values : ['personal growth', 'authenticity'];
  }

  private static generateMotivationsFromTraits(traits: Record<string, number>): string[] {
    const motivations: string[] = [];

    if (traits.openness > 0.6) motivations.push('exploring new ideas');
    if (traits.extraversion > 0.6) motivations.push('building relationships');
    if (traits.agreeableness > 0.6) motivations.push('helping others');
    if (traits.conscientiousness > 0.6) motivations.push('achieving goals');

    return motivations.length > 0 ? motivations : ['personal fulfillment'];
  }

  private static generateFearsFromTraits(traits: Record<string, number>): string[] {
    const fears: string[] = [];

    if (traits.neuroticism > 0.6) fears.push('uncertainty', 'failure');
    if (traits.extraversion < 0.4) fears.push('social rejection');
    if (traits.openness < 0.4) fears.push('change');

    return fears.length > 0 ? fears : ['missing opportunities'];
  }

  private static generateGoalsFromTraits(traits: Record<string, number>): string[] {
    const goals: string[] = [];

    if (traits.conscientiousness > 0.6) goals.push('career advancement');
    if (traits.openness > 0.6) goals.push('creative expression');
    if (traits.agreeableness > 0.6) goals.push('helping others');
    if (traits.extraversion > 0.6) goals.push('building community');

    return goals.length > 0 ? goals : ['personal development'];
  }

  private static generateHairDescription(): HairDescription {
    const colors = ['black', 'brown', 'blonde', 'red', 'gray'];
    const styles = ['straight', 'wavy', 'curly', 'coiled'];
    const lengths = ['short', 'medium', 'long', 'shoulder-length'];

    return {
      color: colors[Math.floor(Math.random() * colors.length)],
      style: styles[Math.floor(Math.random() * styles.length)],
      length: lengths[Math.floor(Math.random() * lengths.length)]
    };
  }

  private static generateEyeDescription(): EyeDescription {
    const colors = ['brown', 'blue', 'green', 'hazel', 'gray'];
    const shapes = ['almond', 'round', 'hooded', 'deep-set'];

    return {
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)]
    };
  }

  private static generateSkinDescription(): SkinDescription {
    const tones = ['fair', 'light', 'medium', 'olive', 'tan', 'dark'];
    const types = ['normal', 'dry', 'oily', 'combination', 'sensitive'];

    return {
      tone: tones[Math.floor(Math.random() * tones.length)],
      type: types[Math.floor(Math.random() * types.length)]
    };
  }

  private static generateHealthStatus(fitness: string, medicalHistory?: { injuries: string[]; conditions: string[]; adaptations: string[] }): HealthStatus {
    let baseFitness = 50;

    switch (fitness) {
      case 'sedentary': baseFitness = 40; break;
      case 'moderate': baseFitness = 60; break;
      case 'active': baseFitness = 75; break;
      case 'athletic': baseFitness = 85; break;
    }

    // Adjust for medical history
    const conditions: string[] = [];
    if (medicalHistory?.conditions) {
      conditions.push(...medicalHistory.conditions);
      baseFitness -= medicalHistory.conditions.length * 10;
    }

    return {
      overall: Math.max(20, Math.min(100, baseFitness)),
      conditions,
      fitness: Math.max(20, Math.min(100, baseFitness)),
      energy: Math.max(20, Math.min(100, baseFitness - 10))
    };
  }

  private static processMedicalHistory(medicalHistory?: { injuries: string[]; conditions: string[]; adaptations: string[] }): Injury[] {
    if (!medicalHistory?.injuries) return [];

    return medicalHistory.injuries.map((injuryDesc: string) => {
      const injury: Injury = {
        id: this.generateId(),
        type: this.parseInjuryType(injuryDesc),
        severity: this.parseInjurySeverity(injuryDesc),
        location: this.parseInjuryLocation(injuryDesc),
        description: injuryDesc,
        healed: false,
        createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000)
      };

      // Add amputation details if applicable
      if (injuryDesc.toLowerCase().includes('amputat') || injuryDesc.toLowerCase().includes('lost')) {
        injury.amputation = {
          level: this.parseAmputationLevel(injuryDesc),
          side: this.parseAmputationSide(injuryDesc),
          adaptations: this.generateAmputationAdaptations(injury.location)
        };
      }

      return injury;
    });
  }

  private static generateAdaptations(injuries: Injury[]): string[] {
    const adaptations: string[] = [];

    injuries.forEach(injury => {
      if (injury.amputation) {
        adaptations.push(`Adapted to life with ${injury.amputation.level} amputation`);
        adaptations.push('Uses prosthetic device for daily activities');
      } else {
        adaptations.push(`Manages ${injury.type} with physical therapy`);
      }
    });

    return adaptations;
  }

  private static calculateFunctionalCapabilities(health: HealthStatus, injuries: Injury[]): FunctionalCapabilities {
    let mobility = health.fitness;
    let strength = health.fitness;
    let dexterity = health.fitness;
    let endurance = health.energy;
    let sensory = 100;

    const limitations: string[] = [];
    const adaptations: string[] = [];

    injuries.forEach(injury => {
      if (injury.amputation) {
        const impact = this.calculateAmputationImpact(injury.amputation);
        mobility = Math.max(20, mobility - impact.mobility);
        strength = Math.max(20, strength - impact.strength);
        dexterity = Math.max(20, dexterity - impact.dexterity);

        limitations.push(`Limited ${injury.location} function due to amputation`);
        adaptations.push(`Uses prosthetic for ${injury.location} activities`);
      } else {
        // General injury impact
        const severityImpact = injury.severity * 5;
        mobility = Math.max(20, mobility - severityImpact);
        strength = Math.max(20, strength - severityImpact);
        endurance = Math.max(20, endurance - severityImpact);

        limitations.push(`Chronic ${injury.type} affects ${injury.location}`);
      }
    });

    return {
      mobility,
      strength,
      dexterity,
      endurance,
      sensory,
      limitations,
      adaptations
    };
  }

  private static calculateAmputationImpact(amputation: AmputationDetails): FunctionalImpact {
    const baseImpact = {
      mobility: 30,
      strength: 40,
      dexterity: 50,
      endurance: 20,
      pain: 2
    };

    // Adjust based on level and location
    if (amputation.level === 'complete') {
      baseImpact.mobility += 20;
      baseImpact.dexterity += 30;
    }

    return baseImpact as FunctionalImpact;
  }

  // Utility methods
  private static parseInjuryType(description: string): string {
    if (description.toLowerCase().includes('amputat')) return 'amputation';
    if (description.toLowerCase().includes('fracture')) return 'fracture';
    if (description.toLowerCase().includes('sprain')) return 'sprain';
    if (description.toLowerCase().includes('burn')) return 'burn';
    return 'injury';
  }

  private static parseInjurySeverity(description: string): number {
    if (description.toLowerCase().includes('severe') || description.toLowerCase().includes('major')) return 8;
    if (description.toLowerCase().includes('moderate')) return 6;
    if (description.toLowerCase().includes('minor') || description.toLowerCase().includes('mild')) return 4;
    return 5; // Default moderate
  }

  private static parseInjuryLocation(description: string): string {
    const locations = ['arm', 'leg', 'hand', 'foot', 'finger', 'toe'];
    for (const location of locations) {
      if (description.toLowerCase().includes(location)) return location;
    }
    return 'body';
  }

  private static parseAmputationLevel(description: string): 'partial' | 'complete' {
    return description.toLowerCase().includes('partial') ? 'partial' : 'complete';
  }

  private static parseAmputationSide(description: string): 'left' | 'right' | 'both' {
    if (description.toLowerCase().includes('both')) return 'both';
    if (description.toLowerCase().includes('left')) return 'left';
    if (description.toLowerCase().includes('right')) return 'right';
    return 'right'; // Default
  }

  private static generateAmputationAdaptations(location: string): string[] {
    const adaptations: Record<string, string[]> = {
      arm: ['one-handed techniques', 'adaptive tools', 'prosthetic training'],
      leg: ['wheelchair mobility', 'prosthetic walking', 'adaptive driving'],
      hand: ['hook prosthesis', 'adaptive grips', 'voice-activated controls'],
      foot: ['prosthetic foot', 'adaptive footwear', 'gait training']
    };

    return adaptations[location] || ['general adaptive strategies'];
  }

  private static randomInRange([min, max]: [number, number]): number {
    return min + Math.random() * (max - min);
  }

  private static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private static calculateConfidence(validation: AnthropometricValidation): number {
    return validation.overall.score;
  }

  private static generateWarnings(validation: AnthropometricValidation): string[] {
    const warnings: string[] = [];

    if (!validation.proportions.valid) {
      warnings.push('Some body proportions may be unrealistic');
    }

    if (!validation.bmi.valid) {
      warnings.push('BMI is outside typical healthy range');
    }

    if (!validation.functional.valid) {
      warnings.push('Functional capabilities may be significantly limited');
    }

    return warnings;
  }

  private static createEmptyValidation(): AnthropometricValidation {
    const emptyResult: ValidationResult = {
      valid: false,
      score: 0,
      issues: [],
      suggestions: []
    };

    return {
      proportions: emptyResult,
      bmi: emptyResult,
      functional: emptyResult,
      overall: emptyResult
    };
  }
}