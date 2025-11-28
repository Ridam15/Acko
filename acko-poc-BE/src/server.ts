import express, { Request, Response } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import config from './config';
import logger from './utils/logger';
import errorHandler from './middleware/errorHandler';
import correlationMiddleware from './middleware/correlationMiddleware';
import callRoutes from './api/routes/call.routes';
import sessionRoutes from './api/routes/session.routes';
import firebaseRoutes from './api/routes/firebase.routes';
import customerRoutes from './api/routes/customer.routes';
import swaggerSpec from './config/swagger';
// Initialize Firebase Admin SDK
import './config/firebase';

const app = express();
const PORT = config.port;

// Enable CORS for frontend communication
app.use(cors({
  origin: config.cors.origins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(express.json());

// Add correlation ID middleware (must be before other middleware)
app.use(correlationMiddleware);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'ACKO HMS API Documentation',
  swaggerOptions: {
    docExpansion: 'none',
    filter: true,
    showRequestHeaders: true,
    showCommonExtensions: true,
    tryItOutEnabled: true
  }
}));

app.use('/api/calls', callRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/firebase', firebaseRoutes);
app.use('/api/customer', customerRoutes);

app.get('/healthcheck', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', message: 'Server is healthy' });
});

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    message: 'ACKO HMS Video Calling Backend API',
    version: '1.0.0',
    documentation: '/api-docs',
    healthcheck: '/healthcheck',
    endpoints: {
      'Authentication': '/api/calls/generate-auth-token',
      'Webhooks': '/api/calls/webhooks',
      'Session Management': '/api/sessions',
      'Virtual Lobby': '/api/sessions/lobby/queue',
      'Call Control': '/api/sessions/start-call, /api/sessions/end-call',
      'Firebase Client': '/api/firebase/signup, /api/firebase/signin, /api/firebase/verify-token, /api/firebase/current-user',
      'Mobile Auth': '/api/firebase/mobile/signup',
      'Customer Mobile APIs': '/api/customer/sessions/mobile, /api/customer/sessions/mobile/join-lobby, /api/customer/sessions/mobile/lobby/status'
    }
  });
});


app.use(errorHandler);

app.listen(Number(PORT), '0.0.0.0', () => {
  logger.info(`Server is running in ${config.nodeEnv} mode at http://0.0.0.0:${PORT}`);
  logger.info(`📚 API Documentation available at: http://localhost:${PORT}/api-docs`);
  logger.info(`🏥 Health check available at: http://localhost:${PORT}/healthcheck`);
});