// Personality Evolution Engine
// Handles dynamic personality trait development based on life experiences, interactions, and major life events

import { Character, Personality, PersonalityEvolution, LifeEvent, RelationshipEvent, Memory } from '../types';

export interface PersonalityTrait {
  name: string;
  value: number; // 0-1 scale
  baseline: number; // Original value
  volatility: number; // How easily this trait changes (0-1)
  description: string;
}

export interface EvolutionTrigger {
  type: 'life_event' | 'interaction' | 'age' | 'relationship' | 'memory';
  impact: number; // -1 to 1
  description: string;
  traits: Record<string, number>; // trait -> impact multiplier
  significance: number; // 0-1
}

export interface EvolutionContext {
  character: Character;
  recentEvents: LifeEvent[];
  recentInteractions: RelationshipEvent[];
  recentMemories: Memory[];
  age: number;
  timeSinceLastEvolution: number; // in days
}

export type PersonalityTraitName = 'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'neuroticism';

export class PersonalityEvolutionEngine {
  private readonly CORE_TRAITS: Record<PersonalityTraitName, { baseline: number; volatility: number; description: string }> = {
    openness: { baseline: 0.5, volatility: 0.3, description: 'Openness to new experiences and ideas' },
    conscientiousness: { baseline: 0.5, volatility: 0.2, description: 'Organization and self-discipline' },
    extraversion: { baseline: 0.5, volatility: 0.4, description: 'Sociability and energy in social situations' },
    agreeableness: { baseline: 0.5, volatility: 0.3, description: 'Cooperation and compassion' },
    neuroticism: { baseline: 0.5, volatility: 0.4, description: 'Emotional stability and anxiety levels' }
  };

  private readonly EVOLUTION_TRIGGERS: Record<string, EvolutionTrigger> = {
    // Life Events
    major_achievement: {
      type: 'life_event',
      impact: 0.3,
      description: 'Major personal or professional achievement',
      traits: { conscientiousness: 0.2, extraversion: 0.1, neuroticism: -0.1 },
      significance: 0.8
    },
    significant_loss: {
      type: 'life_event',
      impact: -0.4,
      description: 'Loss of loved one or major setback',
      traits: { neuroticism: 0.3, agreeableness: 0.1, extraversion: -0.2 },
      significance: 0.9
    },
    career_change: {
      type: 'life_event',
      impact: 0.2,
      description: 'Major career transition or change',
      traits: { openness: 0.2, conscientiousness: 0.1 },
      significance: 0.7
    },
    health_crisis: {
      type: 'life_event',
      impact: -0.3,
      description: 'Major health issue or crisis',
      traits: { neuroticism: 0.2, extraversion: -0.1, agreeableness: 0.1 },
      significance: 0.8
    },

    // Interactions
    positive_social: {
      type: 'interaction',
      impact: 0.1,
      description: 'Positive social interaction',
      traits: { extraversion: 0.1, agreeableness: 0.1 },
      significance: 0.3
    },
    negative_social: {
      type: 'interaction',
      impact: -0.1,
      description: 'Negative social interaction',
      traits: { extraversion: -0.1, agreeableness: -0.1, neuroticism: 0.1 },
      significance: 0.4
    },
    betrayal: {
      type: 'interaction',
      impact: -0.3,
      description: 'Betrayal or major trust violation',
      traits: { agreeableness: -0.2, neuroticism: 0.2, extraversion: -0.1 },
      significance: 0.7
    },

    // Age-related changes
    young_adult: {
      type: 'age',
      impact: 0.1,
      description: 'Transition to young adulthood (18-25)',
      traits: { openness: 0.1, extraversion: 0.1, neuroticism: -0.1 },
      significance: 0.5
    },
    middle_age: {
      type: 'age',
      impact: 0.05,
      description: 'Middle age transition (35-50)',
      traits: { conscientiousness: 0.1, neuroticism: -0.05 },
      significance: 0.4
    },
    senior_years: {
      type: 'age',
      impact: -0.05,
      description: 'Senior years (60+)',
      traits: { openness: -0.05, extraversion: -0.1, agreeableness: 0.05 },
      significance: 0.3
    }
  };

  /**
   * Initialize personality traits for a new character
   */
  initializePersonality(baselineTraits?: Partial<Record<string, number>>): Personality {
    const traits: Record<string, number> = {};

    for (const [trait, config] of Object.entries(this.CORE_TRAITS)) {
      traits[trait] = baselineTraits?.[trait] ?? config.baseline;
    }

    return {
      traits,
      values: this.generateInitialValues(traits),
      motivations: this.generateInitialMotivations(traits),
      fears: this.generateInitialFears(traits),
      goals: this.generateInitialGoals(traits)
    };
  }

