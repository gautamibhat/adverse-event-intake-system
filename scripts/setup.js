import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Create local configuration without overwriting existing credentials.
const root = new URL('../', import.meta.url);
for (const relativePath of ['backend/.env', '.env']) {
  const destination = new URL(relativePath, root);
  if (existsSync(destination)) {
    console.log(`Kept existing ${relativePath}`);
    continue;
  }
  const template = readFileSync(new URL(`${relativePath}.example`, root), 'utf8');
  writeFileSync(destination, template.replace('replace-with-generated-local-secret', randomBytes(64).toString('hex')), { flag: 'wx', mode: 0o600 });
  console.log(`Created ${fileURLToPath(destination)}`);
}
console.log('Start MongoDB, set SEED_ADMIN_PASSWORD in backend/.env, then run npm run seed:admin and npm run dev.');
