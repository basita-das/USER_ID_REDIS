import express from "express";
import Redis from "ioredis";

const app = express();
const PORT = 3000;

app.use(express.json());

// Redis Client Setup
const redis = new Redis({
  host: "localhost",
  port: 6379,
});

// --- APPROACH 1: Storing as JSON String ---
// Uses standard SET/GET. Requires JSON.stringify/parse.

app.post("/user/:id/json", async (req, res) => {
  const { id } = req.params;
  const userData = JSON.stringify(req.body); // Must stringify
  await redis.set(`user:${id}:json`, userData);
  res.json({ success: true, message: "Saved as JSON string" });
});

app.get("/user/:id/json", async (req, res) => {
  const { id } = req.params;
  const rawData = await redis.get(`user:${id}:json`);

  if (!rawData) return res.status(404).json({ error: "User not found" });

  res.json(JSON.parse(rawData)); // Must parse back to object
});

// --- APPROACH 2: Storing as Redis HASH (Recommended) ---
// Uses HSET/HGETALL. No parsing required; updates are field-specific.

app.post("/user/:id/hash", async (req, res) => {
  const { id } = req.params;
  const { name, email, phone } = req.body;

  // HSET stores individual fields in the hash
  await redis.hset(`user:${id}:hash`, { name, email, phone });
  res.json({ success: true, message: "Saved as Hash" });
});

app.get("/user/:id/hash", async (req, res) => {
  const { id } = req.params;

  // HGETALL returns the entire object
  const user = await redis.hgetall(`user:${id}:hash`);

  if (!user || Object.keys(user).length === 0) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});
// UPDATE a specific field
// PUT: Update a single field (e.g., name or email)
app.put("/user/:id/hash", async (req, res) => {
  const { id } = req.params;
  const { field, value } = req.body; // e.g., { "field": "name", "value": "New Name" }

  // HSET can update a single field
  await redis.hset(`user:${id}:hash`, field, value);
  res.json({ success: true, message: `Field ${field} updated to ${value}` });
});

// 2. DELETE a specific field
// DELETE: Remove a specific field from the hash
app.delete("/user/:id/hash/:field", async (req, res) => {
  const { id, field } = req.params;

  // HDEL removes the specified field
  const result = await redis.hdel(`user:${id}:hash`, field);

  if (result === 1) {
    res.json({ success: true, message: `Field ${field} deleted` });
  } else {
    res.json({ success: false, message: "Field not found" });
  }
});

// 3. CHECK if a field exists
// GET: Verify if a specific field exists in the hash
app.get("/user/:id/hash/if_exists/:field", async (req, res) => {
  const { id, field } = req.params;

  // HEXISTS returns 1 if field exists, 0 otherwise
  const exists = await redis.hexists(`user:${id}:hash`, field);

  res.json({ field: field, exists: exists === 1 });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
