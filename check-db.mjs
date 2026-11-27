import { pool } from './backend/src/config/database.js';

try {
    const result = await pool.query(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    );

    console.log('\n=== EXISTING SUPABASE TABLES ===');
    console.table(result.rows);

} catch (error) {
    console.error('DATABASE ERROR:', error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
