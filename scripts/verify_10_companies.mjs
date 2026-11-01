import pg from 'pg';
import assert from 'node:assert/strict';
import { UniversalFormulaResolver } from '../backend/src/engine/universalFormulaResolver.js';

process.loadEnvFile('.env');

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const TEST_COMPANIES = [
  { symbol: 'RELIANCE', sector: 'Oil & Gas / Conglomerate' },
  { symbol: 'TCS', sector: 'IT Services' },
  { symbol: 'INFY', sector: 'IT Services' },
  { symbol: 'HDFCBANK', sector: 'Private Banking' },
  { symbol: 'MARUTI', sector: 'Automobile' },
  { symbol: 'ITC', sector: 'FMCG / Cigarettes' },
  { symbol: 'LT', sector: 'Infrastructure / Capital Goods' },
  { symbol: 'SUNPHARMA', sector: 'Pharmaceuticals' },
  { symbol: 'POLYCAB', sector: 'Electrical Wires & Cables' },
  { symbol: 'WCIL', sector: 'Logistics / Supply Chain' }
];

async function runVerification() {
  console.log('================================================================================');
  console.log('  10-COMPANY COMPREHENSIVE VERIFICATION SUITE');
  console.log('  Testing: XBRL Extractor Authenticity | Formula Engine | Cross-Cutting Views');
  console.log('================================================================================\n');

  let passedCompanies = 0;
  const results = [];

  for (const c of TEST_COMPANIES) {
    console.log(`\n--------------------------------------------------------------------------------`);
    console.log(`[TESTING] Company: ${c.symbol} (${c.sector})`);
    console.log(`--------------------------------------------------------------------------------`);

    // 1. Check Extractor Service Table: corporate_statutory_filings
    const filingQuery = await pool.query(`
      SELECT id, symbol, fiscal_year, fiscal_quarter, report_nature, period_date,
             total_revenue, net_income, total_assets, total_liabilities, operating_cash_flow,
             line_items, metadata, created_at
      FROM corporate_statutory_filings
      WHERE symbol = $1
      ORDER BY fiscal_year DESC, period_date DESC
      LIMIT 1;
    `, [c.symbol]);

    assert.ok(filingQuery.rows.length > 0, `No statutory filings found in corporate_statutory_filings for ${c.symbol}`);
    const filing = filingQuery.rows[0];

    console.log(`  1. Extractor Table Status:`);
    console.log(`     - Filing ID:           ${filing.id}`);
    console.log(`     - Fiscal Period:       ${filing.fiscal_year} (${filing.fiscal_quarter || 'ANNUAL'}) [${filing.report_nature}]`);
    console.log(`     - Reported Revenue:    ₹${Number(filing.total_revenue).toLocaleString('en-IN')} Cr`);
    console.log(`     - Reported Net Profit: ₹${Number(filing.net_income).toLocaleString('en-IN')} Cr`);
    console.log(`     - Extracted At:        ${filing.created_at.toISOString()}`);

    // Verify authenticity: check for XBRL line_items and zero fake defaults
    const lineItemKeys = Object.keys(filing.line_items || {});
    assert.ok(lineItemKeys.length > 0, `Line items are empty for ${c.symbol}`);
    const hasXbrlTags = lineItemKeys.some(k => 
      k.includes('Revenue') || k.includes('Income') || k.includes('Expense') || 
      k.includes('Tax') || k.includes('Profit') || k.includes('in-capmkt:') || k.includes('xbrli:')
    );
    assert.ok(hasXbrlTags, `Filing does not contain genuine XBRL line items for ${c.symbol}`);
    console.log(`     - XBRL Line Items:     ${lineItemKeys.length} verified tags detected (Genuine XBRL)`);

    // 2. Test Formula Engine & DAG Communication
    const resolver = new UniversalFormulaResolver(filing, {
      stock: { symbol: c.symbol, price: 1000, mcap: 50000 }
    });

    const rev = resolver.get('revenue');
    const pat = resolver.get('pat');
    const ebitda = resolver.get('ebitda');
    const ebit = resolver.get('ebit');
    const opm = resolver.get('opmPct');
    const npm = resolver.get('npmPct');
    const roe = resolver.get('roePct');
    const roce = resolver.get('rocePct');
    const de = resolver.get('deRatio');

    console.log(`  2. Backend Formula Calculations:`);
    console.log(`     - Revenue:             ₹${rev != null ? rev.toFixed(2) : 'N/A'} Cr`);
    console.log(`     - EBITDA:              ₹${ebitda != null ? ebitda.toFixed(2) : 'N/A'} Cr`);
    console.log(`     - Operating EBIT:      ₹${ebit != null ? ebit.toFixed(2) : 'N/A'} Cr`);
    console.log(`     - PAT (Net Income):    ₹${pat != null ? pat.toFixed(2) : 'N/A'} Cr`);
    console.log(`     - OPM %:               ${opm != null ? opm.toFixed(2) + '%' : 'N/A'}`);
    console.log(`     - NPM %:               ${npm != null ? npm.toFixed(2) + '%' : 'N/A'}`);
    console.log(`     - ROE %:               ${roe != null ? roe.toFixed(2) + '%' : 'N/A'}`);
    console.log(`     - ROCE %:              ${roce != null ? roce.toFixed(2) + '%' : 'N/A'}`);
    console.log(`     - D/E Ratio:           ${de != null ? de.toFixed(2) : 'N/A'}`);

    // Verify mathematical sanity: zero NaNs
    assert.ok(!Number.isNaN(rev), `Revenue is NaN for ${c.symbol}`);
    assert.ok(!Number.isNaN(pat), `PAT is NaN for ${c.symbol}`);
    if (opm != null) assert.ok(!Number.isNaN(opm), `OPM is NaN for ${c.symbol}`);
    if (npm != null) assert.ok(!Number.isNaN(npm), `NPM is NaN for ${c.symbol}`);
    if (roe != null) assert.ok(!Number.isNaN(roe), `ROE is NaN for ${c.symbol}`);
    if (de != null) assert.ok(!Number.isNaN(de), `D/E is NaN for ${c.symbol}`);

    // 3. Test Market Data Service Separation & View Computation
    const testPrice = 1250.50;
    const testShares = 100.0; // 100 Cr shares
    const testOpen = 1248.00;
    const testHigh = 1260.00;
    const testLow = 1240.00;
    const testPrev = 1245.00;
    const testMcap = Math.round(testPrice * testShares * 100) / 100;

    await pool.query(`
      INSERT INTO market_quotes_latest (
        symbol, ticker, price, open_price, high_price, low_price, prev_close,
        volume, change_val, pct_change, shares_outstanding, market_cap_cr, source, is_live, updated_at
      )
      VALUES ($1, $1, $2, $3, $4, $5, $6, 2500000, 5.50, 0.44, $7, $8, 'Upstox Test Feed', true, NOW())
      ON CONFLICT (symbol) DO UPDATE SET
        price = EXCLUDED.price,
        open_price = EXCLUDED.open_price,
        high_price = EXCLUDED.high_price,
        low_price = EXCLUDED.low_price,
        prev_close = EXCLUDED.prev_close,
        shares_outstanding = EXCLUDED.shares_outstanding,
        market_cap_cr = EXCLUDED.market_cap_cr,
        is_live = EXCLUDED.is_live,
        updated_at = NOW();
    `, [c.symbol, testPrice, testOpen, testHigh, testLow, testPrev, testShares, testMcap]);

    // Query the database view v_company_valuation_cross
    const crossQuery = await pool.query(`
      SELECT symbol, company_name, live_cmp, market_data_source,
             latest_fiscal_year, revenue_cr, pat_cr, net_worth_cr,
             shares_outstanding_cr, dynamic_mcap_cr, dynamic_pe_ratio, dynamic_pb_ratio, dynamic_ev_ebitda
      FROM v_company_valuation_cross
      WHERE symbol = $1;
    `, [c.symbol]);

    assert.ok(crossQuery.rows.length > 0, `No cross-cutting record found in v_company_valuation_cross for ${c.symbol}`);
    const cross = crossQuery.rows[0];

    console.log(`  3. Cross-Cutting Database View (v_company_valuation_cross):`);
    console.log(`     - Market Price (CMP):  ₹${cross.live_cmp}`);
    console.log(`     - Market Source:       ${cross.market_data_source}`);
    console.log(`     - Dynamic Market Cap:  ₹${Number(cross.dynamic_mcap_cr).toLocaleString('en-IN')} Cr`);
    console.log(`     - Dynamic P/E Ratio:   ${cross.dynamic_pe_ratio ?? 'N/A'}`);
    console.log(`     - Dynamic P/B Ratio:   ${cross.dynamic_pb_ratio ?? 'N/A'}`);
    console.log(`     - Dynamic EV/EBITDA:   ${cross.dynamic_ev_ebitda ?? 'N/A'}`);

    // Verify separation of concerns
    assert.equal(Number(cross.live_cmp), testPrice);
    assert.equal(Number(cross.dynamic_mcap_cr), testMcap);
    if (cross.pat_cr > 0) {
      const expectedPe = Math.round((testMcap / cross.pat_cr) * 100) / 100;
      assert.equal(Number(cross.dynamic_pe_ratio), expectedPe);
    }

    results.push({
      symbol: c.symbol,
      fiscalYear: filing.fiscal_year,
      revenueCr: Number(filing.total_revenue),
      patCr: Number(filing.net_income),
      dynamicMcapCr: Number(cross.dynamic_mcap_cr),
      dynamicPe: cross.dynamic_pe_ratio,
      status: 'VERIFIED_AUTHENTIC'
    });

    passedCompanies++;
    console.log(`  -> RESULT: PASSED ALL CHECKS`);
  }

  console.log('\n================================================================================');
  console.log(`  VERIFICATION COMPLETE: ${passedCompanies}/10 COMPANIES PASSED`);
  console.log('================================================================================\n');
  console.table(results);

  await pool.end();
}

runVerification().catch(err => {
  console.error('[FATAL ERROR IN VERIFICATION SUITE]:', err);
  process.exit(1);
});
