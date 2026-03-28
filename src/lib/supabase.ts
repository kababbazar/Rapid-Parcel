import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key is missing. Please check your environment variables.');
}

let supabaseInstance: any;

try {
  if (supabaseUrl && supabaseAnonKey) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: (input: any, init?: any) => fetch(input, init),
      },
    });
  } else {
    throw new Error('Missing Supabase configuration');
  }
} catch (error) {
  console.error('Failed to initialize Supabase client:', error);
  // Create a mock client that returns errors for all calls
  const mockResult = { data: [], error: new Error('Supabase not configured') };
  const createChainableMock = (): any => {
    const p = Promise.resolve(mockResult);
    const handler: ProxyHandler<any> = {
      get: (target, prop) => {
        if (prop === 'then') return p.then.bind(p);
        if (prop === 'catch') return p.catch.bind(p);
        if (prop === 'finally') return p.finally.bind(p);
        return () => new Proxy(() => {}, handler);
      },
      apply: (target, thisArg, argumentsList) => {
        return new Proxy(() => {}, handler);
      }
    };
    return new Proxy(() => {}, handler);
  };

  supabaseInstance = {
    from: () => createChainableMock(),
    auth: createChainableMock(),
    storage: createChainableMock(),
  };
}

export const supabase = supabaseInstance;
