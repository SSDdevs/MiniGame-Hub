const express = require("express");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL
        ? { rejectUnauthorized: false }
        : false
});

app.use(express.json());
app.use(express.static("public"));

// ================================
// DATABASE SETUP
// ================================
async function setupDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS players (
                id SERIAL PRIMARY KEY,
                username VARCHAR(30) UNIQUE NOT NULL,
                xp INTEGER DEFAULT 0,
                level INTEGER DEFAULT 1,
                games_played INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log("✅ Database ready");
    } catch (error) {
        console.error("❌ Database error:", error);
    }
}

// ================================
// CREATE / GET PLAYER
// ================================
app.post("/api/player", async (req, res) => {
    try {
        const { username } = req.body;

        if (!username || username.trim().length < 2) {
            return res.status(400).json({
                error: "Username must be at least 2 characters"
            });
        }

        const cleanUsername = username.trim().slice(0, 30);

        const result = await pool.query(
            `
            INSERT INTO players (username)
            VALUES ($1)
            ON CONFLICT (username)
            DO UPDATE SET username = EXCLUDED.username
            RETURNING *
            `,
            [cleanUsername]
        );

        res.json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

// ================================
// GET PLAYER
// ================================
app.get("/api/player/:id", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM players WHERE id = $1`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Player not found"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

// ================================
// ADD XP
// ================================
app.post("/api/xp", async (req, res) => {
    try {
        const { playerId, xp } = req.body;

        const amount = Number(xp);

        if (!playerId || !Number.isInteger(amount) || amount <= 0 || amount > 1000) {
            return res.status(400).json({
                error: "Invalid XP"
            });
        }

        const result = await pool.query(
            `
            UPDATE players
            SET
                xp = xp + $1,
                games_played = games_played + 1,
                level = FLOOR((xp + $1) / 100) + 1
            WHERE id = $2
            RETURNING *
            `,
            [amount, playerId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Player not found"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

// ================================
// LEADERBOARD
// ================================
app.get("/api/leaderboard", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                id,
                username,
                xp,
                level,
                games_played
            FROM players
            ORDER BY xp DESC
            LIMIT 100
        `);

        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not load leaderboard"
        });
    }
});

// ================================
// START SERVER
// ================================
app.listen(PORT, async () => {
    console.log(`🎮 MiniGames running on port ${PORT}`);
    await setupDatabase();
});