# Testing Documentation

## Overview

This document outlines the comprehensive testing strategy for the Chatty character system, including test organization, best practices, coverage goals, and maintenance procedures.

## Test Structure

### Directory Organization

```
src/__tests__/
├── setup.ts                    # Global test setup and configuration
├── performance/               # Performance test suites
│   └── PerformanceTestSuite.test.ts
├── config/                    # Configuration service tests
├── middleware/                # Middleware tests
├── services/                  # Service layer tests
│   ├── AIService.test.ts
│   ├── AuthService.test.ts
│   ├── FuzzyMemorySystem.test.ts
│   ├── MemoryRetrievalService.test.ts
│   ├── RelationshipDynamicsEngine.test.ts
│   └── ...
├── storage/                   # Storage layer tests
├── integration/               # Integration tests
│   ├── CharacterCreationIntegration.test.ts
│   ├── ChatFlowIntegration.test.ts
│   ├── MemorySystemIntegration.test.ts
│   └── MessageProcessingPipeline.test.ts
└── e2e/                      # End-to-end tests
    └── UserJourneyE2E.test.ts
```

### Test Categories

#### 1. Unit Tests
- **Purpose**: Test individual functions and methods in isolation
- **Location**: `src/__tests__/services/`, `src/__tests__/config/`, etc.
- **Mocking**: External dependencies (database, APIs, file system)
- **Coverage**: 100% statements, branches, functions, and lines

#### 2. Integration Tests
- **Purpose**: Test interactions between multiple components
- **Location**: `src/__tests__/integration/`
- **Scope**: Service-to-service communication, database operations
- **Mocking**: External APIs only (keep database interactions real)

#### 3. End-to-End Tests
- **Purpose**: Test complete user workflows
- **Location**: `src/__tests__/e2e/`
- **Scope**: Full application flow from user input to response
- **Environment**: Staging environment with real dependencies

#### 4. Performance Tests
- **Purpose**: Validate system performance under load
- **Location**: `src/__tests__/performance/`
- **Metrics**: Response times, memory usage, throughput
- **Thresholds**: Defined performance budgets

## Coverage Goals

### Target Coverage: 100%

We maintain 100% test coverage across all metrics:

- **Statements**: Every executable statement
- **Branches**: All conditional paths (if/else, switch, ternary)
- **Functions**: Every function definition
- **Lines**: Every line of code

### Coverage Configuration

```javascript
// jest.config.js
coverageThreshold: {
  global: {
    branches: 100,
    functions: 100,
    lines: 100,
    statements: 100
  }
}
```

### Coverage Reporting

- **HTML Report**: `coverage/index.html` - Detailed coverage visualization
- **LCOV**: `coverage/lcov.info` - CI/CD integration
- **JSON Summary**: `coverage/coverage-summary.json` - Programmatic access
- **Console Output**: Real-time coverage during test runs

## Testing Best Practices

### 1. Test Organization

#### Test File Naming
- Unit tests: `[ComponentName].test.ts`
- Integration tests: `[FeatureName]Integration.test.ts`
- E2E tests: `[JourneyName]E2E.test.ts`
- Performance tests: `PerformanceTestSuite.test.ts`

#### Test Structure
```typescript
describe('ComponentName', () => {
  describe('Feature Group', () => {
    beforeEach(() => {
      // Setup
    });

    it('should handle normal case', () => {
      // Test
    });

    it('should handle edge case', () => {
      // Test
    });
  });
});
```

### 2. Mocking Strategy

#### When to Mock
- **External APIs**: Always mock (OpenAI, Supabase)
- **File System**: Mock for unit tests
- **Database**: Mock for unit tests, use real DB for integration
- **Time/Date**: Mock for deterministic tests

#### Mock Examples
```typescript
// Service mocking
jest.mock('../../services/AIService');
const mockAIService = AIService as jest.MockedClass<typeof AIService>;

// Database mocking
jest.mock('../../storage/DatabaseService');
const mockDB = DatabaseService as jest.MockedClass<typeof DatabaseService>;

// Timer mocking
jest.useFakeTimers();
```

