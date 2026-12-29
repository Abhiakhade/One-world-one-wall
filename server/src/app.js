import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import campaignRoutes from "./routes/campaign.routes.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import participantRoutes from "./routes/participant.routes.js";
import pricingRoutes from "./routes/pricing.routes.js";
import guestRoutes from "./routes/guest.routes.js";
// ...

const app = express();

app.use(helmet());

const allowedOrigins = env.CLIENT_ORIGIN.split(",").map((o) => o.trim());
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(
  "/api",
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRoutes);
app.use("/api/campaign", campaignRoutes);
app.use("/api/participants", participantRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/guest", guestRoutes);


app.use(notFound);
app.use(errorHandler);

export default app;
