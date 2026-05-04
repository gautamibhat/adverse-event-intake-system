import app from './app.js';
import { env } from './config/env.js';
import { connectToDatabase, setupMongoEvents } from './config/db.js';
import { seedDevelopmentUsers } from './services/userService.js';

async function bootstrap() {
  setupMongoEvents();
  let connection = await connectToDatabase();
  app.locals.mongoose = connection.base;
  await seedDevelopmentUsers();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Backend listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start backend', error);
  process.exit(1);
});
