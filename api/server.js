

// server.js
//
// The Support API. A support agent's tool calls this over plain HTTP —
// it has no idea RabbitMQ, exchanges, queues, or workers exist. It just
// asks "is this SKU in stock?" and gets a JSON answer back.
//
// This process, like the worker, stays running and listening.

const express = require("express");
const { getInventory } = require("../inventory/inventoryStore");

const app = express();
const PORT = 3000;

app.get("/inventory/:sku", (req, res) => {
console.log("REQUEST RECEIVED:", req.params.sku);
  const sku = req.params.sku;

  const result = getInventory(sku);

  if (result === null) {
    // Unknown SKU — the store has never heard of it. This is different
    // from "quantity is 0" (which IS known, just not in stock).
    return res.status(404).json({ error: "SKU not found" });
  }

  res.status(200).json(result);
});

app.listen(PORT, () => {
  console.log(`Support API listening on http://localhost:${PORT}`);
});
