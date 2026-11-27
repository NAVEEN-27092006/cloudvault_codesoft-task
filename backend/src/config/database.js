import pg from 'pg';
import { env } from './env.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { Pool } = pg;

const caPath = fileURLToPath(
  new URL('../../certs/prod-ca-2021.crt', import.meta.url)
);

const ca = readFileSync(caPath, 'utf8');

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: {
    ca,
    rejectUnauthorized: true
  }
});

export const query = (text, params) => pool.query(text, params);

export async function withTransaction(work) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