### 3. Test Data Management

#### Test Data Patterns
```typescript
// Factory functions for consistent test data
const createMockCharacter = (overrides = {}): Character => ({
  id: 'test-char-1',
  name: 'Test Character',
  age: 25,
  personality: {
    openness: 0.7,
    conscientiousness: 0.8,
    extraversion: 0.6,
    agreeableness: 0.9,
    neuroticism: 0.3
  },
  background: 'Test background',
  relationships: [],
  ...overrides
});

// Shared test constants
export const TEST_CHARACTER_ID = 'test-char-1';
export const TEST_USER_ID = 'test-user-1';
```

### 4. Asynchronous Testing

#### Promise-based Tests
```typescript
it('should handle async operations', async () => {
  const result = await service.asyncMethod();
  expect(result).toBeDefined();
});
```

#### Timeout Management
```typescript
// jest.config.js
testTimeout: 10000

// Individual test timeout
it('should complete within timeout', async () => {
  // Test logic
}, 5000);
```

### 5. Error Testing

#### Error Case Coverage
```typescript
it('should handle API errors gracefully', async () => {
  mockAPIService.generateResponse.mockRejectedValue(
    new Error('API unavailable')
  );

  await expect(service.processMessage(message))
    .rejects
    .toThrow('Failed to generate AI response');
});
```

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/ci.yml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18.x, 20.x]

    steps:
    - name: Checkout code
      uses: actions/checkout@v4

    - name: Setup Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v4
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Run type checking
      run: npm run typecheck

    - name: Run linting
      run: npm run lint

    - name: Run tests with coverage
      run: npm run test:coverage

    - name: Check coverage thresholds
      run: npm run test:coverage:check

    - name: Upload coverage reports
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage/lcov.info
```

### Quality Gates

#### Coverage Requirements
- **Minimum Coverage**: 95% (blocking threshold)
- **Target Coverage**: 100% (goal)
- **Coverage Failure**: Pipeline fails if below minimum

#### Performance Budgets
```typescript
// Performance thresholds
const PERFORMANCE_THRESHOLDS = {
  memoryRetrieval: 100,    // ms
  contextBuilding: 200,    // ms
  messageProcessing: 50,   // ms
  databaseOperation: 30    // ms
};
```

## Test Maintenance Procedures

### 1. Adding New Tests

#### For New Features
1. Identify test scenarios during design phase
2. Write tests before implementation (TDD approach)
3. Cover happy path, edge cases, and error conditions
4. Update coverage documentation

#### For Bug Fixes
1. Write test that reproduces the bug
2. Verify test fails with current code
3. Fix the bug
4. Verify test passes

### 2. Updating Existing Tests

#### When Refactoring Code
1. Run full test suite before refactoring
2. Refactor code incrementally
3. Update tests to match new interfaces
4. Run tests after each change
5. Maintain or improve coverage

#### When Changing Requirements
1. Review affected test cases
2. Update test expectations
3. Add new test cases for new requirements
4. Remove obsolete tests
5. Update documentation

### 3. Test Debugging

#### Common Issues
- **Flaky Tests**: Use deterministic data and proper cleanup
- **Timeout Issues**: Increase timeouts or optimize test code
- **Mock Issues**: Verify mock setup and teardown
- **Async Issues**: Use proper async/await patterns

#### Debugging Tools
```typescript
// Debug logging in tests
console.log('Debug info:', variable);

// Test-specific debugging
it.only('debug specific test', () => {
  // Debug logic
});

