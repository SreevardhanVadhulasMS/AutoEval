import 'dotenv/config';
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import passport from "passport";
import "./config/passport.js";
import authRoutes from "./routes/auth.js";
import evalRoutes from './routes/eval.js';

const app = express();

// ✅ CORS FIRST
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

// ❌ REMOVE THIS LINE (causing crash)
// app.options('*', cors());

app.use(express.json());
app.use(passport.initialize());

// ✅ Routes AFTER CORS
app.use('/api/eval', evalRoutes);
app.use("/auth", authRoutes);

app.get("/", (req, res) => res.send("API is running..."));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});