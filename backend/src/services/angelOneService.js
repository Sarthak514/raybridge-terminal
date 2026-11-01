/**
 * Angel One SmartAPI Service (Full Mode 3 / SNAP_QUOTE)
 * Multi-Exchange Equities (NSE & BSE), Indices & MCX Commodities
 * RFC 6238 TOTP Generator, Scrip Master Indexer, Live Quote Streaming
 * Isolated from XBRL extraction engine.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTimescalePool } from '../db/timescalePool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const SCRIP_MASTER_PATH = path.join(DATA_DIR, 'OpenAPIScripMaster.json');

// Configuration holder
let angelConfig = {
  apiKey: process.env.ANGEL_API_KEY || '',
  clientCode: process.env.ANGEL_CLIENT_CODE || '',
  pin: process.env.ANGEL_PIN || process.env.ANGEL_PASSWORD || '',
  totpSecret: process.env.ANGEL_TOTP_SECRET || '',
  baseUrl: 'https://apiconnect.angelone.in',
};

// Cached session state
let sessionState = {
  jwtToken: null,
  refreshToken: null,
  feedToken: null,
  expiresAt: 0,
};

// In-memory scrip token indices
let scripMasterCache = {
  loaded: false,
  timestamp: 0,
  nseEquities: new Map(), // symbol -> token
  bseEquities: new Map(), // symbol -> token
  bseByScripCode: new Map(), // scripCode -> token
  indices: {
    NIFTY: { token: '99926000', exch: 'NSE', name: 'NSE Nifty 50 TRI' },
    BANKNIFTY: { token: '99926009', exch: 'NSE', name: 'NSE Nifty Bank' },
    SENSEX: { token: '99919000', exch: 'BSE', name: 'BSE Sensex 30' },
    INDIAVIX: { token: '99926017', exch: 'NSE', name: 'India VIX' },
  },
  commodities: {
    GOLD: { token: '559933', exch: 'MCX', name: 'Gold 24K MCX' },
    SILVER: { token: '495214', exch: 'MCX', name: 'Silver Futures MCX' },
    CRUDEOIL: { token: '584774', exch: 'MCX', name: 'Crude Oil MCX' },
  },
};

let scripMasterPromise = null;
let lastScripMasterAttempt = 0;

/**
 * Configure Angel One credentials dynamically
 */
export function configureAngelOne(credentials = {}) {
  if (credentials.apiKey) angelConfig.apiKey = credentials.apiKey;
  if (credentials.clientCode) angelConfig.clientCode = credentials.clientCode;
  if (credentials.pin) angelConfig.pin = credentials.pin;
  if (credentials.totpSecret) angelConfig.totpSecret = credentials.totpSecret;

  // Clear session if credentials changed
  sessionState.jwtToken = null;
  sessionState.expiresAt = 0;

  console.log('[AngelOne SmartAPI] Configuration updated');
  return getAngelOneStatus();
}

/**
 * Get current Angel One SmartAPI status
 */
export function getAngelOneStatus() {
  const hasKey = Boolean(angelConfig.apiKey && angelConfig.apiKey.length > 5);
  const hasClientCode = Boolean(angelConfig.clientCode && angelConfig.clientCode.length > 3);
  const hasPin = Boolean(angelConfig.pin && angelConfig.pin.length >= 4);
  const hasTotp = Boolean(angelConfig.totpSecret && angelConfig.totpSecret.length >= 10);
  const isReady = hasKey && hasClientCode && hasPin && hasTotp;
  const isSessionActive = Boolean(sessionState.jwtToken && Date.now() < sessionState.expiresAt);

  return {
    isConfigured: isReady,
    hasApiKey: hasKey,
    hasClientCode,
    hasPin,
    hasTotpSecret: hasTotp,
    isSessionActive,
    scripMasterLoaded: scripMasterCache.loaded,
    exchangesSupported: ['NSE', 'BSE', 'MCX'],
    quoteMode: 'FULL (Mode 3 SNAP_QUOTE)',
    statusText: isSessionActive
      ? 'ANGEL ONE SMARTAPI: ACTIVE (Session authenticated, Live Full Mode Feed)'
      : isReady
      ? 'ANGEL ONE SMARTAPI: READY (Credentials present, awaiting market request)'
      : 'ANGEL ONE SMARTAPI: STANDBY (Configure API Key, Client Code, PIN & TOTP Secret)',
  };
}

