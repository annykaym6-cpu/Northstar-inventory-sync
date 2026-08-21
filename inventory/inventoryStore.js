// inventoryStore.js
//
// v2: file-backed store.
//
// Previously this module held inventory in a plain JS object in memory.
// That worked fine within ONE process, but we discovered the worker and
// the API run as two SEPARATE Node.js processes, each with its own
// private memory -- so they never actually saw each other's updates.
//
// Fix: instead of memory, we read/write a JSON file on disk. A file is
// a genuinely shared resource -- any process that opens it sees whatever
// the last process wrote. This is still not a real database (no
// concurrency control, no transactions), but it solves the actual
// problem we hit, with the least new complexity.

const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "inventoryData.json");

const DEFAULT_INVENTORY = {
  "SKU-001": 25,
  "SKU-002": 10,
  "SKU-003": 0
};

// If the data file doesn't exist yet (e.g. first run after cloning this
// project), create it with the same seed values the old in-memory
// version used.
function ensureFileExists() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_INVENTORY, null, 2));
  }
}

// Read the whole inventory object from disk.
function readInventory() {
  ensureFileExists();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw);
}

// Write the whole inventory object back to disk.
function writeInventory(inventory) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(inventory, null, 2));
}

/**
 * Update the quantity for a given SKU. Reads the current file, updates
 * one key, writes the whole file back.
 */
function updateInventory(sku, quantity) {
  const inventory = readInventory();
  inventory[sku] = quantity;
  writeInventory(inventory);
}

/**
 * Get the current state for a given SKU.
 * Returns null if the SKU has never been seen.
 */
function getInventory(sku) {
  const inventory = readInventory();

  if (!(sku in inventory)) {
    return null;
  }

  const quantity = inventory[sku];

  return {
    sku,
    quantity,
    inStock: quantity > 0
  };
}

module.exports = { updateInventory, getInventory };
