import { Router } from 'express';
import { adminClient } from "../../supabase/client.js";

export const chatRouter = Router();

chatRouter.post("/thread", async (req, res) => {
    const sessionId = req.header("x-session-id");
    if (!sessionId) return res.status(401).json({ error: "Missing x-session-id header" });

    // Title is defined by the system = "Chatbot"
    const { data, error } = await adminClient
        .from("chat_thread")
        .insert({
            session_id: sessionId,
        })
        .select("id, session_id, title, created_at")
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json(data);
})

// POST /:threadId/messages
chatRouter.post("/:threadId/messages", async (req, res) => {
    const sessionId = req.header("x-session-id");
    const { threadId } = req.params;
    const { content } = req.body ?? {};

    if (!sessionId) return res.status(401).json({ error: "Missing x-session-id header" });
    if (!content) return res.status(400).json({ error: "Missing content in body" });

    // verify thread belongs to session
    const { data: thread } = await adminClient
        .from("chat_thread")
        .select("id, session_id")
        .eq("id", threadId)
        .single();

    if (!thread || thread.session_id !== sessionId) {
        return res.status(403).json({ error: "Thread does not belong to session" });
    }

    // Save user message
    const { data: userMsg } = await adminClient
        .from("chat_messages")
        .insert({
            thread_id: threadId,
            type: "user",
            content,
        })
        .select()
        .single();
    
    // Temporary auto-response from bot
    const assistantText =
        "Tak for din besked! Dette er et automatisk svar fra chatbotten. Vi vender tilbage til dig snarest muligt.";
    
    await adminClient
        .from("chat_messages")
        .insert({
            thread_id: threadId,
            type: "assistant",
            content: assistantText,
        })
    
    res.status(201).json({ userMsg });
})

// GET /:threadId
chatRouter.get("/:threadId", async (req, res) => { 
    const sessionId = req.header("x-session-id");
    const { threadId } = req.params;

    if (!sessionId) return res.status(401).json({ error: "Missing x-session-id header" });

    // verify thread belongs to session
    const { data: thread } = await adminClient
        .from("chat_thread")
        .select("id, session_id, title")
        .eq("id", threadId)
        .single();
    if (!thread || thread.session_id !== sessionId) {
        return res.status(403).json({ error: "Thread does not belong to session" });
    }

    // fetch messages
    const { data: messages, error } = await adminClient
        .from("chat_messages")
        .select("id, thread_id, type, content, created_at")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ thread, messages });
});
