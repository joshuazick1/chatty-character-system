import { Character, Relationship, RelationshipUpdate, LifeEvent, RelationshipEvent } from '../types';

/**
 * Relationship dynamics engine for simulating relationship evolution
 * Handles trust, rapport, familiarity, and relationship strength changes
 */
export class RelationshipDynamicsEngine {
  /**
   * Simulate daily relationship changes for a character
   */
  async simulateDailyRelationships(character: Character, simulationAge: number): Promise<RelationshipUpdate[]> {
    const updates: RelationshipUpdate[] = [];

    for (const relationship of character.relationships) {
      const update = await this.simulateRelationshipEvolution(relationship, simulationAge);
      if (update) {
        updates.push(update);
      }
    }

    return updates;
  }

  /**
   * Simulate evolution of a single relationship
   */
  private async simulateRelationshipEvolution(
    relationship: Relationship,
    daysSinceLastInteraction: number
  ): Promise<RelationshipUpdate | null> {
    let strengthChange = 0;
    let trustChange = 0;
    let familiarityChange = 0;
    let rapportChange = 0;
    let tensionChange = 0;
    const reasons: string[] = [];

    // Time decay - relationships weaken without interaction
    const timeDecay = this.calculateTimeDecay(relationship, daysSinceLastInteraction);
    if (timeDecay !== 0) {
      strengthChange += timeDecay * 0.1;
      trustChange += timeDecay * 0.05;
      familiarityChange += timeDecay * 0.02;
      rapportChange += timeDecay * 0.08;
      reasons.push(`time decay (${daysSinceLastInteraction} days)`);
    }

    // Relationship type specific evolution
    const typeEvolution = this.calculateRelationshipTypeEvolution(relationship);
    if (typeEvolution) {
      strengthChange += typeEvolution.strength;
      trustChange += typeEvolution.trust;
      rapportChange += typeEvolution.rapport;
      reasons.push(typeEvolution.reason);
    }

    // Random life events affecting relationships
    const lifeEvent = this.generateRandomLifeEvent(relationship);
    if (lifeEvent) {
      strengthChange += lifeEvent.strengthImpact;
      trustChange += lifeEvent.trustImpact;
      rapportChange += lifeEvent.rapportImpact;
      tensionChange += lifeEvent.tensionImpact;
      reasons.push(lifeEvent.description);
    }

    // Calculate new values (clamped between 0 and 1)
    const newStrength = Math.max(0, Math.min(1, relationship.strength + strengthChange));
    const newTrust = Math.max(0, Math.min(1, relationship.trust + trustChange));
    const newFamiliarity = Math.max(0, Math.min(1, relationship.familiarity || 0.5 + familiarityChange));
    const newRapport = Math.max(0, Math.min(1, relationship.rapport || 0.5 + rapportChange));
    const newTension = Math.max(0, Math.min(1, relationship.tension || 0 + tensionChange));

    // Only return update if there are significant changes
    const totalChange = Math.abs(strengthChange) + Math.abs(trustChange) +
                       Math.abs(familiarityChange) + Math.abs(rapportChange) + Math.abs(tensionChange);

    if (totalChange > 0.01) {
      return {
        relationshipId: relationship.id,
        type: 'strength', // Primary change type
        change: strengthChange,
        reason: reasons.join('; '),
        newValue: newStrength,
        details: {
          trustChange,
          familiarityChange,
          rapportChange,
          tensionChange,
          newTrust,
          newFamiliarity,
          newRapport,
          newTension
        }
      };
    }

    return null;
  }

  /**
   * Calculate time-based decay for relationships
   */
  private calculateTimeDecay(relationship: Relationship, daysSinceLastInteraction: number): number {
    // Different relationship types decay at different rates
    const decayRates: Record<string, number> = {
      'friend': 0.001,      // Slow decay
      'family': 0.0005,     // Very slow decay
      'romantic': 0.002,    // Moderate decay
      'professional': 0.0015, // Moderate decay
      'enemy': 0.0002       // Very slow decay (enemies persist)
    };

    const decayRate = decayRates[relationship.type] || 0.001;
    return -decayRate * Math.min(daysSinceLastInteraction, 365); // Cap at 1 year
  }

