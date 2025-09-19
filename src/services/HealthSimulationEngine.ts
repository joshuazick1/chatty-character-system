import { Character, HealthStatus, HealthImpact, LifeEvent, Injury, EnhancedHealthStatus } from '../types';

/**
 * Health simulation engine for character aging and health changes
 * Handles realistic health progression, injury recovery, and chronic conditions
 */
export class HealthSimulationEngine {
  /**
   * Simulate daily health changes for a character
   */
  async simulateDailyHealth(character: Character, simulationAge: number): Promise<HealthImpact | null> {
    const currentHealth = character.physical.health;
    const age = character.age + Math.floor(simulationAge / 365); // Account for simulation age

    let overallChange = 0;
    const conditions: string[] = [...currentHealth.conditions];
    let fitnessChange = 0;
    let energyChange = 0;
    const changes: string[] = [];

    // Age-related health changes
    const ageImpact = this.calculateAgeHealthImpact(age, character.gender);
    overallChange += ageImpact.overall;
    fitnessChange += ageImpact.fitness;
    energyChange += ageImpact.energy;

    if (ageImpact.description) {
      changes.push(`Age-related: ${ageImpact.description}`);
    }
    if (ageImpact.conditions.length > 0) {
      conditions.push(...ageImpact.conditions);
    }

    // Injury recovery
    const injuryImpact = this.simulateInjuryRecovery(character.physical.injuries, simulationAge);
    if (injuryImpact) {
      overallChange += injuryImpact.overall;
      fitnessChange += injuryImpact.fitness;
      energyChange += injuryImpact.energy;
      changes.push(`Injury recovery: ${injuryImpact.description}`);
    }

    // Chronic condition progression
    const chronicImpact = this.simulateChronicConditions(currentHealth.conditions, age);
    if (chronicImpact) {
      overallChange += chronicImpact.overall;
      fitnessChange += chronicImpact.fitness;
      energyChange += chronicImpact.energy;
      changes.push(`Chronic conditions: ${chronicImpact.description}`);
    }

    // Lifestyle impact
    const lifestyleImpact = this.calculateLifestyleImpact(character, simulationAge);
    overallChange += lifestyleImpact.overall;
    fitnessChange += lifestyleImpact.fitness;
    energyChange += lifestyleImpact.energy;
    if (lifestyleImpact.description) {
      changes.push(`Lifestyle: ${lifestyleImpact.description}`);
    }

    // Only return impact if there are significant changes
    if (Math.abs(overallChange) > 0.01 || changes.length > 0) {
      return {
        overallChange,
        conditions: conditions.filter((c, i) => conditions.indexOf(c) === i), // Remove duplicates
        fitnessChange,
        energyChange,
        description: changes.join('; ')
      };
    }

    return null;
  }

  /**
   * Calculate age-related health impact
   */
  private calculateAgeHealthImpact(age: number, gender: string): {
    overall: number;
    fitness: number;
    energy: number;
    conditions: string[];
    description: string;
  } {
    let overall = 0;
    let fitness = 0;
    let energy = 0;
    const conditions: string[] = [];
    const changes: string[] = [];

    // Age ranges and their impacts
    if (age >= 65) {
      // Elderly
      overall -= 0.02;
      fitness -= 0.03;
      energy -= 0.04;
      changes.push('natural aging effects');

      // Increased risk of age-related conditions
      if (Math.random() < 0.001) { // 0.1% daily chance
        conditions.push('arthritis');
        changes.push('developed arthritis');
      }
    } else if (age >= 40) {
      // Middle age
      overall -= 0.01;
      fitness -= 0.02;
      energy -= 0.02;
      changes.push('middle-age slowdown');

      if (Math.random() < 0.0005) {
        conditions.push('high blood pressure');
        changes.push('developed high blood pressure');
      }
    } else if (age >= 25) {
      // Young adult - peak health
      overall += 0.005;
      fitness += 0.01;
      energy += 0.005;
      changes.push('peak physical condition');
    } else if (age >= 18) {
      // Late teens - still developing
      overall += 0.002;
      fitness += 0.005;
      energy += 0.01;
      changes.push('continued physical development');
    }

    return {
      overall,
      fitness,
      energy,
      conditions,
      description: changes.join(', ')
    };
  }

