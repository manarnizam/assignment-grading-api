import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { specs } from './swagger';
import { errorHandler, notFound } from './middleware/error';

import authRoutes from './routes/auth.routes';
import studentRoutes from './routes/student.routes';
import teacherRoutes from './routes/teacher.routes';
import submissionRoutes from './routes/submission.routes';

const app = express();

app.use(helmet());

app.use(cors());

const limiter = rateLimit({
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static('uploads'));

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specs));

app.get('/health', async (req, res) => {
  try {
    const { getOverallHealth } = await import('./utils/health');
    const healthStatus = await getOverallHealth();
    
    const statusCode = healthStatus.status === 'healthy' ? 200 : 
                      healthStatus.status === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json(healthStatus);
  } catch (error: any) {
    console.error('Health check error:', error);
    res.status(503).json({ 
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
      message: error.message,
      services: {
        database: { 
          status: 'unhealthy', 
          message: 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
        redis: { 
          status: 'unhealthy', 
          message: 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
        email: { 
          status: 'unhealthy', 
          message: 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
      }
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/submissions', submissionRoutes);

app.use(notFound);
app.use(errorHandler);

export default app; 