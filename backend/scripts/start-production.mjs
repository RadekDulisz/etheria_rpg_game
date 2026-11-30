import { spawnSync } from 'node:child_process';

function requireEnvironment(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required when DATABASE_URL is not provided`);
  }
  return value;
}

function buildDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const username = encodeURIComponent(requireEnvironment('DB_USERNAME'));
  const password = encodeURIComponent(requireEnvironment('DB_PASSWORD'));
  const host = requireEnvironment('DB_HOST');
  const port = process.env.DB_PORT ?? '5432';
  const database = encodeURIComponent(process.env.DB_NAME ?? 'rpg_db');
  const sslMode = process.env.DB_SSL_MODE ?? 'verify-full';
  const query = new URLSearchParams({
    schema: 'public',
    sslmode: sslMode,
  });

  if (process.env.DB_SSL_ROOT_CERT) {
    query.set('sslrootcert', process.env.DB_SSL_ROOT_CERT);
  }

  return `postgresql://${username}:${password}@${host}:${port}/${database}?${query.toString()}`;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    env: process.env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

process.env.DATABASE_URL = buildDatabaseUrl();
process.env.NODE_ENV = 'production';

run('npx', ['prisma', 'migrate', 'deploy']);

if (process.env.RUN_DATABASE_SEED === 'true') {
  run('npx', ['prisma', 'db', 'seed']);
}

if (process.env.SEED_ONLY === 'true') {
  if (process.env.RUN_DATABASE_SEED !== 'true') {
    throw new Error('SEED_ONLY=true requires RUN_DATABASE_SEED=true');
  }

  process.exit(0);
}

run('node', ['dist/src/main.js']);
