import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateTOTP,
  getAngelOneStatus,
  configureAngelOne,
  resolveInstrument,
  fetchAngelQuote,
  fetchAngelIndices,
} from '../src/services/angelOneService.js';

test('1. Angel One TOTP Generator: RFC 6238 Base32 HMAC-SHA1 Output', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const totp = generateTOTP(secret);
  assert.equal(typeof totp, 'string');
  assert.equal(totp.length, 6, 'TOTP must be exactly 6 digits');
  assert.match(totp, /^\d{6}$/, 'TOTP must consist only of digits');
});

test('2. Angel One Status: Reports readiness, full mode, multi-exchange support', () => {
  const status = getAngelOneStatus();
  assert.ok(status);
  assert.deepEqual(status.exchangesSupported, ['NSE', 'BSE', 'MCX']);
  assert.equal(status.quoteMode, 'FULL (Mode 3 SNAP_QUOTE)');
  assert.equal(typeof status.isConfigured, 'boolean');
});

test('3. Angel One Instrument Resolver: Multi-Exchange Tokens (NSE, BSE, MCX)', async () => {
  // Numeric 6-digit BSE Scrip code
  const bseCode = await resolveInstrument('500325');
  assert.deepEqual(bseCode, { exchange: 'BSE', token: '500325' });

  // Predefined Benchmarks
  const nifty = await resolveInstrument('NIFTY');
  assert.deepEqual(nifty, { exchange: 'NSE', token: '99926000' });

  const sensex = await resolveInstrument('SENSEX');
  assert.deepEqual(sensex, { exchange: 'BSE', token: '99919000' });

  const bankNifty = await resolveInstrument('BANKNIFTY');
  assert.deepEqual(bankNifty, { exchange: 'NSE', token: '99926009' });

  const indiaVix = await resolveInstrument('INDIAVIX');
  assert.deepEqual(indiaVix, { exchange: 'NSE', token: '99926017' });

  // MCX Commodities
  const gold = await resolveInstrument('GOLD');
  assert.equal(gold.exchange, 'MCX');

  const crude = await resolveInstrument('CRUDEOIL');
  assert.equal(crude.exchange, 'MCX');
});

test('4. Graceful Fallback on Standby (Unauthenticated)', async () => {
  // Without live credentials, methods return null safely without throwing
  const quote = await fetchAngelQuote('RELIANCE');
  assert.equal(quote, null);

  const indices = await fetchAngelIndices();
  assert.equal(indices, null);
});