/**
 * Pure RFC 6238 Base32 TOTP Generator (Zero external dependencies)
 */
export function generateTOTP(secret, timeStep = 30) {
  if (!secret) return '';
  const clean = secret.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (let i = 0; i < clean.length; i++) {
    const val = alphabet.indexOf(clean[i]);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  const key = Buffer.from(bytes);
  const epoch = Math.floor(Date.now() / 1000);
  const counter = Math.floor(epoch / timeStep);
  const buf = Buffer.alloc(8);
  buf.writeBigInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000;
  return String(code).padStart(6, '0');
}

/**
 * Perform loginByPassword to acquire fresh JWT session
 */
export async function getValidSession() {
  const now = Date.now();
  if (sessionState.jwtToken && now < sessionState.expiresAt - 60000) {
    return sessionState.jwtToken;
  }

  const { apiKey, clientCode, pin, totpSecret, baseUrl } = angelConfig;
  if (!apiKey || !clientCode || !pin || !totpSecret) {
    return null;
  }

  const totp = generateTOTP(totpSecret);
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': '192.168.1.1',
    'X-ClientPublicIP': '106.193.147.98',
    'X-MACAddress': 'fe80::216e:6507:4bfe:37f9',
    'X-PrivateKey': apiKey,
  };

  const body = JSON.stringify({
    clientcode: clientCode,
    password: pin,
    totp: totp,
  });

  try {
    const res = await fetch(`${baseUrl}/rest/secure/angelbroking/user/v1/loginByPassword`, {
      method: 'POST',
      headers,
      body,
    });

    const json = await res.json();
    if (json && json.status && json.data?.jwtToken) {
      sessionState.jwtToken = json.data.jwtToken;
      sessionState.refreshToken = json.data.refreshToken;
      sessionState.feedToken = json.data.feedToken;
      // Tokens expire at end of trading day (~12 hours)
      sessionState.expiresAt = now + 12 * 3600 * 1000;
      console.log('[AngelOne SmartAPI] Login successful. Session activated.');
      return sessionState.jwtToken;
    } else {
      console.warn('[AngelOne SmartAPI] Login failed:', json?.message || json?.errorcode);
      return null;
    }
  } catch (err) {
    console.error('[AngelOne SmartAPI] Authentication error:', err.message);
    return null;
  }
}

/**
 * Initialize / Download OpenAPIScripMaster.json
 */
export async function loadScripMaster(forceRefresh = false) {
  if (scripMasterCache.loaded && !forceRefresh) {
    return scripMasterCache;
  }
  if (scripMasterPromise) {
    return scripMasterPromise;
  }
  if (!forceRefresh && Date.now() - lastScripMasterAttempt < 60000) {
    return scripMasterCache;
  }

  scripMasterPromise = (async () => {
    lastScripMasterAttempt = Date.now();
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      let rawData = null;
      const exists = fs.existsSync(SCRIP_MASTER_PATH);
      const isFresh = exists && Date.now() - fs.statSync(SCRIP_MASTER_PATH).mtimeMs < 24 * 3600 * 1000;

      if (exists && isFresh && !forceRefresh) {
        rawData = JSON.parse(fs.readFileSync(SCRIP_MASTER_PATH, 'utf-8'));
      } else {
        console.log('[AngelOne SmartAPI] Downloading OpenAPIScripMaster.json...');
        const url = 'https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json';
        const res = await fetch(url, { headers: { 'User-Agent': 'RayBridge-Terminal' } });
        if (res.ok) {
          rawData = await res.json();
          fs.writeFileSync(SCRIP_MASTER_PATH, JSON.stringify(rawData));
          console.log(`[AngelOne SmartAPI] Downloaded & cached ${rawData.length} instruments`);
        } else if (exists) {
          rawData = JSON.parse(fs.readFileSync(SCRIP_MASTER_PATH, 'utf-8'));
        }
      }

      if (Array.isArray(rawData)) {
        scripMasterCache.nseEquities.clear();
        scripMasterCache.bseEquities.clear();
        scripMasterCache.bseByScripCode.clear();

        for (const item of rawData) {
          const seg = item.exch_seg;
          const sym = item.symbol ? item.symbol.toUpperCase() : '';
          const name = item.name ? item.name.toUpperCase() : '';
          const token = String(item.token);

          if (seg === 'NSE') {
            if (sym.endsWith('-EQ')) {
              const cleanSym = sym.replace(/-EQ$/, '');
              scripMasterCache.nseEquities.set(cleanSym, token);
            }
            scripMasterCache.nseEquities.set(sym, token);
            if (name) scripMasterCache.nseEquities.set(name, token);
          } else if (seg === 'BSE') {
            scripMasterCache.bseByScripCode.set(token, token);
            if (sym) scripMasterCache.bseEquities.set(sym, token);
            if (name) scripMasterCache.bseEquities.set(name, token);
          }
        }

        scripMasterCache.loaded = true;
        scripMasterCache.timestamp = Date.now();
        console.log(
          `[AngelOne SmartAPI] Master indexed: ${scripMasterCache.nseEquities.size} NSE, ${scripMasterCache.bseEquities.size} BSE instruments`
        );
      }
    } catch (err) {
      console.warn('[AngelOne SmartAPI] Failed to parse Scrip Master:', err.message);
    } finally {
      scripMasterPromise = null;
    }
    return scripMasterCache;
  })();

  return scripMasterPromise;
}

