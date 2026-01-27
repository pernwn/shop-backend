import { Router } from "express";
import { adminClient } from "../../supabase/client.js";

export const checkoutRouter = Router();

// POST /checkout => create checkout session
checkoutRouter.post("/", async (req, res) => {
    const address = req.body?.address;
    if (!address || typeof address !== "object") {
        return res.status(400).json({ error: "Body must include address object ex. { address: { street, city, zip, country } }" });
    }

    const userId = req.user.id;

    //fetch active cart + items
    const { data: cart } = await adminClient
        .from("carts")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();
    
    if (!cart) return res.status(409).json({ error: "No active cart" })
    
    const { data: items } = await adminClient
        .from("cart_items")
        .select("product_id, qty, price_snapshot_cents")
        .eq("cart_id", cart.id);
    
    if (!items?.length) return res.status(409).json({ error: "Cart is empty" });

    //subtotal
    const subtotal = items.reduce((sum, it) => sum + it.qty * it.price_snapshot_cents, 0);
    const shipping = 3900; // fixed shipping cost in cents
    const total = subtotal + shipping;

    //create order
    const { data: order, error: orderErr } = await adminClient
        .from("orders")
        .insert({
            user_id: userId,
            status: "pending_payment",
            subtotal_cents: subtotal,
            shipping_cents: shipping,
            total_cents: total,
            address,      
        })
        .select()
        .single();
    
    if (orderErr) return res.status(500).json({ error: orderErr.message });

    // order items snapshots - fetch titles
    const productIds = items.map(i => i.product_id);
    const { data: products } = await adminClient
        .from("products")
        .select("id, title")
        .in("id", productIds);
    
    const titleById = new Map((products ?? []).map(p => [p.id, p.title]));

    const orderItemsRows = items.map(i => ({
        order_id: order.id,
        product_id: i.product_id,
        title_snapshot: titleById.get(i.product_id) ?? "Unknown Product",
        price_snapshot_cents: i.price_snapshot_cents,
        qty: i.qty,
    }));

    const { error: orderItemsErr } = await adminClient.from("order_items").insert(orderItemsRows);
    if (orderItemsErr) return res.status(500).json({ error: orderItemsErr.message });

    // mark cart as completed
    await adminClient.from("carts").update({ status: "checked_out" }).eq("id", cart.id);

    res.status(201).json({ orderId: order.id });
})