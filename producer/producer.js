const amqp = require("amqplib");

const EXCHANGE_NAME = "inventory.exchange";
const QUEUE_NAME = "inventory.queue";
const ROUTING_KEY = "inventory.updated";

async function main() {
  const sku = process.argv[2] || "SKU-001";
  const quantity =
    process.argv[3] !== undefined ? Number(process.argv[3]) : 25;

  const connection = await amqp.connect("amqp://localhost");
  const channel = await connection.createChannel();

  await channel.assertExchange(EXCHANGE_NAME, "direct", {
    durable: true
  });

  await channel.assertQueue(QUEUE_NAME, {
    durable: true
  });

  await channel.bindQueue(
    QUEUE_NAME,
    EXCHANGE_NAME,
    ROUTING_KEY
  );

  const event = {
    event: "inventory.updated",
    sku,
    quantity
  };

  channel.publish(
    EXCHANGE_NAME,
    ROUTING_KEY,
    Buffer.from(JSON.stringify(event))
  );

  console.log("Published event:", event);

  setTimeout(() => {
    connection.close();
    process.exit(0);
  }, 500);
}

main().catch((err) => {
  console.error("Producer failed:", err);
  process.exit(1);
});
