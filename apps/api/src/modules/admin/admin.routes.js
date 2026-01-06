import { Router } from "express";
import { adminClient } from "../../supabase/client.js";
import { validateBody } from "../../middleware/validate.js";
import { createProductSchema } from "../products/products.schemas.js";

export const adminRouter = Router();

// POST /products
adminRouter.post("/products", validateBody(createProductSchema), async (req, res) => {
    const { sku, title, description, price_cents, currency, category, active = true } = req.body;

    const { data: product, error } = await adminClient
        .from("products")
        .insert({ sku, title, description, price_cents, currency, category, active })
        .select("*")
        .single();
    
    if (error) return res.status(400).json({ error: error.message });
    
    // Create inventory row (one row per product)
    const { error: invCreateErr } = await adminClient
        .from("inventory")
        .insert({ product_id: product.id, product_name: product.title, stock_qty: 0 });
    
    if (invCreateErr) {
        // If inventory creation fails, return a clear error so we don't end up with a product without inventory
        return res.status(500).json({ error: `Failed to create inventory row: ${invCreateErr.message}` });
    }

    res.status(201).json(product);
});

// POST /products/:id/stock
adminRouter.post("/products/:id/stock", async (req, res) => { 
    const delta = Number(req.body?.deltaQty ?? 0);

    if (!Number.isInteger(delta)) return res.status(400).json({ error: "deltaQty must be an integer" });
    
    // get current stock
    const { data: inv, error: invErr } = await adminClient
        .from("inventory")
        .select("stock_qty")
        .eq("product_id", req.params.id)
        .single();
    
    if (invErr) return res.status(500).json({ error: "Inventory not found" });

    const nextQty = inv.stock_qty + delta;
    if (nextQty < 0) return res.status(409).json({ error: "Insufficient stock" });
    
    const { data, error } = await adminClient
        .from("inventory")
        .update({ stock_qty: nextQty, updated_at: new Date().toISOString() })
        .eq("product_id", req.params.id)
        .select()
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});