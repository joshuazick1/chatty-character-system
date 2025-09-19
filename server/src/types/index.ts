// Core character types
export interface Character {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: string;
  personality: Personality;
  physical: PhysicalAttributes;
  memories: Memory[];
  relationships: Relationship[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Personality {
  traits: Record<string, number>; // e.g., { openness: 0.8, extraversion: 0.6 }
  values: string[];
  motivations: string[];
  fears: string[];
  goals: string[];
}

export interface PhysicalAttributes {
  height: number; // in cm
  weight: number; // in kg
  build: BuildType;
  hair: HairDescription;
  eyes: EyeDescription;
  skin: SkinDescription;
  measurements: BodyMeasurements;
  health: HealthStatus;
  injuries: Injury[];
  adaptations: string[];
  functionalCapabilities: FunctionalCapabilities;
  anthropometricValidation?: AnthropometricValidation;
}

export type BuildType = 'ectomorph' | 'mesomorph' | 'endomorph' | 'custom';

export interface FunctionalCapabilities {
  mobility: number;    // 0-100% overall mobility
  strength: number;    // 0-100% overall strength
  dexterity: number;   // 0-100% manual dexterity
  endurance: number;   // 0-100% physical endurance
  sensory: number;     // 0-100% sensory capabilities
  limitations: string[];
  adaptations: string[];
}

export interface HairDescription {
  color: string;
  style: string;
  length: string;
}

export interface EyeDescription {
  color: string;
  shape: string;
}

export interface SkinDescription {
  tone: string;
  type: string;
}

export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  thigh?: number;
  arm?: number;
  forearm?: number;
  upperArm?: number;
  calf?: number;
  neck?: number;
  wrist?: number;
  ankle?: number;
  shoulderWidth?: number;
  hipWidth?: number;
}

export interface AnthropometricValidation {
  proportions: ValidationResult;
  bmi: ValidationResult;
  functional: ValidationResult;
  overall: ValidationResult;
}

export interface ValidationResult {
  valid: boolean;
  score: number; // 0-100 confidence score
  issues: string[];
  suggestions: string[];
}

export interface HealthStatus {
  overall: number; // 0-100
  conditions: string[];
  fitness: number; // 0-100
  energy: number; // 0-100
}

export interface Injury {
  id: string;
  type: string;
  severity: number; // 1-10
  location: string;
  description: string;
  healed: boolean;
  createdAt: Date;
  amputation?: AmputationDetails;
  recovery?: RecoveryProgress;
  functional?: FunctionalImpact;
}

export interface AmputationDetails {
  level: 'partial' | 'complete';
  side: 'left' | 'right' | 'both';
  prosthetic?: ProstheticInfo;
  adaptations: string[];
}

export interface ProstheticInfo {
  type: string; // 'arm' | 'leg' | 'hand' | 'foot'
  functionality: number; // 0-100% of natural function
  maintenance: string[];
  limitations: string[];
}

export interface RecoveryProgress {
  currentStage: 'acute' | 'subacute' | 'chronic' | 'recovery';
  progress: number; // 0-100%
  estimatedCompletion: Date;
  milestones: RecoveryMilestone[];
  complications: string[];
}

export interface RecoveryMilestone {
  id: string;
  description: string;
  completed: boolean;
  completedAt?: Date;
  impact: FunctionalImpact;
}

export interface FunctionalImpact {
  mobility: number;    // 0-100% of normal movement
  strength: number;    // 0-100% of normal strength
  dexterity: number;   // 0-100% of normal dexterity
  endurance: number;   // 0-100% of normal stamina
  pain: number;        // 0-10 baseline pain level
  limitations: string[];
}

export interface Memory {
  id: string;
  type: 'experience' | 'conversation' | 'event' | 'relationship';
  content: string;
  emotionalImpact: number; // -1 to 1
  importance: number; // 0-1
  timestamp: Date;
  tags: string[];
  relatedMemories: string[]; // memory IDs
  // Aging-related fields
  lastAccessed?: Date; // When memory was last retrieved/accessed
  accessCount?: number; // How many times memory has been accessed
  decayRate?: number; // Rate at which importance decays (0-1, lower = slower decay)
  consolidationLevel?: number; // How consolidated/stable the memory is (0-1)
  originalImportance?: number; // Original importance before any decay
}

export interface Relationship {
  id: string;
  characterId: string;
  type: 'friend' | 'family' | 'romantic' | 'professional' | 'enemy';
  strength: number; // 0-1
  trust: number; // 0-1
  familiarity?: number; // 0-1, how well they know each other
  rapport?: number; // 0-1, emotional connection
  tension?: number; // 0-1, current conflict level
  lastInteraction: Date;
  history: RelationshipEvent[];
}

export interface RelationshipEvent {
  id: string;
  type: 'positive' | 'negative' | 'neutral';
  description: string;
  impact: number; // -1 to 1
  timestamp: Date;
}

// Enhanced Chat and Conversation Types
export interface ChatMessage {
  id: string;
  conversationId: string;
  characterId: string;
  userId: string;
  content: string;
  sender: 'user' | 'character' | 'system';
  messageType: MessageType;
  timestamp: Date;
  editedAt?: Date;
  context: ChatContext;
  metadata: MessageMetadata;
  reactions?: MessageReaction[];
  threadId?: string; // For threaded conversations
  replyToId?: string; // Reply to specific message
}

export type MessageType =
  | 'text'
  | 'action'      // Character performing an action
  | 'thought'     // Internal character thoughts
  | 'memory'      // Memory recall or reference
  | 'emotion'     // Emotional expression
  | 'decision'    // Character making a decision
  | 'system';     // System messages

export interface ChatContext {
  personality: Partial<Personality>;
  emotionalState: EmotionalState;
  recentMemories: Memory[];
  currentSituation: string;
  conversationState: ConversationState;
  fuzzyMemories?: FuzzyMemory[];
  contextWindow: ContextWindow;
}

export interface ConversationState {
  topic: string;
  depth: number; // Conversation depth (0-10)
  engagement: number; // User engagement level (0-1)
  lastActivity: Date;
  turnCount: number;
  dominantEmotion: string;
  relationshipContext: RelationshipContext;
}

export interface RelationshipContext {
  trust: number; // 0-1
  familiarity: number; // 0-1
  rapport: number; // 0-1
  tension: number; // 0-1
  recentInteractions: RelationshipEvent[];
}

export interface ContextWindow {
  messages: ChatMessage[];
  maxTokens: number;
  currentTokens: number;
  summary?: string; // Summarized context for long conversations
  keyPoints: string[]; // Important conversation points
}

export interface MessageMetadata {
  processingTime: number; // AI processing time in ms
  confidence: number; // AI confidence in response (0-1)
  tokensUsed: number;
  modelUsed: string;
  personalityInfluence: Record<string, number>; // Which personality traits influenced this response
  memoryInfluence: string[]; // Memory IDs that influenced this response
  emotionalTriggers: string[];
  decisionFactors: DecisionFactor[];
}

export interface DecisionFactor {
  type: 'personality' | 'memory' | 'relationship' | 'context' | 'emotional';
  factor: string;
  weight: number; // 0-1
  description: string;
}

export interface MessageReaction {
  id: string;
  userId: string;
  reaction: string; // emoji or reaction type
  timestamp: Date;
}

export interface EmotionalState {
  primaryMood: string;
  intensity: number; // 0-1
  secondaryEmotions: string[];
  triggers: string[];
  stability: number; // 0-1, how stable the emotional state is
  valence: number; // -1 to 1, positive to negative
  arousal: number; // 0-1, calm to excited
}

export interface Conversation {
  id: string;
  characterId: string;
  userId: string;
  title: string;
  startedAt: Date;
  lastMessageAt: Date;
  messageCount: number;
  status: 'active' | 'archived' | 'pinned';
  tags: string[];
  summary?: string;
  participants: ConversationParticipant[];
  metadata: ConversationMetadata;
}

export interface ConversationParticipant {
  userId: string;
  role: 'owner' | 'participant';
  joinedAt: Date;
  lastSeenAt: Date;
}

export interface ConversationMetadata {
  totalTokens: number;
  averageResponseTime: number;
  dominantTopics: string[];
  emotionalArc: EmotionalArcPoint[];
  memoryReferences: string[]; // Memory IDs referenced in conversation
  relationshipChanges: RelationshipChange[];
}

export interface EmotionalArcPoint {
  timestamp: Date;
  emotion: string;
  intensity: number;
  trigger: string;
}

export interface RelationshipChange {
  timestamp: Date;
  aspect: 'trust' | 'familiarity' | 'rapport' | 'tension';
  change: number; // -1 to 1
  reason: string;
}

export interface ChatSession {
  id: string;
  conversationId: string;
  characterId: string;
  userId: string;
  startedAt: Date;
  endedAt?: Date;
  duration: number; // in minutes
  messageCount: number;
  contextSnapshots: ContextSnapshot[];
  performance: SessionPerformance;
}

export interface ContextSnapshot {
  timestamp: Date;
  emotionalState: EmotionalState;
  conversationState: ConversationState;
  memoryContext: string; // Summary of active memory context
}

export interface SessionPerformance {
  averageResponseTime: number;
  totalTokensUsed: number;
  memoryRetrievalCount: number;
  contextSwitches: number;
  userSatisfaction?: number; // 0-1, if available
}

// Fuzzy Memory Integration Types
export interface FuzzyMemory {
  memory: Memory;
  distance: number;
  vaguenessLevel: number;
  summary?: string;
  relevanceScore: number;
}

// AI Processing Types
export interface AIProcessingRequest {
  message: ChatMessage;
  context: ChatContext;
  character: Character;
  conversation: Conversation;
  instructions: AIInstructions;
}

export interface AIInstructions {
  personality: string;
  behavior: string;
  constraints: string[];
  goals: string[];
  memoryIntegration: boolean;
  emotionalAwareness: boolean;
}

export interface AIProcessingResponse {
  content: string;
  messageType: MessageType;
  emotionalState: EmotionalState;
  decisionFactors: DecisionFactor[];
  memoryReferences: string[];
  confidence: number;
  processingMetadata: ProcessingMetadata;
}

export interface ProcessingMetadata {
  model: string;
  tokensUsed: number;
  processingTime: number;
  temperature: number;
  stopReason: string;
}

// Chat Management Types
export interface ChatManager {
  createConversation(characterId: string, userId: string, title: string): Promise<Conversation>;
  getConversation(conversationId: string): Promise<Conversation | null>;
  getUserConversations(userId: string, characterId?: string): Promise<Conversation[]>;
  addMessage(conversationId: string, message: Omit<ChatMessage, 'id' | 'conversationId'>): Promise<ChatMessage>;
  getConversationMessages(conversationId: string, limit?: number, offset?: number): Promise<ChatMessage[]>;
  updateConversationMetadata(conversationId: string, updates: Partial<ConversationMetadata>): Promise<void>;
  archiveConversation(conversationId: string): Promise<void>;
  pinConversation(conversationId: string): Promise<void>;
}

export interface MessageProcessor {
  processIncomingMessage(message: ChatMessage, context: ChatContext): Promise<AIProcessingRequest>;
  generateResponse(request: AIProcessingRequest): Promise<AIProcessingResponse>;
  updateContextWithResponse(context: ChatContext, response: AIProcessingResponse): Promise<ChatContext>;
  extractMemoryReferences(message: ChatMessage, context: ChatContext): Promise<string[]>;
}

// Conversation Analysis Types
export interface ConversationAnalysis {
  conversationId: string;
  duration: number;
  messageCount: number;
  averageMessageLength: number;
  emotionalVariability: number;
  topicCoherence: number;
  memoryIntegration: number;
  relationshipDevelopment: RelationshipChange[];
  keyInsights: string[];
  recommendations: string[];
}

export interface MessageAnalysis {
  messageId: string;
  sentiment: number; // -1 to 1
  emotionalIntensity: number;
  topicClassification: string[];
  memoryTriggers: string[];
  relationshipImpact: number;
  coherence: number; // 0-1, how coherent the message is
  novelty: number; // 0-1, how novel the content is
}

// Authentication types
export interface User {
  id: string;
  email: string;
  username: string;
  password: string;
  createdAt: Date;
  lastLogin: Date;
}

export interface AuthToken {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Configuration types
export interface AppConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  database: DatabaseConfig;
  auth: AuthConfig;
  ai: AIConfig;
  messageProcessing: MessageProcessingConfig;
}

export interface DatabaseConfig {
  type: 'memory' | 'file' | 'supabase';
  supabaseUrl?: string;
  supabaseKey?: string;
  filePath?: string;
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
}

export interface AIConfig {
  provider: 'openai' | 'anthropic' | 'local';
  apiKey?: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

export interface MessageProcessingConfig {
  profanityFilterEnabled: boolean;
  maxMessageLength: number;
  minMessageLength: number;
  spamDetectionEnabled: boolean;
  htmlSanitizationEnabled: boolean;
}

// Character Creation Types
export interface CharacterCreationRequest {
  basicInfo: {
    name: string;
    age: number;
    gender: string;
    ethnicity?: string;
  };
  physicalProfile: {
    build: BuildType;
    heightRange?: { min: number; max: number };
    fitness: 'sedentary' | 'moderate' | 'active' | 'athletic';
  };
  personality: {
    style: string; // Natural language description
    traits?: string[];
  };
  background: {
    occupation: string;
    lifestyle: string;
    medicalHistory?: {
      injuries: string[];
      conditions: string[];
      adaptations: string[];
    };
  };
}

export interface CharacterCreationResponse {
  success: boolean;
  character: Character;
  generation: {
    processingTime: number;
    confidence: number;
    warnings: string[];
    anthropometricValidation: AnthropometricValidation;
  };
}

// Enhanced Health Status
export interface EnhancedHealthStatus extends HealthStatus {
  bmi: number;
  bmiCategory: string;
  bodyFat?: number;
  muscleMass?: number;
  boneDensity?: number;
  cardiovascular: number; // 0-100
  respiratory: number;    // 0-100
  metabolic: number;      // 0-100
  immune: number;         // 0-100
  mental: number;         // 0-100
}

// Anthropometric Constants
export interface AnthropometricConstants {
  heightPercentiles: {
    male: Record<string, number>;
    female: Record<string, number>;
  };
  proportionalRatios: {
    forearmToHeight: [number, number];
    upperArmToHeight: [number, number];
    thighToHeight: [number, number];
    lowerLegToHeight: [number, number];
    headToHeight: [number, number];
    handToHeight: [number, number];
  };
  buildModifiers: Record<BuildType, {
    bmiModifier: number;
    muscleDistribution: string;
    fatDistribution: string;
  }>;
}

// Life Simulation Types
export interface LifeEvent {
  id: string;
  characterId: string;
  type: 'health_change' | 'relationship_update' | 'personality_evolution' | 'physical_change' | 'emotional_event' | 'personality_insight' | 'milestone';
  description: string;
  impact: any; // Flexible impact structure
  timestamp: Date;
  importance: number; // 0-1
  relatedMemories?: string[];
}

export interface SimulationResult {
  characterId: string;
  simulationType: 'daily' | 'weekly' | 'monthly';
  duration: number; // in days
  events: LifeEvent[];
  changes: {
    health: HealthImpact | null;
    relationships: RelationshipUpdate[];
    personality: PersonalityEvolution | null;
    physical: any | null;
  };
  timestamp: Date;
}

export interface SimulationStatus {
  characterId: string;
  lastSimulation: Date;
  simulationAge: number; // days since last real interaction
  pendingEventsCount: number;
  nextSimulationDue: Date;
  healthStatus: HealthStatus;
  relationshipSummary: any;
}

export interface HealthImpact {
  overallChange: number; // -1 to 1
  conditions: string[];
  fitnessChange: number;
  energyChange: number;
  description: string;
}

export interface RelationshipUpdate {
  relationshipId: string;
  type: 'strength' | 'trust' | 'familiarity' | 'rapport' | 'tension';
  change: number; // -1 to 1
  reason: string;
  newValue: number;
  details?: {
    trustChange?: number;
    familiarityChange?: number;
    rapportChange?: number;
    tensionChange?: number;
    newTrust?: number;
    newFamiliarity?: number;
    newRapport?: number;
    newTension?: number;
  };
}

export interface PersonalityEvolution {
  traitChanges: Record<string, number>; // trait -> change amount
  valueChanges: string[];
  motivationUpdates: string[];
  description: string;
  significance: number; // 0-1
}

export interface AutonomousAction {
  id: string;
  characterId: string;
  userId: string;
  type: 'message' | 'notification' | 'memory_recall' | 'relationship_initiative';
  content: string;
  priority: number; // 0-1
  context: any;
  timestamp: Date;
  executed: boolean;
  result?: any;
}