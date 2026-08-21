# RabbitMQ Learning & Blocker Journal

## Learning Goal

Learn RabbitMQ and apply it to an inventory synchronization service.

---

## Entry 1

Date: 21 August 2026

Time spent: Approximately 1 hour

What I attempted: Set up RabbitMQ locally and switched between a native
Windows/Erlang install and Docker.

What I expected: RabbitMQ would install and start quickly so I could begin
testing the producer and worker.

What actually happened: The native installation created setup issues with
Erlang and environment configuration, so I moved to running RabbitMQ through
Docker instead.

Error/blocker: I initially spent time trying to get RabbitMQ running through
a local Erlang installation.

Resource/documentation consulted: RabbitMQ documentation and Docker setup
instructions.

What I tried: Installed RabbitMQ directly, investigated Erlang requirements,
then changed approach and used Docker.

What worked: Running RabbitMQ through Docker removed the dependency problems
and allowed the project to continue.

What did not work: The native Windows installation approach took too long and
created unnecessary configuration problems.

What I learned: Using containers can simplify development environments by
removing dependency and configuration issues.

How I resolved it: I stopped troubleshooting the native installation and ran
RabbitMQ using Docker instead.

---

## Entry 2

Date: 21 August 2026

Time spent: Approximately 30 minutes

What I attempted: Started the worker and producer to test communication with
RabbitMQ.

What I expected: The worker would connect and begin receiving inventory
events.

What actually happened: RabbitMQ rejected the exchange declaration because
the producer and worker were not using matching exchange settings.

Error/blocker: PRECONDITION_FAILED - inequivalent arg 'durable' for exchange.

Resource/documentation consulted: RabbitMQ exchange declaration behaviour.

What I tried: Checked the producer and worker configuration and compared the
exchange settings.

What worked: Changed the exchange configuration so both producer and worker
used the same durable setting.

What did not work: Having different exchange declaration settings between
services.

What I learned: RabbitMQ resources such as exchanges and queues must be
declared consistently. Different settings for the same resource cause errors.

How I resolved it: Updated the configuration in both producer.js and
worker.js to match.

---

## Entry 3

Date: 21 August 2026

Time spent: Approximately 1 hour

What I attempted: Tested the complete flow from producer to RabbitMQ to worker
to Support API.

What I expected: After the worker processed an event, the API would immediately
show the updated inventory quantity.

What actually happened: The worker updated inventory, but the API still showed
old values.

Error/blocker: The worker and API were separate Node.js processes. They each
had their own copy of the in-memory inventory object.

Resource/documentation consulted: Node.js module behaviour and process memory
concepts.

What I tried: Investigated why the worker update was not visible to the API.

What worked: Changed the inventory store from an in-memory JavaScript object to
a shared JSON file stored on disk.

What did not work: Keeping inventory only in memory.

What I learned: Separate Node.js processes do not share memory. Shared state
requires a database or another shared storage mechanism.

How I resolved it: Implemented inventoryData.json as a shared file-backed
inventory store.

---

## Time to Completion

Estimated time: 4-5 hours

Actual time: Approximately 8-10 hours

Difference: Around 4-5 hours longer than expected.

Reason for difference:
The extra time was caused by troubleshooting RabbitMQ setup, resolving
exchange durability issues, debugging multiple terminal processes, and
discovering that the original in-memory inventory design could not work
between separate Node.js processes.