  /**
   * Calculate relationship type specific evolution
   */
  private calculateRelationshipTypeEvolution(relationship: Relationship): {
    strength: number;
    trust: number;
    rapport: number;
    reason: string;
  } | null {
    const type = relationship.type;
    const strength = relationship.strength;
    const trust = relationship.trust;

    // Romantic relationships have more dynamic evolution
    if (type === 'romantic') {
      if (strength > 0.8 && trust > 0.8) {
        // Strong, trusting relationship - slow positive growth
        return {
          strength: 0.001,
          trust: 0.0005,
          rapport: 0.001,
          reason: 'deepening romantic bond'
        };
      } else if (strength < 0.3) {
        // Weak relationship - potential for growth or decline
        const random = Math.random();
        if (random < 0.3) {
          return {
            strength: 0.002,
            trust: 0.001,
            rapport: 0.002,
            reason: 'romantic interest growing'
          };
        } else if (random < 0.6) {
          return {
            strength: -0.001,
            trust: -0.002,
            rapport: -0.001,
            reason: 'romantic uncertainty'
          };
        }
      }
    }

    // Family relationships tend to stabilize
    if (type === 'family') {
      if (strength < 0.7) {
        return {
          strength: 0.0005,
          trust: 0.0002,
          rapport: 0.0003,
          reason: 'family bond strengthening'
        };
      }
    }

    // Professional relationships depend on trust
    if (type === 'professional') {
      if (trust > 0.8) {
        return {
          strength: 0.0008,
          trust: 0.0003,
          rapport: 0.0005,
          reason: 'professional respect growing'
        };
      } else if (trust < 0.4) {
        return {
          strength: -0.0005,
          trust: -0.001,
          rapport: -0.0005,
          reason: 'professional trust issues'
        };
      }
    }

    return null;
  }

  /**
   * Generate random life events that affect relationships
   */
  private generateRandomLifeEvent(relationship: Relationship): {
    strengthImpact: number;
    trustImpact: number;
    rapportImpact: number;
    tensionImpact: number;
    description: string;
  } | null {
    // Base probability for life events (very rare)
    const eventProbability = 0.0001; // 0.01% daily chance

    if (Math.random() > eventProbability) {
      return null;
    }

    const events = [
      // Positive events
      {
        strengthImpact: 0.05,
        trustImpact: 0.03,
        rapportImpact: 0.04,
        tensionImpact: -0.02,
        description: 'shared positive experience'
      },
      {
        strengthImpact: 0.08,
        trustImpact: 0.05,
        rapportImpact: 0.06,
        tensionImpact: -0.03,
        description: 'helped during difficult time'
      },
      {
        strengthImpact: 0.03,
        trustImpact: 0.02,
        rapportImpact: 0.05,
        tensionImpact: -0.01,
        description: 'quality time together'
      },

      // Negative events
      {
        strengthImpact: -0.04,
        trustImpact: -0.06,
        rapportImpact: -0.03,
        tensionImpact: 0.05,
        description: 'disagreement or conflict'
      },
      {
        strengthImpact: -0.02,
        trustImpact: -0.08,
        rapportImpact: -0.02,
        tensionImpact: 0.03,
        description: 'broken promise or trust'
      },
      {
        strengthImpact: -0.06,
        trustImpact: -0.04,
        rapportImpact: -0.05,
        tensionImpact: 0.04,
        description: 'misunderstanding'
      }
    ];

    return events[Math.floor(Math.random() * events.length)];
  }

  /**
   * Process interaction impact on relationships
   */
  async processInteractionImpact(
    relationship: Relationship,
    interaction: RelationshipEvent
  ): Promise<RelationshipUpdate> {
    const impact = interaction.impact;

    // Calculate changes based on interaction type and impact
    let strengthChange = 0;
    let trustChange = 0;
    let rapportChange = 0;
    let tensionChange = 0;

    if (interaction.type === 'positive') {
      strengthChange = impact * 0.1;
      trustChange = impact * 0.08;
      rapportChange = impact * 0.12;
      tensionChange = -impact * 0.05;
    } else if (interaction.type === 'negative') {
      strengthChange = impact * -0.15;
      trustChange = impact * -0.2;
      rapportChange = impact * -0.1;
      tensionChange = impact * 0.12;
    } else {
      // Neutral interactions have smaller effects
      strengthChange = impact * 0.02;
      trustChange = impact * 0.01;
      rapportChange = impact * 0.03;
      tensionChange = impact * 0.01;
    }

    const newStrength = Math.max(0, Math.min(1, relationship.strength + strengthChange));
    const newTrust = Math.max(0, Math.min(1, relationship.trust + trustChange));

    return {
      relationshipId: relationship.id,
      type: 'strength',
      change: strengthChange,
      reason: `interaction: ${interaction.description}`,
      newValue: newStrength,
      details: {
        trustChange,
        familiarityChange: 0,
        rapportChange,
        tensionChange,
        newTrust,
        newFamiliarity: relationship.familiarity || 0.5,
        newRapport: (relationship.rapport || 0.5) + rapportChange,
        newTension: (relationship.tension || 0) + tensionChange
      }
    };
  }

