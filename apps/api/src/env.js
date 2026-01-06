import "dotenv/config";

export const env = {
    port: process.env.PORT ?? 3001,
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
};

// mini “fail fast”
for (const [k, v] of Object.entries(env)) {
    if (!v) throw new Error(`Missing env var: ${k}`);
}