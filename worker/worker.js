// worker.js
//
// This is the Inventory Sync Worker — the consumer. It connects to
// RabbitMQ, listens on inventory.queue, and for every message it
// receives, updates the in-memory inventory store and logs the result.
//
// This process stays running (it does NOT exit like the producer) —
// it's a long-lived listener. Stop it with Ctrl+C.

const amqp = require("amqplib");
const { updateInventory, getInventory } = require("../inventory/inventoryStore");

const EXCHANGE_NAME = "inventory.exchange";
const QUEUE_NAME = "inventory.queue";
const ROUTING_KEY = "inventory.updated";

async function main() {
  const connection = await amqp.connect("amqp://localhost");
  const channel = await connection.createChannel();

  await channel.assertExchange(EXCHANGE_NAME, "direct", { durable: true });
  await channel.assertQueue(QUEUE_NAME, { durable: true });
  await channel.bindQueue(QUEUE_NAME, EXCHANGE_NAME, ROUTING_KEY);

  console.log("Inventory Sync Worker is listening on", QUEUE_NAME);

  channel.consume(QUEUE_NAME, (msg) => {
    if (msg === null) {
      return;
    }

    const event = JSON.parse(msg.content.toString());
    const { sku, quantity } = event;

    // Basic validation: reject bad messages instead of crashing.
    // We still ack() them either way — retrying a broken message forever
    // wouldn't fix it. A real system would route these to a separate
    // "dead letter" queue instead, but that's out of scope here.
    if (!sku || quantity === undefined || quantity === null || quantity < 0) {
      console.log("Rejected invalid inventory event:", event);
      channel.ack(msg);
      return;
    }

    updateInventory(sku, quantity);

    updateInventory(sku, quantity);

    const current = getInventory(sku);

    console.log("Inventory synchronized");
    console.log("SKU:", current.sku);
    console.log("Quantity:", current.quantity);
    console.log("In stock:", current.inStock);

    channel.ack(msg);
  });
}

main().catch((err) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