  /**
   * Evolve personality based on life experiences and context
   */
  evolvePersonality(context: EvolutionContext): PersonalityEvolution {
    const traitChanges: Record<string, number> = {};
    const triggers: EvolutionTrigger[] = [];

    // Analyze life events
    for (const event of context.recentEvents) {
      const trigger = this.analyzeLifeEvent(event);
      if (trigger) {
        triggers.push(trigger);
      }
    }

    // Analyze interactions
    for (const interaction of context.recentInteractions) {
      const trigger = this.analyzeInteraction(interaction);
      if (trigger) {
        triggers.push(trigger);
      }
    }

    // Analyze age-related changes
    const ageTrigger = this.analyzeAgeChange(context.age, context.timeSinceLastEvolution);
    if (ageTrigger) {
      triggers.push(ageTrigger);
    }

    // Calculate trait changes
    for (const trigger of triggers) {
      for (const [trait, multiplier] of Object.entries(trigger.traits)) {
        const change = trigger.impact * multiplier * trigger.significance;
        traitChanges[trait] = (traitChanges[trait] || 0) + change;
      }
    }

    // Apply volatility and constraints
    for (const trait of Object.keys(this.CORE_TRAITS)) {
      if (traitChanges[trait]) {
        const config = this.CORE_TRAITS[trait as PersonalityTraitName];
        traitChanges[trait] *= config.volatility;
        traitChanges[trait] = Math.max(-0.2, Math.min(0.2, traitChanges[trait])); // Max change per evolution
      }
    }

    // Generate evolution description
    const description = this.generateEvolutionDescription(traitChanges, triggers);
    const significance = this.calculateEvolutionSignificance(traitChanges, triggers);

    return {
      traitChanges,
      valueChanges: this.updateValues(context.character.personality.values, traitChanges),
      motivationUpdates: this.updateMotivations(context.character.personality.motivations, traitChanges),
      description,
      significance
    };
  }

  /**
   * Apply personality evolution to character
   */
  applyEvolution(character: Character, evolution: PersonalityEvolution): Character {
    const updatedPersonality = { ...character.personality };

    // Update traits
    for (const [trait, change] of Object.entries(evolution.traitChanges)) {
      updatedPersonality.traits[trait] = Math.max(0, Math.min(1,
        updatedPersonality.traits[trait] + change
      ));
    }

    // Update other personality aspects
    updatedPersonality.values = evolution.valueChanges;
    updatedPersonality.motivations = evolution.motivationUpdates;

    return {
      ...character,
      personality: updatedPersonality,
      updatedAt: new Date()
    };
  }

  private analyzeLifeEvent(event: LifeEvent): EvolutionTrigger | null {
    // Map life event types to evolution triggers
    const eventMappings: Record<string, string> = {
      'health_change': 'health_crisis',
      'relationship_update': 'positive_social',
      'emotional_event': 'significant_loss',
      'milestone': 'major_achievement'
    };

    const triggerKey = eventMappings[event.type];
    if (triggerKey && this.EVOLUTION_TRIGGERS[triggerKey]) {
      const baseTrigger = this.EVOLUTION_TRIGGERS[triggerKey];
      return {
        ...baseTrigger,
        impact: baseTrigger.impact * event.importance,
        significance: baseTrigger.significance * event.importance
      };
    }

    return null;
  }

  private analyzeInteraction(interaction: RelationshipEvent): EvolutionTrigger | null {
    if (interaction.type === 'positive') {
      return { ...this.EVOLUTION_TRIGGERS.positive_social };
    } else if (interaction.type === 'negative') {
      return { ...this.EVOLUTION_TRIGGERS.negative_social };
    }

    return null;
  }

  private analyzeAgeChange(age: number, timeSinceLastEvolution: number): EvolutionTrigger | null {
    if (timeSinceLastEvolution < 365) return null; // Only check annually

    if (age >= 18 && age <= 25) {
      return { ...this.EVOLUTION_TRIGGERS.young_adult };
    } else if (age >= 35 && age <= 50) {
      return { ...this.EVOLUTION_TRIGGERS.middle_age };
    } else if (age >= 60) {
      return { ...this.EVOLUTION_TRIGGERS.senior_years };
    }

    return null;
  }