  /**
   * Simulate injury recovery
   */
  simulateInjuryRecovery(injuries: Injury[], daysPassed: number): {
    overall: number;
    fitness: number;
    energy: number;
    description: string;
  } | null {
    const activeInjuries = injuries.filter(injury => !injury.healed);
    if (activeInjuries.length === 0) return null;

    let overallImpact = 0;
    let fitnessImpact = 0;
    let energyImpact = 0;
    const changes: string[] = [];

    for (const injury of activeInjuries) {
      const recovery = this.calculateInjuryRecovery(injury, daysPassed);

      if (recovery.healed) {
        injury.healed = true;
        changes.push(`${injury.location} injury healed`);
        // Positive impact from recovery
        overallImpact += 0.05;
        fitnessImpact += 0.03;
        energyImpact += 0.02;
      } else if (recovery.progress > 0) {
        changes.push(`${injury.location} injury improving (${Math.round(recovery.progress * 100)}%)`);
        // Gradual improvement
        overallImpact += recovery.progress * 0.02;
        fitnessImpact += recovery.progress * 0.01;
        energyImpact += recovery.progress * 0.015;
      }
    }

    return {
      overall: overallImpact,
      fitness: fitnessImpact,
      energy: energyImpact,
      description: changes.join('; ')
    };
  }

  /**
   * Calculate injury recovery progress
   */
  private calculateInjuryRecovery(injury: Injury, daysPassed: number): {
    healed: boolean;
    progress: number;
  } {
    const severity = injury.severity;
    const baseRecoveryDays = severity * 30; // 30 days per severity level

    // Recovery progress (simplified model)
    const progress = Math.min(daysPassed / baseRecoveryDays, 1);
    const healed = progress >= 1;

    return { healed, progress };
  }

  /**
   * Simulate chronic condition progression
   */
  private simulateChronicConditions(conditions: string[], age: number): {
    overall: number;
    fitness: number;
    energy: number;
    description: string;
  } | null {
    if (conditions.length === 0) return null;

    let overall = 0;
    let fitness = 0;
    let energy = 0;
    const changes: string[] = [];

    for (const condition of conditions) {
      const impact = this.getConditionImpact(condition, age);
      overall += impact.overall;
      fitness += impact.fitness;
      energy += impact.energy;

      if (impact.worsening) {
        changes.push(`${condition} worsening`);
      } else {
        changes.push(`${condition} stable`);
      }
    }

    return {
      overall,
      fitness,
      energy,
      description: changes.join('; ')
    };
  }

  /**
   * Get impact of a specific health condition
   */
  private getConditionImpact(condition: string, age: number): {
    overall: number;
    fitness: number;
    energy: number;
    worsening: boolean;
  } {
    const baseImpacts: Record<string, { overall: number; fitness: number; energy: number }> = {
      'arthritis': { overall: -0.05, fitness: -0.08, energy: -0.03 },
      'high blood pressure': { overall: -0.03, fitness: -0.02, energy: -0.04 },
      'diabetes': { overall: -0.04, fitness: -0.03, energy: -0.05 },
      'asthma': { overall: -0.02, fitness: -0.06, energy: -0.03 },
      'depression': { overall: -0.06, fitness: -0.01, energy: -0.08 },
      'anxiety': { overall: -0.03, fitness: -0.01, energy: -0.05 }
    };

    const baseImpact = baseImpacts[condition] || { overall: -0.02, fitness: -0.02, energy: -0.02 };

    // Age worsens some conditions
    let ageMultiplier = 1;
    if (age > 60 && ['arthritis', 'high blood pressure', 'diabetes'].includes(condition)) {
      ageMultiplier = 1.5;
    }

    // Random worsening chance
    const worsening = Math.random() < 0.001; // 0.1% daily chance

    return {
      overall: baseImpact.overall * ageMultiplier,
      fitness: baseImpact.fitness * ageMultiplier,
      energy: baseImpact.energy * ageMultiplier,
      worsening
    };
  }

  /**
   * Calculate lifestyle impact on health
   */
  private calculateLifestyleImpact(character: Character, simulationAge: number): {
    overall: number;
    fitness: number;
    energy: number;
    description: string | null;
  } {
    // This would be based on character's occupation, activities, etc.
    // For now, return minimal impact
    return {
      overall: 0,
      fitness: 0,
      energy: 0,
      description: null
    };
  }

