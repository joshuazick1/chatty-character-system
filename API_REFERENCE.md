# API Reference

## 🎯 Character Creation Endpoints

### POST /api/characters/create

Create a new character using AI-assisted generation with realistic physical characteristics.

#### Request Body
```typescript
interface CharacterCreationRequest {
  basicInfo: {
    name: string;
    age: number;
    gender: string;
    ethnicity?: string;
  };
  physicalProfile: {
    build: 'slender' | 'average' | 'athletic' | 'stocky' | 'muscular';
    heightRange?: { min: number; max: number };
    fitness: 'sedentary' | 'moderate' | 'active' | 'athletic';
  };
  personality: {
    style: string;  // Natural language description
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
```

#### Response
```typescript
interface CharacterCreationResponse {
  success: boolean;
  character: {
    id: string;
    name: string;
    age: number;
    gender: string;
    personality: {
      traits: Record<string, number>;  // Big Five dimensions
      values: string[];
      motivations: string[];
      fears: string[];
      goals: string[];
    };
    physical: {
      height: number;
      weight: number;
      build: string;
      hair: { color: string; style: string; length: string };
      eyes: { color: string; shape: string };
      skin: { tone: string; type: string };
      measurements: {
        chest?: number;
        waist?: number;
        hips?: number;
        thigh?: number;
        arm?: number;
      };
      health: {
        overall: number;
        conditions: string[];
        fitness: number;
        energy: number;
      };
      injuries: Injury[];
    };
    memories: Memory[];
    relationships: Relationship[];
    adaptations: string[];
    createdAt: string;
    updatedAt: string;
  };
  generation: {
    processingTime: number;
    confidence: number;
    warnings: string[];
  };
}
```

#### Example Request
```json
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

## 📋 Character Management Endpoints

### GET /api/characters

Retrieve all characters for the authenticated user.

#### Response
```typescript
interface CharactersListResponse {
  success: boolean;
  data: Character[];
  count: number;
}
```

### GET /api/characters/:id

Retrieve a specific character by ID.

#### Response
```typescript
interface CharacterResponse {
  success: boolean;
  data: Character;
}
```

### PUT /api/characters/:id

Update character information.

#### Request Body
```typescript
interface CharacterUpdateRequest {
  name?: string;
  age?: number;
  personality?: Partial<Personality>;
  physical?: Partial<PhysicalAttributes>;
  // ... other updatable fields
}
```

### DELETE /api/characters/:id

Delete a character.

#### Response
```typescript
interface DeleteResponse {
  success: boolean;
  message: string;
}
```

## 💬 Chat Endpoints

### POST /api/chat

Send a message to a character and receive AI-generated response.

#### Request Body
```typescript
interface ChatRequest {
  characterId: string;
  message: string;
  context?: {
    recentMemories?: number;  // How many recent memories to include
    emotionalState?: string;
    physicalCondition?: string;
  };
}
```

#### Response
```typescript
interface ChatResponse {
  success: boolean;
  response: string;
  character: {
    id: string;
    name: string;
    emotionalState: string;
    physicalState: string;
  };
  metadata: {
    processingTime: number;
    memoriesRetrieved: number;
    contextTokens: number;
  };
}
```

## 🧠 Memory Management Endpoints

### GET /api/characters/:id/memories

Retrieve character memories with optional filtering.

#### Query Parameters
- `type`: Filter by memory type (experience, conversation, event, relationship)
- `limit`: Maximum number of memories to return
- `emotionalImpact`: Filter by emotional impact range
- `tags`: Filter by memory tags

#### Response
```typescript
interface MemoriesResponse {
  success: boolean;
  data: Memory[];
  count: number;
  filters: {
    applied: string[];
    totalAvailable: number;
  };
}
```

### POST /api/characters/:id/memories

Add a new memory to a character.

#### Request Body
```typescript
interface MemoryCreationRequest {
  type: 'experience' | 'conversation' | 'event' | 'relationship';
  content: string;
  emotionalImpact: number;  // -1 to 1
  importance: number;       // 0-1
  tags: string[];
  relatedMemories?: string[];
}
```

## 📊 Statistics Endpoints

### GET /api/stats

Get system statistics.

#### Response
```typescript
interface StatsResponse {
  success: boolean;
  data: {
    characters: number;
    users: number;
    memories: number;
    relationships: number;
    chatMessages: number;
    authTokens: number;
  };
}
```

### GET /api/characters/:id/stats

Get statistics for a specific character.

#### Response
```typescript
interface CharacterStatsResponse {
  success: boolean;
  data: {
    totalMemories: number;
    conversationsCount: number;
    relationshipsCount: number;
    averageEmotionalImpact: number;
    healthScore: number;
    adaptationCount: number;
  };
}
```

## 🏥 Health & Injury Endpoints

### GET /api/characters/:id/health

Get detailed health information for a character.

#### Response
```typescript
interface HealthResponse {
  success: boolean;
  data: {
    overall: number;
    conditions: string[];
    fitness: number;
    energy: number;
    injuries: Injury[];
    adaptations: string[];
    recoveryProgress: {
      injury: string;
      progress: number;  // 0-100%
      estimatedCompletion: string;
    }[];
  };
}
```

### POST /api/characters/:id/injuries

Add an injury to a character.

#### Request Body
```typescript
interface InjuryCreationRequest {
  type: string;
  severity: number;  // 1-10
  location: string;
  description: string;
  treatment?: string;
  recoveryTime?: number;  // days
}
```

## 🔐 Authentication Endpoints

### POST /api/auth/register

Register a new user account.

#### Request Body
```typescript
interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}
```

### POST /api/auth/login

Authenticate user and receive JWT token.

#### Request Body
```typescript
interface LoginRequest {
  email: string;
  password: string;
}
```

#### Response
```typescript
interface AuthResponse {
  success: boolean;
  token: string;
  user: {
    id: string;
    email: string;
    username: string;
  };
  expiresIn: string;
}
```

## 🏥 System Health Endpoints

### GET /health

Basic health check endpoint.

#### Response
```typescript
interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  service: string;
  version: string;
  database: {
    type: string;
    stats: Record<string, number>;
  };
}
```

### GET /health/detailed

Detailed system health information.

#### Response
```typescript
interface DetailedHealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  database: {
    type: string;
    connection: boolean;
    responseTime: number;
    stats: Record<string, number>;
  };
  ai: {
    provider: string;
    status: boolean;
    responseTime?: number;
  };
}
```

## 📝 Error Responses

All endpoints return consistent error responses:

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}
```

### Common Error Codes
- `VALIDATION_ERROR`: Invalid request data
- `AUTHENTICATION_ERROR`: Authentication required or failed
- `AUTHORIZATION_ERROR`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `CONFLICT`: Resource conflict (e.g., duplicate)
- `INTERNAL_ERROR`: Server error
- `AI_ERROR`: AI service unavailable or failed