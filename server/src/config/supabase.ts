import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Supabase configuration
export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

// Get Supabase configuration from environment variables
export const getSupabaseConfig = (): SupabaseConfig => {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || url.trim() === '' || anonKey.trim() === '') {
    throw new Error('Supabase configuration missing. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.');
  }

  return {
    url,
    anonKey,
    serviceRoleKey
  };
};

// Create Supabase client
export const createSupabaseClient = (config?: SupabaseConfig): SupabaseClient => {
  const supabaseConfig = config || getSupabaseConfig();

  return createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });
};

// Create Supabase admin client (for server-side operations)
export const createSupabaseAdminClient = (config?: SupabaseConfig): SupabaseClient => {
  const supabaseConfig = config || getSupabaseConfig();

  if (!supabaseConfig.serviceRoleKey || supabaseConfig.serviceRoleKey.trim() === '') {
    throw new Error('Service role key required for admin operations');
  }

  return createClient(supabaseConfig.url, supabaseConfig.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
};

// Default client instance
export const supabase = createSupabaseClient();