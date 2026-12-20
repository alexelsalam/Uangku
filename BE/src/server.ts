import express, { Request, Response } from "express";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import transactionsRouter from "./routes/transactions.js";
import budgetRouter from "./routes/budget.js";
import walletsRouter from "./routes/wallets.js";
import authRouter from "./routes/auth.js";
import middleware from "./middleware/middleware.js";
import cors from "cors";
import pool from "./lib/db.js";

// Create an Express application
// and configure CORS to allow requests from specific origins
const app = express();
app.use(
  cors({
    origin: [
      "http://localhost:5173", // dev FE
      "https://uangku.vercel.app", // prod FE
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
app.use(express.json()); // Middleware untuk parsing JSON
app.use("/", authRouter);
app.use("/transactions", middleware, transactionsRouter);
app.use("/budgets", middleware, budgetRouter);
app.use("/wallets", middleware, walletsRouter);

app.get("/", (req: Request, res: Response) => {
  res.send("API Catatan Uang berjalan");
});
export async function startServer() {
  const migrationPath = fileURLToPath(new URL("../sql/budget_tables.sql", import.meta.url));
  const migrationSql = await readFile(migrationPath, "utf8");

  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [782341905]);
    try {
      await client.query(migrationSql);
      console.log("Database schema ready");
    } finally {
      await client.query("SELECT pg_advisory_unlock($1)", [782341905]);
    }
  } finally {
    client.release();
  }

  return app.listen(3000, () => {
    console.log(`Example app listening on port ${3000}`);
  });
}

if (process.env.NODE_ENV !== "test") {
  void startServer().catch((error: unknown) => {
    console.error("Database migration failed; server was not started:", error);
    process.exitCode = 1;
  });
}

export default app;
