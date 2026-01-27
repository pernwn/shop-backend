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
cartRouter.post("/items", async (req, res) => {
    const { productId, qty } = req.body ?? {};
    if (!productId || !Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({ error: "Body must be { productId, qty>0 }" });
    }

    const userId = req.user.id;

    //ensure active cart
    const { data: cart } = await adminClient
        .from("carts")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

    if (!cart) return res.status(409).json({ error: "No active cart. POST /cart first to create one." });

    //get product price snapshot
    const { data: product, error: prodErr } = await adminClient
        .from("products")
        .select("id, price_cents, active")
        .eq("id", productId)
        .single();

    if (prodErr || !product?.active) return res.status(404).json({ error: "Product not found" });

    //upsert cart item
    const { data, error } = await adminClient
        .from("cart_items")
        .upsert({
            cart_id: cart.id,
            product_id: productId,
            qty,
            price_snapshot_cents: product.price_cents,
        })
        .select()
        .single();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json(data);

});
