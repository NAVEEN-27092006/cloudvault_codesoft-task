import { readFileSync } from 'node:fs';
import { pool } from './backend/src/config/database.js';

try {
    const sql = readFileSync('./backend/database/schema.sql', 'utf8');
    const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

    for (const statement of statements) {
        await pool.query(statement);
    }

    const result = await pool.query(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    );

    console.log('\nCLOUDVAULT MIGRATION SUCCESSFUL!');
    console.table(result.rows);

} catch (error) {
    console.error('MIGRATION FAILED:', error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
