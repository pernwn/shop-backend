import { createClient } from '@supabase/supabase-js';
import { env } from '../env.js';

// User token (often anon key) RLS
export function createUserClient(accessToken) {
    return createClient(env.supabaseUrl, env.supabaseAnonKey, {
        global: {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        },
    });
}

// Service role key - bypass RLS, be careful with usage
export const adminClient = createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey
);
