# Northstar Inventory Sync Service

## Purpose

This project demonstrates an inventory synchronization service that
receives inventory events from a simulated fulfillment center, processes
them through RabbitMQ, updates a shared inventory state, and exposes an
API that a support tool can use to determine whether a SKU is in stock.

## Architecture
Fulfillment Center (producer.js)
|
v
RabbitMQ Exchange (inventory.exchange, type: direct)
|
routing key: inventory.updated
v
RabbitMQ Queue (inventory.queue)
|
v
Inventory Sync Worker (worker.js)
|
v
Shared Inventory Store (inventory/inventoryData.json)
|
v
Support API (api/server.js) -- GET /inventory/:sku
|
v
"Is it in stock?"


## Technologies

- Node.js
- JavaScript
- RabbitMQ (run locally via Docker)
- amqplib (RabbitMQ client for Node.js)
- Express (Support API)

## Endpoint

GET /inventory/:sku


## Example Event (published by the producer)

```json
{
  "event": "inventory.updated",
  "sku": "SKU-001",
  "quantity": 25
}
```

## Example Support Query

GET /inventory/SKU-001


## Example Response

```json
{
  "sku": "SKU-001",
  "quantity": 25,
  "inStock": true
}
```

If the SKU is unknown:

HTTP 404
{ "error": "SKU not found" }


## How to Run

1. Start RabbitMQ (Docker):

docker start rabbitmq


2. Install dependencies:

npm install


3. Start the worker (leave running):

node worker/worker.js


4. Start the Support API (leave running, separate terminal):

node api/server.js


5. Publish an inventory event (separate terminal, one-off):

node producer/producer.js SKU-001 25


## How to Test

Query the Support API after publishing an event:

curl http://localhost:3000/inventory/SKU-001


Test zero quantity:

node producer/producer.js SKU-001 0
curl http://localhost:3000/inventory/SKU-001


Test unknown SKU:

curl http://localhost:3000/inventory/SKU-999


Test worker resilience (publish while the worker is stopped, then
restart and confirm the message is still delivered):
stop the worker (Ctrl+C)

node producer/producer.js SKU-002 40

check RabbitMQ management UI (localhost:15672) -- message is "Ready"

node worker/worker.js

message is consumed on startup

## Architecture Note: Shared State

The worker and the Support API run as two separate Node.js processes.
An early version of this project used a plain in-memory JavaScript
object for inventory state, which does NOT work across processes --
each process gets its own private copy on `require()`. This was
discovered during testing and fixed by moving inventory state into a
shared file, `inventory/inventoryData.json`, read and written by both
processes.

## What I Learned

I learned how to build an event-driven service using RabbitMQ. I learned how producers, queues, and workers communicate asynchronously, and how message acknowledgements prevent messages from being lost if a worker fails.

I also learned the importance of shared state between processes. Using a shared JSON file allowed the worker and API to access the same inventory data instead of maintaining separate memory copies.

## Problems Encountered

One problem encountered was that using an in-memory JavaScript object for inventory state did not work because the worker and API run as separate processes. Each process had its own copy of the data.

This was fixed by moving inventory state into a shared inventoryData.json file.

Another issue was configuring GitHub authentication and merging the existing repository history, which was resolved by using a personal access token and merging the remote changes.
