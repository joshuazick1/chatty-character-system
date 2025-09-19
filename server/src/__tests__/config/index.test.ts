import { getConfig, validateConfig, printConfigSummary } from '../../config';

// Mock console methods
let mockConsoleLog: jest.SpyInstance;
let mockConsoleError: jest.SpyInstance;
let mockConsoleWarn: jest.SpyInstance;

describe('Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment variables before each test
    process.env = { ...originalEnv };

    // Set up console mocks
    mockConsoleLog = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockConsoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore console methods
    mockConsoleLog.mockRestore();
    mockConsoleError.mockRestore();
    mockConsoleWarn.mockRestore();
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('getConfig', () => {
    it('should return default configuration when no environment variables are set', () => {
      // Clear all relevant environment variables
      delete process.env.PORT;
      delete process.env.NODE_ENV;
      delete process.env.DATABASE_TYPE;
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;
      delete process.env.DATABASE_FILE_PATH;
      delete process.env.JWT_SECRET;
      delete process.env.JWT_EXPIRES_IN;
      delete process.env.BCRYPT_ROUNDS;
      delete process.env.AI_PROVIDER;
      delete process.env.AI_API_KEY;
      delete process.env.AI_MODEL;
      delete process.env.AI_MAX_TOKENS;
      delete process.env.AI_TEMPERATURE;
      delete process.env.DISABLE_PROFANITY_FILTER;
      delete process.env.MAX_MESSAGE_LENGTH;
      delete process.env.MIN_MESSAGE_LENGTH;
      delete process.env.DISABLE_SPAM_DETECTION;
      delete process.env.DISABLE_HTML_SANITIZATION;

      const config = getConfig();

      expect(config).toBeDefined();
      expect(config.port).toBe(3000);
      expect(config.environment).toBe('development');
      expect(config.database.type).toBe('memory');
      expect(config.auth.jwtSecret).toBe('your-super-secret-jwt-key-change-in-production');
      expect(config.auth.jwtExpiresIn).toBe('7d');
      expect(config.auth.bcryptRounds).toBe(12);
      expect(config.ai.provider).toBe('local');
      expect(config.ai.apiKey).toBe('dummy-key');
      expect(config.ai.model).toBe('gpt-4');
      expect(config.ai.maxTokens).toBe(2000);
      expect(config.ai.temperature).toBe(0.7);
      expect(config.messageProcessing.profanityFilterEnabled).toBe(true);
      expect(config.messageProcessing.maxMessageLength).toBe(2000);
      expect(config.messageProcessing.minMessageLength).toBe(1);
      expect(config.messageProcessing.spamDetectionEnabled).toBe(true);
      expect(config.messageProcessing.htmlSanitizationEnabled).toBe(true);
    });

    it('should load configuration from environment variables', () => {
      process.env.PORT = '8080';
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_TYPE = 'supabase';
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.JWT_SECRET = 'custom-jwt-secret';
      process.env.JWT_EXPIRES_IN = '24h';
      process.env.BCRYPT_ROUNDS = '10';
      process.env.AI_PROVIDER = 'openai';
      process.env.AI_API_KEY = 'test-api-key';
      process.env.AI_MODEL = 'gpt-3.5-turbo';
      process.env.AI_MAX_TOKENS = '1000';
      process.env.AI_TEMPERATURE = '0.5';
      process.env.DISABLE_PROFANITY_FILTER = 'true';
      process.env.MAX_MESSAGE_LENGTH = '5000';
      process.env.MIN_MESSAGE_LENGTH = '5';
      process.env.DISABLE_SPAM_DETECTION = 'true';
      process.env.DISABLE_HTML_SANITIZATION = 'true';

      const config = getConfig();

      expect(config.port).toBe(8080);
      expect(config.environment).toBe('production');
      expect(config.database.type).toBe('supabase');
      expect(config.database.supabaseUrl).toBe('https://test.supabase.co');
      expect(config.database.supabaseKey).toBe('test-anon-key');
      expect(config.auth.jwtSecret).toBe('custom-jwt-secret');
      expect(config.auth.jwtExpiresIn).toBe('24h');
      expect(config.auth.bcryptRounds).toBe(10);
      expect(config.ai.provider).toBe('openai');
      expect(config.ai.apiKey).toBe('test-api-key');
      expect(config.ai.model).toBe('gpt-3.5-turbo');
      expect(config.ai.maxTokens).toBe(1000);
      expect(config.ai.temperature).toBe(0.5);
      expect(config.messageProcessing.profanityFilterEnabled).toBe(false);
      expect(config.messageProcessing.maxMessageLength).toBe(5000);
      expect(config.messageProcessing.minMessageLength).toBe(5);
      expect(config.messageProcessing.spamDetectionEnabled).toBe(false);
      expect(config.messageProcessing.htmlSanitizationEnabled).toBe(false);
    });

    it('should handle invalid port values gracefully', () => {
      process.env.PORT = 'invalid';
      const config = getConfig();
      expect(config.port).toBeNaN(); // parseInt with invalid value returns NaN
    });

    it('should handle invalid numeric values gracefully', () => {
      process.env.BCRYPT_ROUNDS = 'invalid';
      process.env.AI_MAX_TOKENS = 'invalid';
      process.env.AI_TEMPERATURE = 'invalid';
      process.env.MAX_MESSAGE_LENGTH = 'invalid';
      process.env.MIN_MESSAGE_LENGTH = 'invalid';

      const config = getConfig();

      expect(config.auth.bcryptRounds).toBeNaN(); // parseInt with invalid value returns NaN
      expect(config.ai.maxTokens).toBeNaN(); // parseInt with invalid value returns NaN
      expect(config.ai.temperature).toBeNaN(); // parseFloat with invalid value returns NaN
      expect(config.messageProcessing.maxMessageLength).toBeNaN(); // parseInt with invalid value returns NaN
      expect(config.messageProcessing.minMessageLength).toBeNaN(); // parseInt with invalid value returns NaN
    });

    it('should handle empty string environment variables', () => {
      process.env.PORT = '';
      process.env.BCRYPT_ROUNDS = '';
      process.env.AI_MAX_TOKENS = '';
      process.env.AI_TEMPERATURE = '';
      process.env.MAX_MESSAGE_LENGTH = '';
      process.env.MIN_MESSAGE_LENGTH = '';

      const config = getConfig();

      expect(config.port).toBe(3000); // default fallback
      expect(config.auth.bcryptRounds).toBe(12); // default fallback
      expect(config.ai.maxTokens).toBe(2000); // default fallback
      expect(config.ai.temperature).toBe(0.7); // default fallback
      expect(config.messageProcessing.maxMessageLength).toBe(2000); // default fallback
      expect(config.messageProcessing.minMessageLength).toBe(1); // default fallback
    });

    it('should handle undefined environment variables', () => {
      delete process.env.PORT;
      delete process.env.BCRYPT_ROUNDS;
      delete process.env.AI_MAX_TOKENS;
      delete process.env.AI_TEMPERATURE;
      delete process.env.MAX_MESSAGE_LENGTH;
      delete process.env.MIN_MESSAGE_LENGTH;

      const config = getConfig();

      expect(config.port).toBe(3000); // default
      expect(config.auth.bcryptRounds).toBe(12); // default
      expect(config.ai.maxTokens).toBe(2000); // default
      expect(config.ai.temperature).toBe(0.7); // default
      expect(config.messageProcessing.maxMessageLength).toBe(2000); // default
      expect(config.messageProcessing.minMessageLength).toBe(1); // default
    });

    it('should handle whitespace in numeric environment variables', () => {
      process.env.PORT = '  8080  ';
      process.env.BCRYPT_ROUNDS = ' 10 ';
      process.env.AI_MAX_TOKENS = ' 1500 ';
      process.env.AI_TEMPERATURE = ' 0.8 ';
      process.env.MAX_MESSAGE_LENGTH = ' 3000 ';
      process.env.MIN_MESSAGE_LENGTH = ' 5 ';

      const config = getConfig();

      expect(config.port).toBe(8080); // parseInt trims whitespace
      expect(config.auth.bcryptRounds).toBe(10);
      expect(config.ai.maxTokens).toBe(1500);
      expect(config.ai.temperature).toBe(0.8);
      expect(config.messageProcessing.maxMessageLength).toBe(3000);
      expect(config.messageProcessing.minMessageLength).toBe(5);
    });

    it('should handle different database types', () => {
      // Test memory database
      process.env.DATABASE_TYPE = 'memory';
      let config = getConfig();
      expect(config.database.type).toBe('memory');

      // Test file database
      process.env.DATABASE_TYPE = 'file';
      config = getConfig();
      expect(config.database.type).toBe('file');

      // Test supabase database
      process.env.DATABASE_TYPE = 'supabase';
      config = getConfig();
      expect(config.database.type).toBe('supabase');
    });

    it('should handle different AI providers', () => {
      // Test OpenAI
      process.env.AI_PROVIDER = 'openai';
      let config = getConfig();
      expect(config.ai.provider).toBe('openai');

      // Test Anthropic
      process.env.AI_PROVIDER = 'anthropic';
      config = getConfig();
      expect(config.ai.provider).toBe('anthropic');

      // Test local
      process.env.AI_PROVIDER = 'local';
      config = getConfig();
      expect(config.ai.provider).toBe('local');
    });

    it('should handle different environments', () => {
      // Test development
      process.env.NODE_ENV = 'development';
      let config = getConfig();
      expect(config.environment).toBe('development');

      // Test production
      process.env.NODE_ENV = 'production';
      config = getConfig();
      expect(config.environment).toBe('production');

      // Test test
      process.env.NODE_ENV = 'test';
      config = getConfig();
      expect(config.environment).toBe('test');
    });

    it('should handle file database configuration', () => {
      process.env.DATABASE_TYPE = 'file';
      process.env.DATABASE_FILE_PATH = '/custom/path/database.db';

      const config = getConfig();

      expect(config.database.type).toBe('file');
      expect(config.database.filePath).toBe('/custom/path/database.db');
    });

    it('should handle supabase database configuration', () => {
      process.env.DATABASE_TYPE = 'supabase';
      process.env.SUPABASE_URL = 'https://custom.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'custom-anon-key';

      const config = getConfig();

      expect(config.database.type).toBe('supabase');
      expect(config.database.supabaseUrl).toBe('https://custom.supabase.co');
      expect(config.database.supabaseKey).toBe('custom-anon-key');
    });
  });

  describe('validateConfig', () => {
    it('should pass validation with default configuration', () => {
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;
      delete process.env.AI_API_KEY;

      expect(() => validateConfig()).not.toThrow();
    });

    it('should pass validation for local AI provider without API key', () => {
      process.env.AI_PROVIDER = 'local';
      delete process.env.AI_API_KEY;

      expect(() => validateConfig()).not.toThrow();
    });

    it('should fail validation when Supabase is selected but URL is missing', () => {
      process.env.DATABASE_TYPE = 'supabase';
      delete process.env.SUPABASE_URL;
      process.env.SUPABASE_ANON_KEY = 'test-key';

      expect(() => validateConfig()).toThrow('Configuration validation failed');
      expect(() => validateConfig()).toThrow('SUPABASE_URL is required when using Supabase');
    });

    it('should fail validation when Supabase is selected but key is missing', () => {
      process.env.DATABASE_TYPE = 'supabase';
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      delete process.env.SUPABASE_ANON_KEY;

      expect(() => validateConfig()).toThrow('Configuration validation failed');
      expect(() => validateConfig()).toThrow('SUPABASE_ANON_KEY is required when using Supabase');
    });

    it('should fail validation when OpenAI is selected but API key is missing', () => {
      process.env.AI_PROVIDER = 'openai';
      delete process.env.AI_API_KEY;

      expect(() => validateConfig()).toThrow('Configuration validation failed');
      expect(() => validateConfig()).toThrow('OPENAI_API_KEY is required when using openai');
    });

    it('should fail validation when Anthropic is selected but API key is missing', () => {
      process.env.AI_PROVIDER = 'anthropic';
      delete process.env.AI_API_KEY;

      expect(() => validateConfig()).toThrow('Configuration validation failed');
      expect(() => validateConfig()).toThrow('ANTHROPIC_API_KEY is required when using anthropic');
    });

    it('should pass validation when OpenAI is selected and API key is provided', () => {
      process.env.AI_PROVIDER = 'openai';
      process.env.AI_API_KEY = 'test-key';

      expect(() => validateConfig()).not.toThrow();
    });

    it('should pass validation when Anthropic is selected and API key is provided', () => {
      process.env.AI_PROVIDER = 'anthropic';
      process.env.AI_API_KEY = 'test-key';

      expect(() => validateConfig()).not.toThrow();
    });

    it('should handle multiple validation errors', () => {
      process.env.DATABASE_TYPE = 'supabase';
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;
      process.env.AI_PROVIDER = 'openai';
      delete process.env.AI_API_KEY;

      expect(() => validateConfig()).toThrow('Configuration validation failed');
      try {
        validateConfig();
      } catch (e: any) {
        expect(e.message).toContain('SUPABASE_URL is required when using Supabase');
        expect(e.message).toContain('SUPABASE_ANON_KEY is required when using Supabase');
        expect(e.message).toContain('OPENAI_API_KEY is required when using openai');
      }
    });
  });

  describe('printConfigSummary', () => {
    it('should print configuration summary for development environment', () => {
      mockConsoleLog.mockClear();
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_TYPE = 'memory';
      process.env.AI_PROVIDER = 'local';

      printConfigSummary();

      expect(mockConsoleLog).toHaveBeenCalledWith('🔧 Configuration Summary:');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Environment: test');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Port: 3001');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Database: memory');
      expect(mockConsoleLog).toHaveBeenCalledWith('   AI Provider: local (test-model)');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Profanity Filter: ✅ Enabled');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Message Length: 1-2000 chars');
    });

    it('should print configuration summary for production environment with Supabase', () => {
      mockConsoleLog.mockClear();
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_TYPE = 'supabase';
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-key';
      process.env.AI_PROVIDER = 'openai';
      process.env.AI_API_KEY = 'test-api-key';

      printConfigSummary();

      expect(mockConsoleLog).toHaveBeenCalledWith('🔧 Configuration Summary:');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Environment: production');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Database: supabase');
      expect(mockConsoleLog).toHaveBeenCalledWith('   AI Provider: openai (test-model)');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Supabase URL: ✅ Set');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Supabase Key: ✅ Set');
      expect(mockConsoleLog).toHaveBeenCalledWith('   AI API Key: ✅ Set');
    });

    it('should print configuration summary with missing values', () => {
      mockConsoleLog.mockClear();
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_TYPE = 'supabase';
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;
      process.env.AI_PROVIDER = 'openai';
      process.env.AI_API_KEY = undefined; // Undefined to simulate missing key

      printConfigSummary();

      expect(mockConsoleLog).toHaveBeenCalledWith('🔧 Configuration Summary:');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Environment: production');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Database: supabase');
      expect(mockConsoleLog).toHaveBeenCalledWith('   AI Provider: openai (test-model)');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Supabase URL: ❌ Missing');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Supabase Key: ❌ Missing');
      expect(mockConsoleLog).toHaveBeenCalledWith('   AI API Key: ✅ Set');
    });

    it('should handle disabled features', () => {
      mockConsoleLog.mockClear();
      process.env.DISABLE_PROFANITY_FILTER = 'true';
      process.env.DISABLE_SPAM_DETECTION = 'true';
      process.env.DISABLE_HTML_SANITIZATION = 'true';

      printConfigSummary();

      expect(mockConsoleLog).toHaveBeenCalledWith('   Profanity Filter: ❌ Disabled');
    });

    it('should handle custom port and message length settings', () => {
      mockConsoleLog.mockClear();
      process.env.PORT = '8080';
      process.env.MAX_MESSAGE_LENGTH = '5000';
      process.env.MIN_MESSAGE_LENGTH = '10';

      printConfigSummary();

      expect(mockConsoleLog).toHaveBeenCalledWith('   Port: 8080');
      expect(mockConsoleLog).toHaveBeenCalledWith('   Message Length: 10-5000 chars');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle extremely large numeric values', () => {
      process.env.PORT = '999999';
      process.env.BCRYPT_ROUNDS = '100';
      process.env.AI_MAX_TOKENS = '1000000';
      process.env.MAX_MESSAGE_LENGTH = '100000';

      const config = getConfig();

      expect(config.port).toBe(999999);
      expect(config.auth.bcryptRounds).toBe(100);
      expect(config.ai.maxTokens).toBe(1000000);
      expect(config.messageProcessing.maxMessageLength).toBe(100000);
    });

    it('should handle zero values', () => {
      process.env.PORT = '0';
      process.env.BCRYPT_ROUNDS = '0';
      process.env.AI_MAX_TOKENS = '0';
      process.env.AI_TEMPERATURE = '0';
      process.env.MAX_MESSAGE_LENGTH = '0';
      process.env.MIN_MESSAGE_LENGTH = '0';

      const config = getConfig();

      expect(config.port).toBe(0);
      expect(config.auth.bcryptRounds).toBe(0);
      expect(config.ai.maxTokens).toBe(0);
      expect(config.ai.temperature).toBe(0);
      expect(config.messageProcessing.maxMessageLength).toBe(0);
      expect(config.messageProcessing.minMessageLength).toBe(0);
    });

    it('should handle negative values', () => {
      process.env.PORT = '-1';
      process.env.BCRYPT_ROUNDS = '-5';
      process.env.AI_MAX_TOKENS = '-100';
      process.env.AI_TEMPERATURE = '-0.5';
      process.env.MAX_MESSAGE_LENGTH = '-500';
      process.env.MIN_MESSAGE_LENGTH = '-10';

      const config = getConfig();

      expect(config.port).toBe(-1);
      expect(config.auth.bcryptRounds).toBe(-5);
      expect(config.ai.maxTokens).toBe(-100);
      expect(config.ai.temperature).toBe(-0.5);
      expect(config.messageProcessing.maxMessageLength).toBe(-500);
      expect(config.messageProcessing.minMessageLength).toBe(-10);
    });

    it('should handle special characters in string values', () => {
      process.env.JWT_SECRET = 'special!@#$%^&*()_+{}|:<>?[]\\;\'",./';
      process.env.AI_API_KEY = 'key-with-特殊-characters-🚀';
      process.env.DATABASE_FILE_PATH = '/path/with spaces/and-特殊-chars.db';
      process.env.SUPABASE_URL = 'https://test-特殊.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'key-with-特殊-chars!@#';

      const config = getConfig();

      expect(config.auth.jwtSecret).toBe('special!@#$%^&*()_+{}|:<>?[]\\;\'",./');
      expect(config.ai.apiKey).toBe('key-with-特殊-characters-🚀');
      expect(config.database.filePath).toBe('/path/with spaces/and-特殊-chars.db');
      expect(config.database.supabaseUrl).toBe('https://test-特殊.supabase.co');
      expect(config.database.supabaseKey).toBe('key-with-特殊-chars!@#');
    });

    it('should handle very long string values', () => {
      const longString = 'a'.repeat(10000);
      process.env.JWT_SECRET = longString;
      process.env.AI_API_KEY = longString;

      const config = getConfig();

      expect(config.auth.jwtSecret).toBe(longString);
      expect(config.ai.apiKey).toBe(longString);
    });

    it('should handle whitespace in string environment variables', () => {
      process.env.AI_MODEL = ' gpt-4 ';
      process.env.JWT_SECRET = '  secret  ';
      process.env.DATABASE_FILE_PATH = ' /path/to/db ';

      const config = getConfig();

      expect(config.ai.model).toBe(' gpt-4 '); // string values preserve whitespace
      expect(config.auth.jwtSecret).toBe('  secret  '); // string values preserve whitespace
      expect(config.database.filePath).toBe(' /path/to/db '); // string values preserve whitespace
    });

    it('should handle case sensitivity in environment variables', () => {
      process.env.NODE_ENV = 'PRODUCTION';
      process.env.DATABASE_TYPE = 'SUPABASE';
      process.env.AI_PROVIDER = 'OPENAI';

      const config = getConfig();

      expect(config.environment).toBe('PRODUCTION');
      expect(config.database.type).toBe('SUPABASE');
      expect(config.ai.provider).toBe('OPENAI');
    });
  });
});