  /**
   * Create health-related life events
   */
  createHealthLifeEvent(characterId: string, impact: HealthImpact): LifeEvent {
    return {
      id: `health-event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      characterId,
      type: 'health_change',
      description: `Health changes: ${impact.description}`,
      impact: {
        healthChange: impact.overallChange,
        newConditions: impact.conditions,
        fitnessChange: impact.fitnessChange,
        energyChange: impact.energyChange
      },
      timestamp: new Date(),
      importance: Math.abs(impact.overallChange) > 0.1 ? 0.8 : 0.4
    };
  }

  /**
   * Get enhanced health status with BMI and other metrics
   */
  calculateEnhancedHealthStatus(character: Character): EnhancedHealthStatus {
    const basic = character.physical.health;
    const height = character.physical.height / 100; // Convert to meters
    const weight = character.physical.weight;
    const bmi = weight / (height * height);

    let bmiCategory = 'normal';
    if (bmi < 18.5) bmiCategory = 'underweight';
    else if (bmi < 25) bmiCategory = 'normal';
    else if (bmi < 30) bmiCategory = 'overweight';
    else bmiCategory = 'obese';

    return {
      ...basic,
      bmi,
      bmiCategory,
      bodyFat: this.estimateBodyFat(character),
      muscleMass: this.estimateMuscleMass(character),
      boneDensity: this.estimateBoneDensity(character),
      cardiovascular: this.calculateCardiovascularHealth(character),
      respiratory: this.calculateRespiratoryHealth(character),
      metabolic: this.calculateMetabolicHealth(character),
      immune: this.calculateImmuneHealth(character),
      mental: this.calculateMentalHealth(character)
    };
  }

  private estimateBodyFat(character: Character): number {
    // Simplified body fat estimation
    const baseFat = character.gender === 'male' ? 15 : 22;
    const ageAdjustment = (character.age - 25) * 0.1;
    return Math.max(5, Math.min(45, baseFat + ageAdjustment));
  }

  private estimateMuscleMass(character: Character): number {
    // Simplified muscle mass estimation
    const baseMuscle = character.gender === 'male' ? 42 : 36;
    const ageAdjustment = (character.age - 25) * -0.05;
    return Math.max(25, Math.min(50, baseMuscle + ageAdjustment));
  }

  private estimateBoneDensity(character: Character): number {
    // Simplified bone density estimation
    const baseDensity = 1.0;
    const ageAdjustment = (character.age - 30) * -0.005;
    return Math.max(0.7, Math.min(1.3, baseDensity + ageAdjustment));
  }

  private calculateCardiovascularHealth(character: Character): number {
    let health = 100;
    health -= character.age * 0.3;
    health -= character.physical.health.conditions.includes('high blood pressure') ? 15 : 0;
    health -= character.physical.health.fitness < 50 ? 10 : 0;
    return Math.max(20, Math.min(100, health));
  }

  private calculateRespiratoryHealth(character: Character): number {
    let health = 100;
    health -= character.age * 0.2;
    health -= character.physical.health.conditions.includes('asthma') ? 20 : 0;
    health += character.physical.health.fitness > 70 ? 5 : 0;
    return Math.max(30, Math.min(100, health));
  }

  private calculateMetabolicHealth(character: Character): number {
    let health = 100;
    health -= character.age * 0.1;
    health -= character.physical.health.conditions.includes('diabetes') ? 25 : 0;
    health += character.physical.health.fitness > 60 ? 10 : 0;
    return Math.max(40, Math.min(100, health));
  }

  private calculateImmuneHealth(character: Character): number {
    let health = 100;
    health -= character.age * 0.15;
    health -= character.physical.health.energy < 50 ? 10 : 0;
    health += character.physical.health.overall > 80 ? 5 : 0;
    return Math.max(50, Math.min(100, health));
  }

  private calculateMentalHealth(character: Character): number {
    let health = 100;
    health -= character.physical.health.conditions.includes('depression') ? 30 : 0;
    health -= character.physical.health.conditions.includes('anxiety') ? 20 : 0;
    health += character.physical.health.energy > 70 ? 10 : 0;
    return Math.max(20, Math.min(100, health));
  }
}