import pg from 'pg';
import { config } from '../config/index.js';

const { Pool } = pg;

let poolInstance = null;

const statusState = {
  driver: 'pg (node-postgres)',
  engine: 'TimescaleDB / PostgreSQL',
  host: config.timescale.host,
  port: config.timescale.port,
  database: config.timescale.database,
  connected: false,
  lastError: null,
  lastChecked: null,
  stocksCount: 0,
  statementsCount: 0,
};

export function getTimescalePool() {
  if (!poolInstance) {
    const dbUrl = process.env.DATABASE_URL || config.databaseUrl;
    const isNeonOrSsl = Boolean(dbUrl && (dbUrl.includes('neon.tech') || dbUrl.includes('sslmode=require')));
    const sslSetting = isNeonOrSsl ? { rejectUnauthorized: false } : config.timescale.ssl;

    const poolConfig = dbUrl
      ? {
          connectionString: dbUrl,
          max: config.timescale.maxConnections || 20,
          idleTimeoutMillis: config.timescale.idleTimeoutMillis || 30000,
          connectionTimeoutMillis: config.timescale.connectionTimeoutMillis || 5000,
          ssl: sslSetting,
        }
      : {
          host: config.timescale.host,
          port: config.timescale.port,
          user: config.timescale.user,
          password: config.timescale.password,
          database: config.timescale.database,
          max: config.timescale.maxConnections || 20,
          idleTimeoutMillis: config.timescale.idleTimeoutMillis || 30000,
          connectionTimeoutMillis: config.timescale.connectionTimeoutMillis || 3000,
          ssl: config.timescale.ssl,
        };

    poolInstance = new Pool(poolConfig);

    poolInstance.on('error', (err) => {
      statusState.connected = false;
      statusState.lastError = err.message;
      console.warn('[TimescaleDB Pool] Idle client error:', err.message);
    });
  }

  return poolInstance;
}

export async function query(text, params = []) {
  const pool = getTimescalePool();
  return pool.query(text, params);
}

export async function getClient() {
  const pool = getTimescalePool();
  return pool.connect();
}

export async function checkTimescaleStatus() {
  statusState.lastChecked = new Date().toISOString();
  const pool = getTimescalePool();

  try {
    const client = await pool.connect();
    try {
      const res = await client.query('SELECT 1 as alive, current_database() as db, version() as pg_version;');
      statusState.connected = true;
      statusState.lastError = null;
      statusState.version = res.rows[0]?.pg_version?.split(' ')?.[0] || 'PostgreSQL';

      const extRes = await client.query('SELECT extname, extversion FROM pg_extension WHERE extname = $1;', ['timescaledb']);
      const hasTimescale = extRes.rows.length > 0;
      statusState.hasTimescale = hasTimescale;
      statusState.engine = hasTimescale
        ? 'TimescaleDB v' + extRes.rows[0].extversion + ' (PostgreSQL Hypertable Engine)'
        : 'PostgreSQL (Standard Relational Engine - TimescaleDB extension not loaded)';

      const stRes = await client.query('SELECT COUNT(1) as cnt FROM companies;').catch(() => ({ rows: [{ cnt: 0 }] }));
      const fsRes = await client.query('SELECT COUNT(1) as cnt FROM financial_statements;').catch(() => ({ rows: [{ cnt: 0 }] }));
      statusState.stocksCount = Number(stRes.rows[0]?.cnt || 0);
      statusState.statementsCount = Number(fsRes.rows[0]?.cnt || 0);

      return {
        status: 'connected',
        ...statusState,
      };
    } finally {
      client.release();
    }
  } catch (err) {
    statusState.connected = false;
     statusState.lastError = err.message;
    return {
      status: 'disconnected',
      connected: false,
      driver: 'pg (node-postgres)',
      host: config.timescale.host,
      port: config.timescale.port,
      database: config.timescale.database,
      lastError: err.message,
      lastChecked: statusState.lastChecked,
      stocksCount: 0,
      statementsCount: 0,
      message: 'PostgreSQL / TimescaleDB server is not running on ' + config.timescale.host + ':' + config.timescale.port + '. Connection failed (' + (err.code || err.message) + ').',
    };
  }
}
