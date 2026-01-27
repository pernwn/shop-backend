import { Router } from 'express';
import { adminClient } from '../../supabase/client.js';

export const cartRouter = Router();

// POST /cart => get-or-create active cart
cartRouter.post('/', async (req, res) => {
    const userId = req.user.id;

    //find ecisting active cart
    const { data: existing } = await adminClient
        .from("carts")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

    if (existing) return res.json(existing);

    const { data, error } = await adminClient
        .from("carts")
        .insert({ user_id: userId, status: "active" })
        .select()
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json(data);
});

// GET /cart => cart + items
cartRouter.get("/", async (req, res) => {
    const userId = req.user.id;

    const { data: cart } = await adminClient
        .from("carts")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

    if (!cart) return res.json({ cart: null, items: [] });

    const { data: items, error } = await adminClient
        .from("cart_items")
        .select("product_id, qty, price_snapshot_cents")
        .eq("cart_id", cart.id);

    if (error) return res.status(500).json({ error: error.message });

    res.json({ cart, items });

});

// POST /cart/items => add item to cart