import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import calculationsRouter from './routes/calculations.js';
import openApiDocument from './openapi.js';

const app = express();
const allowedOrigins = [
  process.env.CLIENT_ORIGIN,
  'http://localhost:5173',
  'https://vedic-astrology-6cms.vercel.app/api'
].filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/openapi.json', (_request, response) => {
  response.json(openApiDocument);
});

app.use(
  '/api/docs',
  helmet.contentSecurityPolicy({
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'script-src': ["'self'", "'unsafe-inline'"]
    }
  }),
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, { explorer: true })
);

app.use('/api/calculations', calculationsRouter);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(error.status || 500).json({
    error: error.status ? error.message : 'Something went wrong. Please try again.'
  });
});

export default app;
