import app from './app.js';
import { env } from './config/env.js';
import { connectToDatabase, setupMongoEvents } from './config/db.js';

async function bootstrap() {
  setupMongoEvents();
  let connection = await connectToDatabase();
  app.locals.mongoose = connection.base;
  app.listen(env.port, () => {
    console.log(`Backend listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start backend', error);
  process.exit(1);
});
