import { Router } from 'express';
import {
  getAngelOneStatus,
  configureAngelOne,
  fetchAngelQuote,
  fetchAngelIndices,
  generateTOTP,
} from '../services/angelOneService.js';

const router = Router();

router.get('/status', (req, res) => {
  res.json({ success: true, data: getAngelOneStatus() });
});

router.post('/configure', (req, res) => {
  const updatedStatus = configureAngelOne(req.body || {});
  res.json({ success: true, message: 'Angel One SmartAPI configuration updated', data: updatedStatus });
});

router.get('/totp', (req, res) => {
  const secret = req.query.secret || process.env.ANGEL_TOTP_SECRET;
  if (!secret) {
    return res.status(400).json({ success: false, error: 'TOTP secret not provided' });
  }
  const code = generateTOTP(secret);
  res.json({ success: true, totp: code });
});

router.get('/quote', async (req, res) => {
  const symbol = req.query.symbol || 'RELIANCE';
  const exchange = req.query.exchange || 'NSE';
  const quote = await fetchAngelQuote(symbol, exchange);
  if (!quote) {
    return res.status(404).json({
      success: false,
      message: `No quote from Angel One SmartAPI for ${symbol} or credentials not configured`,
    });
  }
  res.json({ success: true, data: quote });
});

router.get('/indices', async (req, res) => {
  const indices = await fetchAngelIndices();
  if (!indices) {
    return res.status(404).json({
      success: false,
      message: 'Indices unavailable or Angel One session not active',
    });
  }
  res.json({ success: true, data: indices });
});

export default router;
