import prisma from '../prisma';
import { config } from '../config';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: ServiceHealth;
    redis: ServiceHealth;
    email: ServiceHealth;
  };
  queue?: QueueHealth;
}

export interface ServiceHealth {
  status: 'healthy' | 'unhealthy';
  message?: string;
  responseTime?: number;
  details?: {
    connection?: boolean;
    version?: string;
    config?: any;
    queueStats?: {
      waiting: number;
      active: number;
      completed: number;
      failed: number;
    };
    lastCheck?: string;
  };
}

export interface QueueHealth {
  status: 'healthy' | 'unhealthy';
  counts: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  };
  error?: string;
}

export async function checkDatabaseHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Database connection timeout')), 5000);
    });
    
    const dbPromise = prisma.$queryRaw`SELECT 1 as test`;
    const result = await Promise.race([dbPromise, timeoutPromise]);
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime,
      details: {
        connection: true,
        lastCheck: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    return {
      status: 'unhealthy',
      message: error.message || 'Database connection failed',
      responseTime: Date.now() - startTime,
      details: {
        connection: false,
        lastCheck: new Date().toISOString(),
      },
    };
  }
}

export async function checkRedisHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Redis connection timeout')), 3000);
    });
    
    const redisPromise = (async () => {
      const { notificationQueue } = await import('../queue');
      await notificationQueue.getWaiting();
      return true;
    })();
    
    await Promise.race([redisPromise, timeoutPromise]);
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime,
      details: {
        connection: true,
        config: {
          host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
          port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port) || 6379 : 6379,
        },
        lastCheck: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    return {
      status: 'unhealthy',
      message: error.message || 'Redis connection failed',
      responseTime: Date.now() - startTime,
      details: {
        connection: false,
        lastCheck: new Date().toISOString(),
      },
    };
  }
}

export function checkEmailConfig(): ServiceHealth {
  try {
    const hasEmailConfig = config.email.host && config.email.user && config.email.pass;
    
    if (hasEmailConfig) {
      return {
        status: 'healthy',
        message: 'Email configuration is present',
        details: {
          connection: true,
          config: {
            host: config.email.host,
            port: config.email.port,
            user: config.email.user ? 'configured' : 'missing',
            pass: config.email.pass ? 'configured' : 'missing',
          },
          lastCheck: new Date().toISOString(),
        },
      };
    } else {
      return {
        status: 'unhealthy',
        message: 'Email configuration is missing (SMTP_HOST, SMTP_USER, SMTP_PASS)',
        details: {
          connection: false,
          config: {
            host: config.email.host || 'missing',
            port: config.email.port || 'missing',
            user: config.email.user || 'missing',
            pass: config.email.pass || 'missing',
          },
          lastCheck: new Date().toISOString(),
        },
      };
    }
  } catch (error: any) {
    return {
      status: 'unhealthy',
      message: error.message || 'Email configuration check failed',
      details: {
        connection: false,
        lastCheck: new Date().toISOString(),
      },
    };
  }
}

export async function getQueueHealth(): Promise<QueueHealth> {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Queue health check timeout')), 3000);
    });
    
    const queuePromise = (async () => {
      const { notificationQueue } = await import('../queue');
      const [waiting, active, completed, failed] = await Promise.all([
        notificationQueue.getWaiting(),
        notificationQueue.getActive(),
        notificationQueue.getCompleted(),
        notificationQueue.getFailed(),
      ]);

      return {
        status: 'healthy',
        counts: {
          waiting: waiting.length,
          active: active.length,
          completed: completed.length,
          failed: failed.length,
        },
      };
    })();
    
    return await Promise.race([queuePromise, timeoutPromise]) as QueueHealth;
  } catch (error: any) {
    return {
      status: 'unhealthy',
      counts: {
        waiting: 0,
        active: 0,
        completed: 0,
        failed: 0,
      },
      error: error.message || 'Queue health check failed',
    };
  }
}

export async function getOverallHealth(): Promise<HealthStatus> {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Health check timeout')), 10000);
    });
    
    const healthPromise = (async () => {
      const [dbHealth, redisHealth, queueHealth] = await Promise.allSettled([
        checkDatabaseHealth(),
        checkRedisHealth(),
        getQueueHealth(),
      ]);

      const emailHealth = checkEmailConfig();

      const services = {
        database: dbHealth.status === 'fulfilled' ? dbHealth.value : {
          status: 'unhealthy' as const,
          message: dbHealth.reason?.message || 'Database health check failed',
          details: {
            connection: false,
            lastCheck: new Date().toISOString(),
          },
        },
        redis: redisHealth.status === 'fulfilled' ? redisHealth.value : {
          status: 'unhealthy' as const,
          message: redisHealth.reason?.message || 'Redis health check failed',
          details: {
            connection: false,
            lastCheck: new Date().toISOString(),
          },
        },
        email: emailHealth,
      };

      const healthyServices = Object.values(services).filter(s => s.status === 'healthy').length;
      const totalServices = Object.keys(services).length;

      let overallStatus: 'healthy' | 'degraded' | 'unhealthy';
      
      if (healthyServices === totalServices) {
        overallStatus = 'healthy';
      } else if (healthyServices > 0) {
        overallStatus = 'degraded';
      } else {
        overallStatus = 'unhealthy';
      }

      return {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        services,
        queue: queueHealth.status === 'fulfilled' ? queueHealth.value : {
          status: 'unhealthy' as const,
          counts: { waiting: 0, active: 0, completed: 0, failed: 0 },
          error: queueHealth.reason?.message || 'Queue health check failed',
        },
      };
    })();
    
    return await Promise.race([healthPromise, timeoutPromise]) as HealthStatus;
  } catch (error: any) {
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: {
          status: 'unhealthy',
          message: error.message || 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
        redis: {
          status: 'unhealthy',
          message: error.message || 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
        email: {
          status: 'unhealthy',
          message: error.message || 'Health check failed',
          details: { connection: false, lastCheck: new Date().toISOString() }
        },
      },
      queue: {
        status: 'unhealthy',
        counts: { waiting: 0, active: 0, completed: 0, failed: 0 },
        error: error.message || 'Health check failed',
      },
    };
  }
} 