  /**
   * Calculate trust decay based on inactivity
   */
  calculateTrustDecay(relationship: Relationship, inactivityPeriod: number): number {
    // Trust decays faster than other aspects
    const decayRate = 0.002; // 0.2% per day
    return -decayRate * Math.min(inactivityPeriod, 180); // Cap at 6 months
  }

  /**
   * Generate relationship events based on character state
   */
  async generateRelationshipEvents(character: Character): Promise<RelationshipEvent[]> {
    const events: RelationshipEvent[] = [];

    for (const relationship of character.relationships) {
      // Generate events based on relationship state
      const event = this.generateRelationshipEvent(relationship);
      if (event) {
        events.push(event);
      }
    }

    return events;
  }

  /**
   * Generate a single relationship event
   */
  private generateRelationshipEvent(relationship: Relationship): RelationshipEvent | null {
    // Probability based on relationship strength and recent activity
    const baseProbability = 0.001; // 0.1% daily chance
    const strengthMultiplier = relationship.strength;
    const activityMultiplier = this.calculateActivityMultiplier(relationship);

    const probability = baseProbability * strengthMultiplier * activityMultiplier;

    if (Math.random() > probability) {
      return null;
    }

    // Generate event based on relationship type and current state
    const eventTemplates = this.getEventTemplates(relationship.type);
    const template = eventTemplates[Math.floor(Math.random() * eventTemplates.length)];

    return {
      id: crypto.randomUUID(),
      type: template.type,
      description: template.description,
      impact: template.baseImpact * (0.5 + Math.random()), // Add some randomness
      timestamp: new Date()
    };
  }

  /**
   * Get event templates for different relationship types
   */
  private getEventTemplates(type: string): Array<{
    type: 'positive' | 'negative' | 'neutral';
    description: string;
    baseImpact: number;
  }> {
    const templates: Record<string, Array<{
      type: 'positive' | 'negative' | 'neutral';
      description: string;
      baseImpact: number;
    }>> = {
      'friend': [
        { type: 'positive', description: 'caught up after a long time', baseImpact: 0.1 },
        { type: 'positive', description: 'helped with a problem', baseImpact: 0.15 },
        { type: 'negative', description: 'forgot important event', baseImpact: -0.1 },
        { type: 'neutral', description: 'casual conversation', baseImpact: 0.02 }
      ],
      'family': [
        { type: 'positive', description: 'family gathering', baseImpact: 0.12 },
        { type: 'positive', description: 'supported during crisis', baseImpact: 0.2 },
        { type: 'negative', description: 'family disagreement', baseImpact: -0.08 },
        { type: 'neutral', description: 'routine check-in', baseImpact: 0.01 }
      ],
      'romantic': [
        { type: 'positive', description: 'romantic date night', baseImpact: 0.18 },
        { type: 'positive', description: 'surprise gesture', baseImpact: 0.15 },
        { type: 'negative', description: 'argument about future', baseImpact: -0.12 },
        { type: 'neutral', description: 'daily affection', baseImpact: 0.03 }
      ],
      'professional': [
        { type: 'positive', description: 'successful collaboration', baseImpact: 0.1 },
        { type: 'positive', description: 'received recognition', baseImpact: 0.08 },
        { type: 'negative', description: 'professional disagreement', baseImpact: -0.06 },
        { type: 'neutral', description: 'work meeting', baseImpact: 0.015 }
      ]
    };

    return templates[type] || templates['friend'];
  }

  /**
   * Calculate activity multiplier based on recent interactions
   */
  private calculateActivityMultiplier(relationship: Relationship): number {
    const daysSinceLastInteraction = this.getDaysSinceLastInteraction(relationship);
    // More recent interactions increase event probability
    if (daysSinceLastInteraction < 1) return 2.0; // Very recent
    if (daysSinceLastInteraction < 7) return 1.5; // This week
    if (daysSinceLastInteraction < 30) return 1.0; // This month
    if (daysSinceLastInteraction < 90) return 0.5; // This quarter
    return 0.2; // Long time ago
  }

  /**
   * Get days since last interaction
   */
  private getDaysSinceLastInteraction(relationship: Relationship): number {
    const now = new Date();
    const lastInteraction = relationship.lastInteraction;
    return Math.floor((now.getTime() - lastInteraction.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * Create relationship-related life events
   */
  createRelationshipLifeEvent(characterId: string, update: RelationshipUpdate): LifeEvent {
    return {
      id: crypto.randomUUID(),
      characterId,
      type: 'relationship_update',
      description: `Relationship change: ${update.reason}`,
      impact: {
        relationshipId: update.relationshipId,
        change: update.change,
        newValue: update.newValue,
        details: update.details
      },
      timestamp: new Date(),
      importance: Math.abs(update.change) > 0.1 ? 0.7 : 0.4
    };
  }
}