  private generateEvolutionDescription(
    traitChanges: Record<string, number>,
    triggers: EvolutionTrigger[]
  ): string {
    const significantChanges = Object.entries(traitChanges)
      .filter(([_, change]) => Math.abs(change) > 0.05)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

    if (significantChanges.length === 0) {
      return "Minor personality adjustments from daily experiences.";
    }

    const descriptions: string[] = [];
    for (const [trait, change] of significantChanges.slice(0, 2)) {
      const direction = change > 0 ? 'increased' : 'decreased';
      const traitName = trait.charAt(0).toUpperCase() + trait.slice(1);
      descriptions.push(`${traitName} has ${direction}`);
    }

    const triggerSummary = triggers.length > 0
      ? ` due to ${triggers[0].description.toLowerCase()}`
      : '';

    return `${descriptions.join(' and ')}${triggerSummary}.`;
  }

  private calculateEvolutionSignificance(
    traitChanges: Record<string, number>,
    triggers: EvolutionTrigger[]
  ): number {
    const maxChange = Object.keys(traitChanges).length > 0
      ? Math.max(...Object.values(traitChanges).map(Math.abs))
      : 0;
    const avgTriggerSignificance = triggers.length > 0
      ? triggers.reduce((sum, t) => sum + t.significance, 0) / triggers.length
      : 0;

    return Math.min(1, Math.max(0, (maxChange * 2) + (avgTriggerSignificance * 0.5)));
  }

  private generateInitialValues(traits: Record<string, number>): string[] {
    const values: string[] = [];

    if (traits.agreeableness > 0.6) values.push('Compassion');
    if (traits.conscientiousness > 0.6) values.push('Responsibility');
    if (traits.openness > 0.6) values.push('Curiosity');
    if (traits.extraversion > 0.6) values.push('Social Harmony');

    return values.length > 0 ? values : ['Personal Growth'];
  }

  private generateInitialMotivations(traits: Record<string, number>): string[] {
    const motivations: string[] = [];

    if (traits.openness > 0.6) motivations.push('Explore new experiences');
    if (traits.conscientiousness > 0.6) motivations.push('Achieve personal goals');
    if (traits.extraversion > 0.6) motivations.push('Build meaningful relationships');
    if (traits.agreeableness > 0.6) motivations.push('Help others');

    return motivations.length > 0 ? motivations : ['Find personal fulfillment'];
  }

  private generateInitialFears(traits: Record<string, number>): string[] {
    const fears: string[] = [];

    if (traits.neuroticism > 0.6) fears.push('Uncertainty');
    if (traits.extraversion < 0.4) fears.push('Social rejection');
    if (traits.openness < 0.4) fears.push('Change');

    return fears.length > 0 ? fears : ['Failure'];
  }

  private generateInitialGoals(traits: Record<string, number>): string[] {
    const goals: string[] = [];

    if (traits.conscientiousness > 0.6) goals.push('Career advancement');
    if (traits.agreeableness > 0.6) goals.push('Help community');
    if (traits.openness > 0.6) goals.push('Learn new skills');

    return goals.length > 0 ? goals : ['Personal development'];
  }

  private updateValues(currentValues: string[], traitChanges: Record<string, number>): string[] {
    // Simple update logic - in a real implementation, this would be more sophisticated
    return currentValues;
  }

  private updateMotivations(currentMotivations: string[], traitChanges: Record<string, number>): string[] {
    // Simple update logic - in a real implementation, this would be more sophisticated
    return currentMotivations;
  }

  /**
   * Simulate daily personality evolution (interface for LifeSimulationService)
   */
  async simulateDailyEvolution(character: Character, simulationAge: number): Promise<PersonalityEvolution | null> {
    // Get recent life events and interactions
    const recentEvents: LifeEvent[] = []; // TODO: Fetch from database
    const recentInteractions: RelationshipEvent[] = []; // TODO: Fetch from database
    const recentMemories: Memory[] = []; // TODO: Fetch from database

    const context: EvolutionContext = {
      character,
      recentEvents,
      recentInteractions,
      recentMemories,
      age: character.age,
      timeSinceLastEvolution: simulationAge
    };

    // Only evolve if there are significant triggers or time has passed
    const evolution = this.evolvePersonality(context);

    // Only return evolution if it's significant enough
    if (evolution.significance > 0.1) {
      return evolution;
    }

    return null;
  }
}