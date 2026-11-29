import express, { Request, Response } from "express";
import transactionsRouter from "./routes/transactions.js";
import budgetRouter from "./routes/budget.js";
import authRouter from "./routes/auth.js";
import middleware from "./middleware/middleware.js";
import cors from "cors";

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

app.get("/", (req: Request, res: Response) => {
  res.send("API Catatan Uang berjalan");
});
app.listen(3000, () => {
  console.log(`Example app listening on port ${3000}`);
});
export default app;
