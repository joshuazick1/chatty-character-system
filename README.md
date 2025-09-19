# AI Character Companion Ecosystem

A comprehensive AI character companion platform with secure family sharing, multi-modal interactions, emotional intelligence, and comprehensive plugin ecosystem.

## 🎯 Features

- **🤖 AI Character Creation & Management**: AI-assisted character creation with customizable traits and archetypes
- **💬 Real-time Conversations**: Context-aware conversations with persistent memory and fuzzy retrieval
- **👨‍👩‍👧‍👦 Secure Family Sharing**: Role-based access control with age-appropriate content filtering
- **🔌 Extensible Plugin System**: Marketplace for custom behaviors and third-party integrations
- **🎨 Multi-modal Interactions**: Support for text, voice, and image-based conversations
- **🧠 Advanced Memory System**: RAG-based storage with fuzzy distance-based relevance
- **🌐 Global Accessibility**: WCAG 2.1 AA compliant with multi-language support
- **🔒 Enterprise Security**: End-to-end encryption with GDPR/CCPA compliance

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- TypeScript 5+
- Supabase Account
- Ollama Server (local or cloud)
- Docker 20+ (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/chatty-character-system.git
cd chatty-character-system

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Start development servers
npm run dev
```

### API Endpoints

- `GET /api/health` - System health check
- `POST /api/auth/register` - User registration
- `GET /api/characters` - List user characters
- `POST /api/characters` - Create new character (AI-assisted)
- `GET /api/conversations` - List conversations
- `POST /api/conversations/:id/messages` - Send message
- `GET /api/memories/search` - Fuzzy memory search

## 📋 Character Creation

The system uses AI-assisted character creation requiring minimal user input:

### Basic Input (3-5 fields)
1. **Name & Demographics**: Name, age range, gender identity
2. **Physical Build**: Build type (slender/average/athletic/stocky)
3. **Personality Style**: Natural language description ("creative artist", "analytical scientist")
4. **Background**: Lifestyle and medical history

### AI-Generated Features
- **Realistic Measurements**: Height, weight, body proportions based on anthropometric data
- **Physical Characteristics**: Hair, eyes, skin with consistent descriptions
- **Personality Traits**: Big Five dimensions with behavioral correlations
- **Health Profile**: Fitness levels, conditions, injury accommodations
- **Initial Memories**: Backstory-appropriate memory seeding

## 🔬 Physical Characteristics System

### Anthropometric Correlations
- **Height-Based Scaling**: Arm length (40-45% of height), leg proportions, head circumference
- **BMI Categories**: Underweight (<18.5), Normal (18.5-24.9), Overweight (25-29.9), Obese (30+)
- **Build Types**:
  - Ectomorph: BMI 18-20, lean muscle
  - Mesomorph: BMI 20-25, athletic build
  - Endomorph: BMI 25-30, higher body fat

### Injury & Disability Support
- **Amputation Modeling**: Upper/lower limb loss with compensatory adaptations
- **Chronic Conditions**: Arthritis, spinal injuries, neurological damage
- **Functional Impact**: Mobility adjustments, strength compensations, adaptive strategies
- **Recovery Tracking**: Healing progress, rehabilitation milestones

## 🏗️ Architecture

### Core Components
- **Frontend**: React 18+ with TypeScript, Tailwind CSS, Socket.io for real-time features
- **Backend**: Express.js with TypeScript, comprehensive middleware stack
- **Database**: Supabase (PostgreSQL + Vector extensions) with Row Level Security
- **AI Integration**: Ollama with multiple model support for character generation and chat
- **Memory System**: RAG-based storage with fuzzy retrieval and vector embeddings
- **Plugin System**: Extensible architecture for custom features and integrations
- **Security**: JWT authentication, encrypted data storage, GDPR compliance

### Data Flow
```
User Input → Authentication → Character Selection → Context Retrieval → AI Processing → Memory Update → Response Generation → Frontend Display
```

### Tech Stack
- **Frontend**: React 18+, TypeScript 5+, Tailwind CSS, Axios, React Query
- **Backend**: Express.js, TypeScript, Socket.io, Zod validation
- **Database**: Supabase (PostgreSQL + Vector), Redis for caching
- **AI**: Ollama with Llama 2/3, Mistral models
- **DevOps**: Docker, Kubernetes, GitHub Actions, Terraform
- **Testing**: Jest, React Testing Library, Playwright, k6

## 🧪 Development

### Available Scripts
```bash
npm run dev          # Start development servers (frontend + backend)
npm run build        # Build for production
npm run build:server # Build backend only
npm run test         # Run test suite
npm run test:ci      # Run tests for CI
npm run lint         # Run ESLint
npm run typecheck    # TypeScript type checking
npm run docker:build # Build Docker images
```

### Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Required configuration
PORT=3000
NODE_ENV=development
DATABASE_URL=your_supabase_url
JWT_SECRET=your_jwt_secret
OLLAMA_BASE_URL=http://localhost:11434
REDIS_URL=redis://localhost:6379
```

### Project Structure
```
├── src/
│   ├── components/     # React components
│   ├── hooks/         # Custom React hooks
│   ├── services/      # API services
│   ├── types/         # TypeScript type definitions
│   ├── utils/         # Utility functions
│   └── constants/     # Application constants
├── server/
│   ├── routes/        # API routes
│   ├── controllers/   # Route controllers
│   ├── models/        # Database models
│   ├── middleware/    # Express middleware
│   └── services/      # Backend services
├── tests/             # Test files
├── docs/             # Documentation
├── docker/           # Docker configuration
└── scripts/          # Build and deployment scripts
```

## 🗺️ Roadmap

- **Phase 1: Core Integration** (Current)
  - ✅ Authentication system implementation
  - ✅ Fuzzy memory retrieval system
  - 🔄 Chat interface integration
  - 🔄 Supabase database setup
  - 🔄 RAG storage implementation

- **Phase 2: Advanced Features**
  - 🔄 Autonomous life simulation
  - 🔄 Personality persistence
  - 🔄 Physical tracking updates
  - 🔄 Context optimization

- **Phase 3: Ecosystem Expansion**
  - 🔄 Family sharing capabilities
  - 🔄 Multi-modal interactions
  - 🔄 Plugin ecosystem
  - 🔄 Default archetypes

- **Phase 4: Quality Assurance & Production**
  - 🔄 Comprehensive testing
  - 🔄 Performance optimization
  - 🔄 Production deployment

## 📚 Documentation

- [Project Roadmap](./docs/PROJECT_ROADMAP.md) - Implementation plan and phases
- [System Architecture](./docs/SYSTEM_ARCHITECTURE.md) - Technical design and data flow
- [API Reference](./docs/API_REFERENCE.md) - Complete endpoint documentation
- [Database Schema](./docs/DATABASE_SCHEMA.md) - Data model and relationships
- [Security Architecture](./docs/SECURITY_ARCHITECTURE.md) - Security measures and compliance
- [Testing Strategy](./docs/TESTING_STRATEGY.md) - Quality assurance approach
- [Deployment Guide](./docs/DEPLOYMENT_GUIDE.md) - Production setup and operations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

ISC License - see LICENSE file for details.