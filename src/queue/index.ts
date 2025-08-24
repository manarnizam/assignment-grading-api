import { Queue, QueueEvents } from 'bullmq';
import { config } from '../config';
import { NotificationJob } from '../types';
import { QueueError } from '../utils/errors';


export const notificationQueue = new Queue<NotificationJob>('notifications', {
  connection: { 
    host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
    port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port) || 6379 : 6379,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
  },
  defaultJobOptions: {
    removeOnComplete: 100, 
    removeOnFail: 50, 
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

const queueEvents = new QueueEvents('notifications', {
  connection: { 
    host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
    port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port) || 6379 : 6379,
  },
});

export const addNotificationJob = async (data: NotificationJob, options?: {
  priority?: number;
  delay?: number;
  attempts?: number;
}) => {
  try {
    const job = await notificationQueue.add('send-notification', data, {
      priority: options?.priority || 0,
      delay: options?.delay || 0,
      attempts: options?.attempts || 5,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      jobId: `notification-${data.submissionId}-${Date.now()}`,
    });

    console.log(`Notification job queued: ${job.id} for submission ${data.submissionId}`);
    return job;
  } catch (error: any) {
    console.error('Failed to queue notification job:', error);
    
    if (error.message?.includes('ECONNREFUSED') || 
        error.message?.includes('Redis') || 
        error.message?.includes('connect')) {
      console.warn('Redis is unavailable - notification will not be sent');
      return {
        id: 'mock-job',
        data,
        timestamp: Date.now(),
      } as any;
    }
    
    throw new QueueError(`Failed to queue notification: ${error.message}`);
  }
};

queueEvents.on('completed', ({ jobId, returnvalue }) => {
  console.log(`Notification job ${jobId} completed successfully`);
});

queueEvents.on('failed', ({ jobId, failedReason }) => {
  console.error(`Notification job ${jobId} failed: ${failedReason}`);
});

queueEvents.on('stalled', ({ jobId }) => {
  console.warn(`Notification job ${jobId} stalled`);
});

process.on('SIGTERM', async () => {
  console.log('Closing notification queue...');
  await notificationQueue.close();
  await queueEvents.close();
});

process.on('SIGINT', async () => {
  console.log('Closing notification queue...');
  await notificationQueue.close();
  await queueEvents.close();
});

 