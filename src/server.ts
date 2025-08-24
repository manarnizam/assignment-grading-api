import app from './app';
import { config } from './config';
import { getOverallHealth } from './utils/health';

const PORT = config.port;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API Documentation available at http://localhost:${PORT}/api/docs`);
  console.log(`Health check available at http://localhost:${PORT}/health`);
});

setTimeout(async () => {
  try {
    await import('./queue/worker');
    console.log('Notification worker started successfully');
  } catch (error) {
    console.warn('Failed to start notification worker:', error);
    console.log('Server will continue running without notification functionality');
  }
}, 1000);

setTimeout(async () => {
  try {
    const health = await getOverallHealth();
    console.log('Initial health check:', {
      status: health.status,
      services: Object.entries(health.services).map(([name, service]) => ({
        name,
        status: service.status,
        message: service.message
      }))
    });
    
    if (health.status === 'unhealthy') {
      console.warn('Some services are unavailable, but the server is running');
    }
  } catch (error) {
    console.warn('Health check failed during startup:', error);
  }
}, 2000);

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
}); 