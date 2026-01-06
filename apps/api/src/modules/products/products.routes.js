import { Router } from "express";
import { adminClient } from "../../supabase/client.js";

export const productsRouter = Router();

// GET /products?query=plant&active=true
productsRouter.get("/", async (req, res) => {
    const q = req.query.query?.trim() ?? "";
    const active = req.query.active === "true";

    let query = adminClient
        .from("products")
        .select("id, sku, title, description, price_cents, currency, category, active")
        .order("created_at", { ascending: false });

    if (q) query = query.ilike("title", `%${q}%`);
    if (req.query.active) query = query.eq("active", active);

    const { data, error } = await query;

    if (error) return res.status(500).json({ error: error.message });
    res.json({ products: data });

})

// GET /products/:id
productsRouter.get("/:id", async (req, res) => {
    const { data, error } = await adminClient
        .from("products")
        .select("*")
        .eq("id", req.params.id)
        .single();

    if (error) return res.status(404).json({ error: "Product not found" });
    res.json(data);
});