/**
 * Resolve an instrument token and exchange given a symbol or scrip code
 */
export async function resolveInstrument(symbolOrCode, preferredExchange = 'NSE') {
  await loadScripMaster();
  const input = String(symbolOrCode || '').trim().toUpperCase();

  // 1. Check if numeric 6-digit BSE code
  if (/^\d{6}$/.test(input)) {
    return { exchange: 'BSE', token: input };
  }

  // 2. Check Index predefined
  if (scripMasterCache.indices[input]) {
    const idx = scripMasterCache.indices[input];
    return { exchange: idx.exch, token: idx.token };
  }

  // 3. Check Commodity predefined
  if (scripMasterCache.commodities[input]) {
    const c = scripMasterCache.commodities[input];
    return { exchange: c.exch, token: c.token };
  }

  // 4. Look up in preferred exchange first
  if (preferredExchange === 'BSE') {
    if (scripMasterCache.bseEquities.has(input)) {
      return { exchange: 'BSE', token: scripMasterCache.bseEquities.get(input) };
    }
    if (scripMasterCache.nseEquities.has(input)) {
      return { exchange: 'NSE', token: scripMasterCache.nseEquities.get(input) };
    }
  } else {
    // Default to NSE first, then BSE fallback
    if (scripMasterCache.nseEquities.has(input)) {
      return { exchange: 'NSE', token: scripMasterCache.nseEquities.get(input) };
    }
    if (scripMasterCache.bseEquities.has(input)) {
      return { exchange: 'BSE', token: scripMasterCache.bseEquities.get(input) };
    }
  }

  return null;
}

/**
 * Fetch Full Mode Quote (Mode: FULL) for a single symbol / scrip code
 */
