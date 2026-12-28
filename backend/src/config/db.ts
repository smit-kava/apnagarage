import dotenv from 'dotenv';
import sql from 'mssql';

dotenv.config();

let poolPromise: Promise<sql.ConnectionPool> | null = null;

function createPool(): Promise<sql.ConnectionPool> {
  const connectionString = process.env.MSSQL_CONNECTION_STRING?.trim();
  if (connectionString) {
    const pool = new sql.ConnectionPool(connectionString);
    pool.on('error', (err) => console.error('Unexpected SQL Server pool error', err));
    return pool.connect();
  }

  const config: sql.config = {
    server: process.env.DB_SERVER || 'localhost',
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 1433,
    database: process.env.DB_NAME || 'ApnaGarage',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30_000,
    },
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
      ...(process.env.DB_INSTANCE ? { instanceName: process.env.DB_INSTANCE } : {}),
    },
  };

  const pool = new sql.ConnectionPool(config);
  pool.on('error', (err) => console.error('Unexpected SQL Server pool error', err));
  return pool.connect();
}

export async function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    poolPromise = createPool().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

export async function closePool(): Promise<void> {
  if (!poolPromise) return;
  const pool = await poolPromise;
  await pool.close();
  poolPromise = null;
}

export async function withTransaction<T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } catch (error) {
    try {
      await tx.rollback();
    } catch {
      // Ignore rollback errors if transaction is already closed
    }
    throw error;
  }
}

function getSqlErrorNumber(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as {
    number?: number;
    originalError?: { info?: { number?: number } };
  };
  return err.number ?? err.originalError?.info?.number;
}

export function isUniqueConstraintError(error: unknown): boolean {
  const num = getSqlErrorNumber(error);
  return num === 2627 || num === 2601;
}

export function isForeignKeyError(error: unknown): boolean {
  return getSqlErrorNumber(error) === 547;
}

export { sql };
