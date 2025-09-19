import { getSupabaseConfig, createSupabaseClient, createSupabaseAdminClient, SupabaseConfig } from '../../config/supabase';

// Mock Supabase client
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn()
}));

const mockCreateClient = require('@supabase/supabase-js').createClient;

describe('Supabase Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment variables before each test
    process.env = { ...originalEnv };
    mockCreateClient.mockClear();
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('getSupabaseConfig', () => {
    it('should return configuration when environment variables are set', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

      const config = getSupabaseConfig();

      expect(config).toEqual({
        url: 'https://test.supabase.co',
        anonKey: 'test-anon-key',
        serviceRoleKey: 'test-service-role-key'
      });
    });

    it('should return configuration without service role key', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      const config = getSupabaseConfig();

      expect(config).toEqual({
        url: 'https://test.supabase.co',
        anonKey: 'test-anon-key',
        serviceRoleKey: undefined
      });
    });

    it('should throw error when SUPABASE_URL is missing', () => {
      delete process.env.SUPABASE_URL;
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
      expect(() => getSupabaseConfig()).toThrow('SUPABASE_URL and SUPABASE_ANON_KEY environment variables');
    });

    it('should throw error when SUPABASE_ANON_KEY is missing', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      delete process.env.SUPABASE_ANON_KEY;

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
      expect(() => getSupabaseConfig()).toThrow('SUPABASE_URL and SUPABASE_ANON_KEY environment variables');
    });

    it('should throw error when both SUPABASE_URL and SUPABASE_ANON_KEY are missing', () => {
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
      expect(() => getSupabaseConfig()).toThrow('SUPABASE_URL and SUPABASE_ANON_KEY environment variables');
    });

    it('should handle empty string values', () => {
      process.env.SUPABASE_URL = '';
      process.env.SUPABASE_ANON_KEY = '';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
    });

    it('should handle whitespace-only values', () => {
      process.env.SUPABASE_URL = '   ';
      process.env.SUPABASE_ANON_KEY = '   ';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
    });

    it('should handle empty string values', () => {
      process.env.SUPABASE_URL = '';
      process.env.SUPABASE_ANON_KEY = '';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
    });
  });

  describe('createSupabaseClient', () => {
    const mockClient = { test: 'client' };

    beforeEach(() => {
      mockCreateClient.mockReturnValue(mockClient);
    });

    it('should create client with environment configuration', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';

      const client = createSupabaseClient();

      expect(mockCreateClient).toHaveBeenCalledWith('https://test.supabase.co', 'test-anon-key', {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });
      expect(client).toBe(mockClient);
    });

    it('should create client with provided configuration', () => {
      const customConfig: SupabaseConfig = {
        url: 'https://custom.supabase.co',
        anonKey: 'custom-anon-key',
        serviceRoleKey: 'custom-service-role-key'
      };

      const client = createSupabaseClient(customConfig);

      expect(mockCreateClient).toHaveBeenCalledWith('https://custom.supabase.co', 'custom-anon-key', {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });
      expect(client).toBe(mockClient);
    });

    it('should handle configuration without service role key', () => {
      const customConfig: SupabaseConfig = {
        url: 'https://custom.supabase.co',
        anonKey: 'custom-anon-key'
      };

      const client = createSupabaseClient(customConfig);

      expect(mockCreateClient).toHaveBeenCalledWith('https://custom.supabase.co', 'custom-anon-key', {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });
    });

    it('should throw error when environment configuration is missing', () => {
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;

      expect(() => createSupabaseClient()).toThrow('Supabase configuration missing');
    });

    it('should handle special characters in configuration values', () => {
      process.env.SUPABASE_URL = 'https://test-特殊.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'key-with-特殊-chars!@#';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'admin-key-with-特殊-chars!@#$';

      const client = createSupabaseClient();
      const adminClient = createSupabaseAdminClient();

      expect(mockCreateClient).toHaveBeenCalledWith('https://test-特殊.supabase.co', 'key-with-特殊-chars!@#', {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });

      expect(mockCreateClient).toHaveBeenCalledWith('https://test-特殊.supabase.co', 'admin-key-with-特殊-chars!@#$', {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    });

    it('should handle very long configuration values', () => {
      const longUrl = 'https://' + 'a'.repeat(1000) + '.supabase.co';
      const longKey = 'b'.repeat(2000);

      process.env.SUPABASE_URL = longUrl;
      process.env.SUPABASE_ANON_KEY = longKey;

      const client = createSupabaseClient();

      expect(mockCreateClient).toHaveBeenCalledWith(longUrl, longKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });
    });

    it('should handle very long service role key', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      const longServiceKey = 'c'.repeat(3000);
      process.env.SUPABASE_SERVICE_ROLE_KEY = longServiceKey;

      const client = createSupabaseAdminClient();

      expect(mockCreateClient).toHaveBeenCalledWith('https://test.supabase.co', longServiceKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    });
  });

  describe('createSupabaseAdminClient', () => {
    const mockClient = { test: 'admin-client' };

    beforeEach(() => {
      mockCreateClient.mockReturnValue(mockClient);
    });

    it('should create admin client with service role key', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

      const client = createSupabaseAdminClient();

      expect(mockCreateClient).toHaveBeenCalledWith('https://test.supabase.co', 'test-service-role-key', {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
      expect(client).toBe(mockClient);
    });

    it('should create admin client with provided configuration', () => {
      const customConfig: SupabaseConfig = {
        url: 'https://custom.supabase.co',
        anonKey: 'custom-anon-key',
        serviceRoleKey: 'custom-service-role-key'
      };

      const client = createSupabaseAdminClient(customConfig);

      expect(mockCreateClient).toHaveBeenCalledWith('https://custom.supabase.co', 'custom-service-role-key', {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    });

    it('should throw error when service role key is missing from environment', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      expect(() => createSupabaseAdminClient()).toThrow('Service role key required for admin operations');
    });

    it('should throw error when service role key is missing from provided config', () => {
      const customConfig: SupabaseConfig = {
        url: 'https://custom.supabase.co',
        anonKey: 'custom-anon-key'
      };

      expect(() => createSupabaseAdminClient(customConfig)).toThrow('Service role key required for admin operations');
    });

    it('should throw error when service role key is empty', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '';

      expect(() => createSupabaseAdminClient()).toThrow('Service role key required for admin operations');
    });

    it('should throw error when service role key is whitespace', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '   ';

      expect(() => createSupabaseAdminClient()).toThrow('Service role key required for admin operations');
    });

    it('should throw error when service role key is empty', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '';

      expect(() => createSupabaseAdminClient()).toThrow('Service role key required for admin operations');
    });

    it('should handle undefined service role key in provided config', () => {
      const customConfig: SupabaseConfig = {
        url: 'https://custom.supabase.co',
        anonKey: 'custom-anon-key',
        serviceRoleKey: undefined
      };

      expect(() => createSupabaseAdminClient(customConfig)).toThrow('Service role key required for admin operations');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle createClient throwing an error', () => {
      mockCreateClient.mockImplementation(() => {
        throw new Error('Supabase client creation failed');
      });

      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';

      expect(() => createSupabaseClient()).toThrow('Supabase client creation failed');
    });

    it('should handle malformed URLs', () => {
      process.env.SUPABASE_URL = 'not-a-valid-url';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';

      // Should not throw during config creation, but client creation might fail
      const config = getSupabaseConfig();
      expect(config.url).toBe('not-a-valid-url');
    });

    it('should handle URLs with special characters', () => {
      process.env.SUPABASE_URL = 'https://test-特殊.supabase.co/path?query=value';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';

      const config = getSupabaseConfig();
      expect(config.url).toBe('https://test-特殊.supabase.co/path?query=value');
    });

    it('should handle very short keys', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'x';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'y';

      const config = getSupabaseConfig();
      expect(config.anonKey).toBe('x');
      expect(config.serviceRoleKey).toBe('y');
    });

    it('should handle keys with only numbers', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = '123456789';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '987654321';

      const config = getSupabaseConfig();
      expect(config.anonKey).toBe('123456789');
      expect(config.serviceRoleKey).toBe('987654321');
    });

    it('should handle keys with only special characters', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = '!@#$%^&*()';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '!@#$%^&*()_admin';

      const config = getSupabaseConfig();
      expect(config.anonKey).toBe('!@#$%^&*()');
      expect(config.serviceRoleKey).toBe('!@#$%^&*()_admin');
    });



    it('should handle configuration with undefined values', () => {
      process.env.SUPABASE_URL = undefined as any;
      process.env.SUPABASE_ANON_KEY = 'test-key';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
    });

    it('should handle configuration with undefined values', () => {
      process.env.SUPABASE_URL = undefined as any;
      process.env.SUPABASE_ANON_KEY = 'test-key';

      expect(() => getSupabaseConfig()).toThrow('Supabase configuration missing');
    });
  });

  describe('Configuration Object Structure', () => {
    it('should return properly typed configuration object', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

      const config = getSupabaseConfig();

      expect(typeof config).toBe('object');
      expect(typeof config.url).toBe('string');
      expect(typeof config.anonKey).toBe('string');
      expect(config.serviceRoleKey).toBeDefined();
      expect(typeof config.serviceRoleKey).toBe('string');
    });

    it('should handle optional service role key', () => {
      process.env.SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_ANON_KEY = 'test-anon-key';
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      const config = getSupabaseConfig();

      expect(config.serviceRoleKey).toBeUndefined();
    });
  });
});