export async function fetchAngelQuote(symbolOrCode, preferredExchange = 'NSE') {
  const sym = String(symbolOrCode || 'RELIANCE').trim().toUpperCase();
  const jwt = await getValidSession();
  if (!jwt) {
    return null;
  }

  const resolved = await resolveInstrument(sym, preferredExchange);
  if (!resolved) {
    console.warn(`[AngelOne SmartAPI] Unknown instrument symbol: ${sym}`);
    return null;
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': '192.168.1.1',
    'X-ClientPublicIP': '106.193.147.98',
    'X-MACAddress': 'fe80::216e:6507:4bfe:37f9',
    'X-PrivateKey': angelConfig.apiKey,
    Authorization: `Bearer ${jwt}`,
  };

  const payload = {
    mode: 'FULL',
    exchangeTokens: {
      [resolved.exchange]: [resolved.token],
    },
  };

  try {
    const res = await fetch(`${angelConfig.baseUrl}/rest/secure/angelbroking/market/v1/quote/`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (json?.status && Array.isArray(json.data?.fetched) && json.data.fetched.length > 0) {
      const q = json.data.fetched[0];
      const ltp = Number(q.ltp || 0);
      const prevClose = Number(q.close || ltp);
      const change = Number(q.netChange != null ? q.netChange : ltp - prevClose);
      const pctChange = Number(q.percentChange != null ? q.percentChange : prevClose > 0 ? (change / prevClose) * 100 : 0);

      const quote = {
        symbol: sym,
        ticker: q.tradingSymbol || sym,
        token: q.symbolToken,
        exchange: resolved.exchange,
        price: ltp,
        open: Number(q.open || ltp),
        high: Number(q.high || ltp),
        low: Number(q.low || ltp),
        prevClose,
        change,
        pctChange,
        volume: Number(q.tradeVolume || 0),
        totBuyQuant: Number(q.totBuyQuant || 0),
        totSellQuant: Number(q.totSellQuant || 0),
        fiftyTwoWeekHigh: Number(q['52WeekHigh'] || 0),
        fiftyTwoWeekLow: Number(q['52WeekLow'] || 0),
        upperCircuit: Number(q.upperCap || 0),
        lowerCircuit: Number(q.lowerCap || 0),
        depth: q.depth || null,
        isLive: true,
        source: `Angel One SmartAPI Full Mode (${resolved.exchange})`,
        timestamp: new Date().toISOString(),
      };

      // Persist to Neon DB if connected
      await persistMarketQuote(quote);

      return quote;
    }
  } catch (err) {
    console.error(`[AngelOne SmartAPI] Error fetching quote for ${sym}:`, err.message);
  }

  return null;
}

/**
 * Fetch full-mode benchmark indices (Nifty, Sensex, Bank Nifty, India VIX)
 */
export async function fetchAngelIndices() {
  const jwt = await getValidSession();
  if (!jwt) return null;

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': '192.168.1.1',
    'X-ClientPublicIP': '106.193.147.98',
    'X-MACAddress': 'fe80::216e:6507:4bfe:37f9',
    'X-PrivateKey': angelConfig.apiKey,
    Authorization: `Bearer ${jwt}`,
  };

  const payload = {
    mode: 'FULL',
    exchangeTokens: {
      NSE: ['99926000', '99926009', '99926017'],
      BSE: ['99919000'],
    },
  };

  try {
    const res = await fetch(`${angelConfig.baseUrl}/rest/secure/angelbroking/market/v1/quote/`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (json?.status && Array.isArray(json.data?.fetched)) {
      const fetched = json.data.fetched;
      const map = {};
      fetched.forEach(item => {
        map[String(item.symbolToken)] = item;
      });

      const tokenToKey = {
        '99926000': 'NIFTY',
        '99926009': 'BANKNIFTY',
        '99926017': 'INDIAVIX',
        '99919000': 'SENSEX',
      };

      const results = [];
      for (const [tok, key] of Object.entries(tokenToKey)) {
        const item = map[tok];
        if (item) {
          const ltp = Number(item.ltp || 0);
          const prevClose = Number(item.close || ltp);
          const change = Number(item.netChange != null ? item.netChange : ltp - prevClose);
          const pctChange = Number(item.percentChange != null ? item.percentChange : prevClose > 0 ? (change / prevClose) * 100 : 0);

          results.push({
            key,
            symbol: item.tradingSymbol || key,
            name: scripMasterCache.indices[key]?.name || key,
            price: ltp,
            open: Number(item.open || ltp),
            high: Number(item.high || ltp),
            low: Number(item.low || ltp),
            prevClose,
            change,
            pctChange,
            isLive: true,
            source: 'Angel One SmartAPI Live Index Feed',
          });
        }
      }

      return results;
    }
  } catch (err) {
    console.warn('[AngelOne SmartAPI] Error fetching indices:', err.message);
  }

  return null;
}

/**
 * Persist market quote to market_quotes_latest in DB
 */
async function persistMarketQuote(quote) {
  try {
    const pool = getTimescalePool();
    if (!pool || !quote || !quote.symbol) return;

    const sym = quote.symbol.toUpperCase();
    await pool.query(
      `INSERT INTO market_quotes_latest (
        symbol, ticker, price, open_price, high_price, low_price, prev_close,
        volume, change_val, pct_change, source, is_live, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
      ON CONFLICT (symbol) DO UPDATE SET
        price = EXCLUDED.price,
        open_price = EXCLUDED.open_price,
        high_price = EXCLUDED.high_price,
        low_price = EXCLUDED.low_price,
        prev_close = EXCLUDED.prev_close,
        volume = EXCLUDED.volume,
        change_val = EXCLUDED.change_val,
        pct_change = EXCLUDED.pct_change,
        source = EXCLUDED.source,
        is_live = EXCLUDED.is_live,
        updated_at = NOW();`,
      [
        sym,
        quote.ticker || sym,
        quote.price,
        quote.open,
        quote.high,
        quote.low,
        quote.prevClose,
        quote.volume || 0,
        quote.change || 0,
        quote.pctChange || 0,
        quote.source || 'Angel One SmartAPI Full Mode',
        Boolean(quote.isLive),
      ]
    );
  } catch (_e) {}
}
