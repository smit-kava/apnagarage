import dotenv from 'dotenv';
dotenv.config();
import { app } from './app.js';
import { closePool, getPool } from './config/db.js';
const port = Number(process.env.PORT || 5000);
async function start() {
    try {
        const pool = await getPool();
        const dbCheck = await pool.request().query('SELECT DB_NAME() AS databaseName');
        const databaseName = dbCheck.recordset[0]?.databaseName || process.env.DB_NAME || 'ApnaGarage';
        console.log(`Connected to SQL Server database: ${databaseName}`);
    }
    catch (error) {
        console.error('SQL Server connection failed at startup. Check backend/.env settings and SQL Server TCP/IP.');
        console.error(error);
        process.exit(1);
    }
    const server = app.listen(port, () => {
        console.log(`Apna Garage API listening on http://localhost:${port}`);
    });
    const shutdown = async () => {
        server.close(async () => {
            await closePool();
            process.exit(0);
        });
    };
    process.on('SIGINT', () => {
        void shutdown();
    });
    process.on('SIGTERM', () => {
        void shutdown();
    });
}
void start();
