import { Router } from "express";
import { adminClient } from "../../supabase/client.js";
import crypto from "crypto";

export const sessionRouter = Router();

// Guest sessionId
sessionRouter.post("/start", async (req, res) => {
    const guestName = req.body?.guestName?.trim() || "Gæst";
    const sessionId = crypto.randomUUID();

    const { data, error } = await adminClient
        .from("chat_session")
        .insert({
            id: sessionId,
            guest_name: guestName,
        })
        .select("id, guest_name, preferences, created_at")
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json({
        sessionId: data.id,
        guestName: data.guest_name,
        preferences: data.preferences,
    });
})

// POST /user-session
sessionRouter.post("/user-session", async (req, res) => {
    const sessionId = req.header("x-session-id");
    const { userId } = req.body?.userId; //TODO -  Later from auth token

    if (!sessionId || !userId) {
        return res.status(400).json({ error: "Missing sessionId or userId" });
    }

    const { error } = await adminClient
        .from("chat_session")
        .update({ user_id: userId })
        .eq("id", sessionId);

    if (error) return res.status(500).json({ error: error.message });
    res.status(200).json({ message: "User session linked successfully", ok: true });
});

// GET /session/me
sessionRouter.get("/me", async (req, res) => {
    const sessionId = req.header("X-Session-Id");
    if (!sessionId) return res.status(401).json({ error: "Missing x-session-id header" });

    const { data, error } = await adminClient
        .from("chat_session")
        .select("id, guest_name, preferences, created_at, last_seen_at")
        .eq("id", sessionId)
        .single();

    if (error) return res.status(404).json({ error: "Session not found" });

    await adminClient
        .from("chat_session")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", sessionId);

    res.json(data);
});

// PATCH /session/preferences
sessionRouter.patch("/preferences", async (req, res) => {
    const sessionId = req.header("x-session-id");
    if (!sessionId) return res.status(500).json({ error: "Missing x-session-id header" });

    const preferences = req.body;
    if (!preferences || typeof preferences !== "object") {
        return res.status(400).json({ error: "Preferences must be an object" });
    }

    const { data, error } = await adminClient
        .from("chat_session")
        .update({ preferences })
        .eq("id", sessionId)
        .select("preferences")
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json({ preferences: data.preferences });
});   