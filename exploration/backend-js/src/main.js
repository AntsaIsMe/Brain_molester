import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import yoloRouter from './routes/yolo_endpoints.js';
import describeRouter from './routes/describe_endpoint.js';

const app = express();
const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || '0.0.0.0';

// Mirror the Python backend CORS policy:
// - explicit localhost origins
// - LAN/private-network origins on any port (http/https)
const allowedOrigins = new Set([
  'http://localhost:5173',
  'https://localhost:5173',
]);

const lanOriginRegex =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (no Origin header) and allowed browser origins.
      if (!origin || allowedOrigins.has(origin) || lanOriginRegex.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['*'],
    allowedHeaders: ['*'],
  }),
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/yolo', yoloRouter);
app.use('/describe', describeRouter);

app.listen(PORT, HOST, () => {
  console.log(`VisionAid backend (JS) listening on http://${HOST}:${PORT}`);
});
