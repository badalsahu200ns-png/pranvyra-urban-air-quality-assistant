import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { settings } from './server/config.ts';
import { airAndWeatherRouter } from './server/routes/airAndWeather.ts';
import { plannersAndIndoorRouter } from './server/routes/plannersAndIndoor.ts';
import { sustainabilityAndCommunityRouter } from './server/routes/sustainabilityAndCommunity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check endpoints
const healthHandler = (_req: express.Request, res: express.Response) => {
  res.json({
    status: 'healthy',
    service: 'pranvyra-backend',
    app_name: settings.APP_NAME,
    tagline: settings.APP_TAGLINE,
    environment: settings.ENVIRONMENT,
  });
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Mount API routers
app.use(airAndWeatherRouter);
app.use(plannersAndIndoorRouter);
app.use(sustainabilityAndCommunityRouter);

// Serve built frontend static assets
const frontendDistDir = path.join(__dirname, 'frontend', 'dist');
app.use(express.static(frontendDistDir));

// SPA fallback for client-side routes (exclude /api/*)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ detail: `API route not found: ${req.path}` });
    return;
  }
  res.sendFile(path.join(frontendDistDir, 'index.html'), (err) => {
    if (err) next(err);
  });
});

const port = Number(process.env.PORT || 3000);
const host = '0.0.0.0';

app.listen(port, host, () => {
  console.log(`${settings.APP_NAME} server running at http://${host}:${port}`);
});
