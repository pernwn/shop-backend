import { createUserClient } from "../supabase/client.js";

export async function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Missing bearer token" });

    const supabase = createUserClient(token);
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) return res.status(401).json({ error: "Invalid token" });

    req.supabase = supabase; // RLS client
    req.user = data.user;
    next();
}