// Message Processing Pipeline
export { MessageValidator, type ValidationResult, type ValidationOptions } from './MessageValidator';
export { MessageSanitizer, type SanitizationResult, type SanitizationOptions } from './MessageSanitizer';
export { MessageRouter, type RoutingDecision, type RoutingContext } from './MessageRouter';
export { MessageProcessor, type ProcessingResult, type ProcessingOptions, createMessageProcessor } from './MessageProcessor';

// Existing Services
export { AIService } from './AIService';
export { ChatService } from './ChatService';
export { ConversationContextBuilder } from './ConversationContextBuilder';
export { MemoryRetrievalService } from './MemoryRetrievalService';
export { FuzzyMemorySystem } from './FuzzyMemorySystem';
export { CharacterCreationService } from './CharacterCreationService';
export { AuthService } from './AuthService';

// Life Simulation Services
export { LifeSimulationService, createLifeSimulationService } from './LifeSimulationService';
export { HealthSimulationEngine } from './HealthSimulationEngine';
export { RelationshipDynamicsEngine } from './RelationshipDynamicsEngine';
export { PersonalityEvolutionEngine } from './PersonalityEvolutionEngine';