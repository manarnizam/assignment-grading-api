import { Worker, Job } from 'bullmq';
import { config } from '../config';
import { NotificationJob } from '../types';
import { sendNotificationEmail } from '../services/email';

const worker = new Worker<NotificationJob>(
  'notifications', 
  async (job: Job<NotificationJob>) => {
    const { submissionId, studentEmail, assignmentTitle, grade, feedback } = job.data;
    
    console.log(`Processing notification job ${job.id} for submission ${submissionId} (attempt ${job.attemptsMade + 1}/${job.opts.attempts})`);
    
    try {
      if (!studentEmail || !assignmentTitle || grade === undefined) {
        throw new Error('Invalid notification job data');
      }

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Notification timeout')), 30000);
      });

      const emailPromise = sendNotificationEmail({
        to: studentEmail,
        submissionId,
        assignmentTitle,
        grade,
        feedback,
      });

      await Promise.race([emailPromise, timeoutPromise]);
      
      console.log(`Notification sent successfully to ${studentEmail} for submission ${submissionId}`);
      
      return {
        submissionId,
        studentEmail,
        sentAt: new Date().toISOString(),
        attempt: job.attemptsMade + 1,
      };
    } catch (error: any) {
      console.error(`Failed to send notification for submission ${submissionId}:`, error.message);
      
      const isRetryable = !error.message.includes('Invalid email') && 
                         !error.message.includes('Invalid notification job data');
      
      if (!isRetryable) {
        console.error(`Non-retryable error for job ${job.id}, marking as failed`);
      }
      
      throw error;
    }
  },
  {
    connection: { 
      host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
      port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port) || 6379 : 6379,
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
    },
    concurrency: 5,
  }
);

worker.on('completed', (job: Job<NotificationJob>, result: any) => {
  console.log(`Notification job ${job.id} completed successfully:`, {
    submissionId: job.data.submissionId,
    studentEmail: job.data.studentEmail,
    duration: Date.now() - job.timestamp,
    attempts: job.attemptsMade + 1,
  });
});

worker.on('failed', (job: Job<NotificationJob> | undefined, err: Error) => {
  if (job) {
    console.error(`Notification job ${job.id} failed after ${job.attemptsMade + 1} attempts:`, {
      submissionId: job.data.submissionId,
      studentEmail: job.data.studentEmail,
      error: err.message,
      stack: err.stack,
    });
    

    if (job.attemptsMade + 1 >= (job.opts.attempts || 5)) {
      console.error(`FINAL FAILURE: Job ${job.id} exhausted all retry attempts. Manual intervention required.`);
      
    }
  } else {
    console.error('Unknown job failed:', err);
  }
});

worker.on('stalled', (jobId: string) => {
  console.warn(`Notification job ${jobId} stalled - may be retried`);
});

worker.on('error', (err: Error) => {
  console.error('Worker error:', err);
});

const gracefulShutdown = async () => {
  console.log('Shutting down notification worker...');
  try {
    await worker.close();
    console.log('Notification worker closed successfully');
  } catch (error) {
    console.error('Error closing notification worker:', error);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

setInterval(async () => {
  try {
    const isRunning = await worker.isRunning();
    if (!isRunning) {
      console.error('Notification worker is not running!');
    }
  } catch (error) {
    console.error('Error checking worker health:', error);
  }
}, 60000); 

export default worker; 