import express from "express";
import cors from "cors";
import { env } from "./env.js";
import { productsRouter } from "./modules/products/products.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { chatRouter } from "./modules/chat/chat.routes.js";
import { sessionRouter } from "./modules/session/session.routes.js";

const PORT = env.port;

const server = express();
server.use(cors());
server.use(express.json());

server.get("/health", (req, res) => {
    res.json({ ok: true, timestamp: Date.now(), port: env.port, service: "shop-backend-api" });
});

server.use("/admin", adminRouter);
server.use("/products", productsRouter);
server.use("/chat", chatRouter);
server.use("/session", sessionRouter);

server.listen(PORT, () => {
    console.log(`API server listening on port http://localhost:${PORT}`);
});