// Skip failing tests temporarily
it.skip('temporarily disabled', () => {
  // Test logic
});
```

### 4. Performance Monitoring

#### Regular Performance Checks
- Run performance tests weekly
- Monitor coverage trends
- Track test execution time
- Review failed tests daily

#### Performance Regression Detection
```typescript
// Performance regression test
it('should not regress performance', async () => {
  const startTime = Date.now();
  // Operation to test
  const endTime = Date.now();
  const duration = endTime - startTime;

  // Allow 10% performance degradation
  expect(duration).toBeLessThan(BASELINE_TIME * 1.1);
});
```

## Test Environment Setup

### Local Development

#### Environment Variables
```bash
# .env.test
NODE_ENV=test
DATABASE_URL=postgresql://test:test@localhost:5432/chatty_test
OPENAI_API_KEY=test_key
SUPABASE_URL=https://test.supabase.co
SUPABASE_ANON_KEY=test_key
```

#### Database Setup
```sql
-- test-database-setup.sql
CREATE DATABASE chatty_test;
-- Additional test data setup
```

### CI/CD Environment

#### Test Database
- Ephemeral database for each test run
- Clean state for every test
- No persistent data between runs

#### External Service Mocks
- OpenAI API: Mocked responses
- Supabase: Local test instance or mocks
- File system: In-memory file system

## Test Utilities

### Custom Matchers

```typescript
// src/__tests__/setup.ts
expect.extend({
  toBeValidCharacter(received) {
    // Custom validation logic
  }
});
```

### Test Helpers

```typescript
// src/__tests__/helpers/testHelpers.ts
export const waitForAsync = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

export const createTestUser = () => ({
  id: 'test-user',
  email: 'test@example.com',
  // ... other user properties
});

export const cleanupTestData = async () => {
  // Cleanup logic
};
```

## Coverage Analysis

### Understanding Coverage Reports

#### Coverage Types
- **Statements**: Executable statements executed
- **Branches**: Conditional branches taken
- **Functions**: Functions called
- **Lines**: Lines executed

#### Coverage Gaps
```typescript
// Example: Missing branch coverage
if (condition) {
  // Covered
} else {
  // Not covered - add test for false condition
}
```

### Improving Coverage

#### Common Patterns for 100% Coverage

1. **Error Paths**
```typescript
it('should handle errors', async () => {
  mockService.mockRejectedValue(new Error('Test error'));
  await expect(functionUnderTest()).rejects.toThrow('Test error');
});
```

2. **Edge Cases**
```typescript
it('should handle empty input', () => {
  expect(processInput('')).toBeDefined();
});

it('should handle null input', () => {
  expect(processInput(null)).toBeDefined();
});
```

3. **Boundary Conditions**
```typescript
it('should handle maximum length', () => {
  const maxLengthInput = 'a'.repeat(MAX_LENGTH);
  expect(processInput(maxLengthInput)).toBeDefined();
});
```

## Maintenance Checklist

### Daily Tasks
- [ ] Run full test suite
- [ ] Check coverage reports
- [ ] Review failed tests
- [ ] Update flaky tests

### Weekly Tasks
- [ ] Performance test run
- [ ] Coverage trend analysis
- [ ] Test documentation review
- [ ] Dependency updates

### Monthly Tasks
- [ ] Test strategy review
- [ ] Coverage goal assessment
- [ ] Test framework updates
- [ ] Team training on new patterns

## Troubleshooting

### Common Issues

#### Test Timeouts
```typescript
// Increase timeout for slow tests
it('slow test', async () => {
  // Test logic
}, 30000);
```

#### Memory Leaks in Tests
```typescript
// Proper cleanup
afterEach(async () => {
  await cleanupTestData();
  jest.clearAllMocks();
});
```

#### Race Conditions
```typescript
// Use proper async patterns
it('should handle concurrent operations', async () => {
  const promises = [
    service.operation1(),
    service.operation2()
  ];
  await Promise.all(promises);
});
```

## Conclusion

This testing strategy ensures the Chatty character system maintains high quality, performance, and reliability. The 100% coverage goal, combined with comprehensive integration and performance testing, provides confidence in code changes and system stability.

For questions about testing practices or to contribute improvements to the testing infrastructure, please refer to the development team or create an issue in the project repository.