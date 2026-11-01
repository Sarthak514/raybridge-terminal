import { Router } from 'express';
import marketRoutes from './marketRoutes.js';
import stockRoutes from './stockRoutes.js';
import filingRoutes from './filingRoutes.js';
import upstoxRoutes from './upstoxRoutes.js';
import angelRoutes from './angelRoutes.js';
import databaseRoutes from './databaseRoutes.js';
import terminalRoutes from './terminalRoutes.js';
import xbrlRoutes from './xbrlRoutes.js';
import { handleGatewayQuote } from '../controllers/stockController.js';
import { checkTimescaleHealth } from '../db/timescale.js';
import { checkRedisHealth } from '../db/redis.js';

const router = Router();

// Health check endpoint with TimescaleDB & Upstash Redis status
router.get('/health', async (req, res) => {
  const timescale = await checkTimescaleHealth();
  const redis = await checkRedisHealth();

  res.json({
    status: 'ok',
    service: 'RayBridge Institutional Terminal Live API Gateway',
    version: '19.0.0',
    providers: ['XBRL Terminal Engine (Statutory Filings)', 'Upstox API v2 (Live CMP)'],
    databaseArchitecture: {
      historicalEngine: 'TimescaleDB / NeonDB (Statutory Filings Hypertable - Driver: pg)',
      speedLayer: 'Transient In-Memory Cache (TTL: 60s) & Upstash Redis',
      timescaleStatus: timescale.status,
      redisStatus: redis.status,
    },
    timescale,
    redis,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Gateway quote endpoint
router.get('/v2/quote', handleGatewayQuote);

// Mount Sub-routes
router.use('/terminal', terminalRoutes);
router.use('/market', marketRoutes);
router.use('/stocks', stockRoutes);
router.use('/filings', filingRoutes);
router.use('/upstox', upstoxRoutes);
router.use('/angel', angelRoutes);
router.use('/db', databaseRoutes);
router.use('/xbrl', xbrlRoutes);

export default router;
