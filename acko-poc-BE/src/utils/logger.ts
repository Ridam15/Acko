import pino from 'pino';
import { v4 as uuidv4 } from 'uuid';
import config from '../config';

// Enhanced logger configuration with structured logging
const logger = pino({
  level: config.nodeEnv === 'development' ? 'debug' : 'info',
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  serializers: {
    req: (req) => ({
      method: req.method,
      url: req.url,
      headers: {
        'user-agent': req.headers['user-agent'],
        'content-type': req.headers['content-type'],
        'authorization': req.headers['authorization'] ? '[REDACTED]' : undefined,
      },
      remoteAddress: req.remoteAddress,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
      headers: res.headers,
    }),
    err: pino.stdSerializers.err,
  },
  redact: {
    paths: [
      'req.headers.authorization', 
      'req.headers.cookie', 
      'password', 
      'token', 
      'secret',
      'idToken',
      'accessToken',
      'refreshToken',
      'apiKey',
      'credential',
      'auth',
      'key',
      'body.idToken',
      'body.accessToken',
      'body.refreshToken',
      'body.password',
      'body.secret',
      'body.token',
      'body.apiKey',
      'body.credential',
      'body.auth',
      'body.key',
      'responseBody.idToken',
      'responseBody.accessToken',
      'responseBody.refreshToken',
      'responseBody.password',
      'responseBody.secret',
      'responseBody.token',
      'responseBody.apiKey',
      'responseBody.credential',
      'responseBody.auth',
      'responseBody.key'
    ],
    censor: '[REDACTED]',
  },
});

// Enhanced logger with correlation ID support
class EnhancedLogger {
  private baseLogger = logger;

  // Generate correlation ID for request tracking
  generateCorrelationId(): string {
    return uuidv4();
  }

  // Log with correlation ID
  withCorrelation(correlationId: string) {
    return this.baseLogger.child({ correlationId }) as any;
  }

  // Log with context
  withContext(context: Record<string, any>) {
    return this.baseLogger.child(context) as any;
  }

  // Service-specific logger
  forService(serviceName: string) {
    return this.baseLogger.child({ service: serviceName }) as any;
  }

  // API endpoint logger
  forEndpoint(method: string, path: string, correlationId?: string) {
    const context: Record<string, any> = { 
      endpoint: `${method} ${path}`,
      type: 'api'
    };
    if (correlationId) context.correlationId = correlationId;
    return this.baseLogger.child(context) as any;
  }

  // Error logger with full context
  logError(error: Error, context: Record<string, any> = {}) {
    this.baseLogger.error({
      ...context,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      }
    });
  }

  // Performance logger
  logPerformance(operation: string, duration: number, context: Record<string, any> = {}) {
    this.baseLogger.info({
      ...context,
      type: 'performance',
      operation,
      duration,
      unit: 'ms'
    });
  }

  // Business logic logger
  logBusinessEvent(event: string, data: Record<string, any> = {}) {
    this.baseLogger.info({
      ...data,
      type: 'business',
      event
    });
  }

  // Security logger
  logSecurity(event: string, data: Record<string, any> = {}) {
    this.baseLogger.warn({
      ...data,
      type: 'security',
      event
    });
  }

  // Standard pino methods
  trace = this.baseLogger.trace.bind(this.baseLogger);
  debug = this.baseLogger.debug.bind(this.baseLogger);
  info = this.baseLogger.info.bind(this.baseLogger);
  warn = this.baseLogger.warn.bind(this.baseLogger);
  error = this.baseLogger.error.bind(this.baseLogger);
  fatal = this.baseLogger.fatal.bind(this.baseLogger);
}

const enhancedLogger = new EnhancedLogger();

export default enhancedLogger;
export { logger as pinoLogger };