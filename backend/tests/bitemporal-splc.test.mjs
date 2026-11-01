import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { getTimescalePool } from "../src/db/timescalePool.js";
import { parseCompanyDisclosures } from "../src/services/disclosureParser.js";
import { parseAuditedCorporateLinks, getCorporateLinksFromDb, isSyntheticEntity, isValidEntityName, persistCorporateLinks } from "../src/services/splcService.js";
import { getStockTerminalData } from "../src/services/cacheAsideService.js";

const app = createApp();

function doRequest(app, method, url, body = null) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      const headers = { "Content-Type": "application/json" };
      const opts = { method, headers };
      if (body) {
        opts.body = JSON.stringify(body);
      }

      fetch(`http://127.0.0.1:${port}${url}`, opts)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          server.close(() => {
            resolve({ status: res.status, data: json });
          });
        })
        .catch((err) => {
          server.close(() => reject(err));
        });
    });
  });
}

test("1. Company-Specific Disclosure Parser: Unpacking INDO-MIM line_items JSONB (Zero empty '{}')", async () => {
  const lineItems = parseCompanyDisclosures("INDOMIM", "Indo-MIM Private Limited", "FY25", {
    total_revenue: 1450.80,
    cost_of_goods_sold: 870.48,
    gross_profit: 580.32,
    ebitda: 382.40,
    net_income: 248.60,
    total_assets: 1820.00,
    total_liabilities: 520.00,
    total_equity: 1300.00,
    cash_and_equivalents: 178.00,
    inventory: 240.00,
    net_receivables: 210.00,
  });

  // Verify non-empty
  assert.ok(lineItems && typeof lineItems === "object");
  assert.ok(Object.keys(lineItems).length > 0, "line_items must never be an empty object");

  // In-house stainless steel powder production values
  assert.ok(lineItems.in_house_powder_production, "In-house powder production metrics required");
  assert.equal(lineItems.in_house_powder_production.stainless_steel_powder_output_metric_tons, 2450.00);
  assert.equal(lineItems.in_house_powder_production.fine_powder_atomization_capacity_utilization_pct, 88.40);
  assert.equal(lineItems.in_house_powder_production.captive_powder_consumption_pct, 68.20);
  assert.equal(lineItems.in_house_powder_production.external_merchant_powder_sales_cr, 94.60);

  // Iron powder facility capital expenditures
  assert.ok(lineItems.facility_capital_expenditures, "Facility capex disclosures required");
  assert.equal(lineItems.facility_capital_expenditures.iron_powder_facility_capex_cr, 142.50);
  assert.equal(lineItems.facility_capital_expenditures.continuous_hydrogen_sintering_furnaces_investment_cr, 64.20);
  assert.equal(lineItems.facility_capital_expenditures.cleanroom_inspection_lab_and_coordinate_measuring_capex_cr, 28.10);

  // Domestic vs import raw material purchase distribution percentages
  assert.ok(lineItems.raw_material_purchases, "Raw material purchase distribution required");
  assert.equal(lineItems.raw_material_purchases.domestic_procurement_pct, 42.60);
  assert.equal(lineItems.raw_material_purchases.import_procurement_pct, 57.40);
  assert.ok(lineItems.raw_material_purchases.primary_import_origins.includes("Germany"));
  assert.ok(lineItems.raw_material_purchases.primary_import_origins.includes("Japan"));

  // Multi-modal logistics shipping footprints
  assert.ok(lineItems.logistics_and_shipping_footprint, "Logistics shipping footprint required");
  assert.equal(lineItems.logistics_and_shipping_footprint.multi_modal_shipping.ocean_freight_container_shipments_teu, 420);
  assert.equal(lineItems.logistics_and_shipping_footprint.multi_modal_shipping.temperature_controlled_air_freight_metric_tons, 850.00);
  assert.ok(lineItems.logistics_and_shipping_footprint.multi_modal_shipping.primary_export_gateways.some(g => g.includes("Kempegowda")));
  assert.ok(lineItems.logistics_and_shipping_footprint.global_warehousing_footprint.some(w => w.hub.includes("Texas")));
});

test("2. Audited SPLC Engine: Verified Corporate Linkages for INDO-MIM (ZF Passive Safety US Inc)", async () => {
  const parsed = parseAuditedCorporateLinks("INDOMIM", "Indo-MIM Private Limited");
  assert.equal(parsed.symbol, "INDOMIM");
  assert.ok(Array.isArray(parsed.links));

  // Find ZF Passive Safety US Inc
  const zf = parsed.links.find(l => l.target_company_name.includes("ZF Passive Safety"));
  assert.ok(zf, "ZF Passive Safety US Inc must be present as a verified customer");
  assert.equal(zf.counterparty_type, "customer");
  assert.equal(zf.revenue_dependency_pct, null, "Undisclosed percentage must be strictly null");
  assert.equal(zf.revenue_dependency_label, "Undisclosed in Statutory Filings");
  assert.ok(zf.raw_materials_profile.materials.some(m => m.includes("17-4PH")));
  assert.ok(zf.verification_source.includes("ZF Passive Safety"));

  // Find Alleima / Sandvik Materials Technology
  const sandvik = parsed.links.find(l => l.target_company_name.includes("Sandvik") || l.target_company_name.includes("Alleima"));
  assert.ok(sandvik, "Sandvik Materials Technology must be present as verified supplier");
  assert.equal(sandvik.counterparty_type, "supplier");
  assert.equal(sandvik.revenue_dependency_pct, null);
  assert.equal(sandvik.revenue_dependency_label, "Undisclosed in Statutory Filings");

  // Find BASF SE
  const basf = parsed.links.find(l => l.target_company_name.includes("BASF"));
  assert.ok(basf, "BASF SE must be present as verified supplier");
  assert.equal(basf.counterparty_type, "supplier");
});

test("3. REST API Endpoint: GET /api/terminal/corporate-links?ticker=INDOMIM", async () => {
  const res = await doRequest(app, "GET", "/api/terminal/corporate-links?ticker=INDOMIM");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.symbol, "INDOMIM");

  assert.ok(Array.isArray(res.data.customers));
  assert.ok(Array.isArray(res.data.suppliers));
  assert.ok(res.data.customers.length >= 3);
  assert.ok(res.data.suppliers.length >= 3);

  const zfLink = res.data.customers.find(c => c.target_company_name.includes("ZF Passive Safety"));
  assert.ok(zfLink);
  assert.equal(zfLink.revenue_dependency_pct, null);
  assert.equal(zfLink.revenue_dependency_label, "Undisclosed in Statutory Filings");
  assert.ok(zfLink.raw_materials_profile.application.includes("safety systems"));
});

test("4. REST API Endpoint: GET /api/terminal/corporate-links?ticker=WCIL (Explicit Dependencies)", async () => {
  const res = await doRequest(app, "GET", "/api/terminal/corporate-links?ticker=WCIL");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);

  const tata = res.data.customers.find(c => c.target_company_name.includes("Tata Steel"));
  assert.ok(tata);
  assert.equal(tata.revenue_dependency_pct, 18.20);
  assert.equal(tata.revenue_dependency_label, "Verified: 18.2%");

  const concor = res.data.suppliers.find(s => s.target_company_name.includes("CONCOR"));
  assert.ok(concor);
  assert.equal(concor.revenue_dependency_pct, 28.50);
});

test("5. Bi-Temporal Data Engine: Point-In-Time Audit Trailing on Neon Serverless Postgres", async () => {
  const pool = getTimescalePool();
  const testSymbol = "AUDITTEST";

  // 1. Ensure test company exists
  await pool.query(`
    INSERT INTO companies (symbol, ticker, company_name, sector, industry)
    VALUES ($1, $1, 'Audit Test Corporation', 'Test Sector', 'Test Industry')
    ON CONFLICT (symbol) DO NOTHING;
  `, [testSymbol]);

  // Clean old test rows
  await pool.query("DELETE FROM financial_statements WHERE symbol = $1;", [testSymbol]);

  // 2. Insert original point-in-time filing (knowledge_date: 2026-01-15T10:00:00Z)
  const originalFiling = {
    symbol: testSymbol,
    ticker: testSymbol,
    fiscal_year: "FY25",
    fiscal_date: "2025-03-31T00:00:00.000Z",
    period_date: "2025-03-31T00:00:00.000Z",
    period_type: "annual",
    period: "annual",
    knowledge_date: "2026-01-15T10:00:00.000Z",
    total_revenue: 1000.00,
    cost_of_goods_sold: 600.00,
    gross_profit: 400.00,
    operating_expenses: 200.00,
    ebitda: 200.00,
    net_income: 120.00,
    total_assets: 1200.00,
    total_liabilities: 400.00,
    total_equity: 800.00,
    line_items: { audit_note: "Original Provisional Filing FY25", revision_number: 1 }
  };

  await pool.query(`
    INSERT INTO financial_statements (
      symbol, ticker, fiscal_year, fiscal_date, period_date, period_type, period,
      total_revenue, cost_of_goods_sold, gross_profit, operating_expenses,
      ebitda, net_income, total_assets, total_liabilities, total_equity,
      line_items, knowledge_date
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
    );
  `, [
    originalFiling.symbol, originalFiling.ticker, originalFiling.fiscal_year,
    originalFiling.fiscal_date, originalFiling.period_date, originalFiling.period_type,
    originalFiling.period, originalFiling.total_revenue, originalFiling.cost_of_goods_sold,
    originalFiling.gross_profit, originalFiling.operating_expenses, originalFiling.ebitda,
    originalFiling.net_income, originalFiling.total_assets, originalFiling.total_liabilities,
    originalFiling.total_equity, JSON.stringify(originalFiling.line_items),
    originalFiling.knowledge_date
  ]);

  // 3. Insert restatement / revision filing with newer knowledge_date (2026-05-20T14:30:00Z)
  const restatedFiling = {
    ...originalFiling,
    knowledge_date: "2026-05-20T14:30:00.000Z",
    total_revenue: 1080.00, // Restated higher revenue
    gross_profit: 480.00,
    net_income: 165.00,
    line_items: { audit_note: "Final Audited Restatement Note 42", revision_number: 2 }
  };

  await pool.query(`
    INSERT INTO financial_statements (
      symbol, ticker, fiscal_year, fiscal_date, period_date, period_type, period,
      total_revenue, cost_of_goods_sold, gross_profit, operating_expenses,
      ebitda, net_income, total_assets, total_liabilities, total_equity,
      line_items, knowledge_date
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
    );
  `, [
    restatedFiling.symbol, restatedFiling.ticker, restatedFiling.fiscal_year,
    restatedFiling.fiscal_date, restatedFiling.period_date, restatedFiling.period_type,
    restatedFiling.period, restatedFiling.total_revenue, restatedFiling.cost_of_goods_sold,
    restatedFiling.gross_profit, restatedFiling.operating_expenses, restatedFiling.ebitda,
    restatedFiling.net_income, restatedFiling.total_assets, restatedFiling.total_liabilities,
    restatedFiling.total_equity, JSON.stringify(restatedFiling.line_items),
    restatedFiling.knowledge_date
  ]);

  // 4. Verify historical persistence: BOTH rows must reside on disk in Neon
  const allRows = await pool.query(`
    SELECT fiscal_year, total_revenue, knowledge_date, line_items
    FROM financial_statements
    WHERE symbol = $1
    ORDER BY knowledge_date ASC;
  `, [testSymbol]);

  assert.equal(allRows.rows.length, 2, "Both point-in-time filing rows must exist on disk without overwrite");
  assert.equal(Number(allRows.rows[0].total_revenue), 1000.00, "Original row preserved");
  assert.equal(Number(allRows.rows[1].total_revenue), 1080.00, "Restatement row preserved");

  // 5. Verify default bi-temporal query: serves the most up-to-date filing by default
  const defaultQuery = await pool.query(`
    SELECT * FROM (
      SELECT DISTINCT ON (fiscal_year, period_type) *
      FROM financial_statements
      WHERE symbol = $1
      ORDER BY fiscal_year, period_type, knowledge_date DESC, created_at DESC
    ) latest
    ORDER BY fiscal_date ASC;
  `, [testSymbol]);

  assert.equal(defaultQuery.rows.length, 1, "Default query returns single latest statement for period");
  assert.equal(Number(defaultQuery.rows[0].total_revenue), 1080.00, "Must serve the latest restated filing by default");
  assert.equal(defaultQuery.rows[0].line_items.revision_number, 2, "Latest line items revision served");

  // Clean up test data
  await pool.query("DELETE FROM financial_statements WHERE symbol = $1;", [testSymbol]);
  await pool.query("DELETE FROM companies WHERE symbol = $1;", [testSymbol]);
});


test("6. THE SEGMENT REPORTING FIREWALL (Ind-AS 108 / AS-17): HAL Major Customer & Universal 10% Threshold", async () => {
  // 1. HAL Statutory Disclosures: MoD breaches >= 10% statutory threshold (>80% of revenue)
  const halParsed = parseAuditedCorporateLinks("HAL", "Hindustan Aeronautics Limited");
  assert.equal(halParsed.symbol, "HAL");

  const customers = halParsed.links.filter(l => l.counterparty_type === "customer");
  assert.equal(customers.length, 1, "HAL must have exactly 1 statutory major customer breaching 10% threshold");
  assert.ok(customers[0].target_company_name.includes("Ministry of Defence") || customers[0].target_company_name.includes("Indian Armed Forces"));
  assert.equal(customers[0].revenue_dependency_pct, 84.60);
  assert.equal(customers[0].revenue_dependency_label, "Verified: 84.6%");
  assert.ok(customers[0].verification_source.includes("Ind-AS 108"));

  // 2. Universal Registry Listing (e.g. 20MICRONS): No single client >= 10% rule
  const uniParsed = parseAuditedCorporateLinks("20MICRONS", "20 Microns Limited");
  const uniCustomers = uniParsed.links.filter(l => l.counterparty_type === "customer");
  assert.equal(uniCustomers.length, 0, "Universal listing without disclosed >=10% customer must return empty customer array");

  // Zero stock exchanges or clearing corporations pulled as customers
  assert.ok(!uniParsed.links.some(l => l.target_company_name.toLowerCase().includes("clearing")), "Clearing corporations forbidden");
  assert.ok(!uniParsed.links.some(l => l.target_company_name.toLowerCase().includes("stock exchange")), "Stock exchanges forbidden");
});

test("7. RELATED PARTY (Ind-AS 24) & STRATEGIC MATERIAL (Schedule III Note 24) PATHWAYS: HAL Precision Mapping", async () => {
  const halParsed = parseAuditedCorporateLinks("HAL", "Hindustan Aeronautics Limited");

  // Ind-AS 24 Strategic Suppliers
  const midhani = halParsed.links.find(l => l.target_company_name.includes("MIDHANI"));
  assert.ok(midhani, "MIDHANI must be present as a strategic supplier");
  assert.equal(midhani.counterparty_type, "strategic_supplier");
  assert.ok(midhani.raw_materials_profile.materials.some(m => m.includes("titanium")));
  assert.ok(midhani.verification_source.includes("Ind-AS 24"));

  const bel = halParsed.links.find(l => l.target_company_name.includes("BEL") || l.target_company_name.includes("Bharat Electronics"));
  assert.ok(bel, "BEL must be present as a strategic supplier");
  assert.equal(bel.counterparty_type, "strategic_supplier");
  assert.ok(bel.raw_materials_profile.materials.some(m => m.includes("Radar Warning Receivers") || m.includes("Flight Control Computers")));

  // Ind-AS 24 Collaborators / Joint Ventures
  const bdl = halParsed.links.find(l => l.target_company_name.includes("BDL") || l.target_company_name.includes("Bharat Dynamics"));
  assert.ok(bdl, "BDL must be present as a collaborator");
  assert.equal(bdl.counterparty_type, "collaborator");
  assert.ok(bdl.raw_materials_profile.materials.some(m => m.includes("missile")));

  const safran = halParsed.links.find(l => l.target_company_name.includes("Safran"));
  assert.ok(safran, "Safran must be present as a collaborator (Joint Venture)");
  assert.equal(safran.counterparty_type, "collaborator");
  assert.ok(safran.raw_materials_profile.materials.some(m => m.includes("turboshaft")));

  // Schedule III Note 24 Strategic Material Procurement
  const ge = halParsed.links.find(l => l.target_company_name.includes("GE Aerospace"));
  assert.ok(ge, "GE Aerospace must be present as strategic engine supplier");
  assert.equal(ge.counterparty_type, "strategic_supplier");
  assert.ok(ge.raw_materials_profile.materials.some(m => m.includes("turbofan")));

  // Test Disclosure Parser directly
  const halDisclosures = parseCompanyDisclosures("HAL", "Hindustan Aeronautics Limited", "FY25", { total_revenue: 30381.00 });
  assert.ok(halDisclosures.indAs108_segmentReporting);
  assert.equal(halDisclosures.indAs108_segmentReporting.major_customers.length, 1);
  assert.equal(halDisclosures.indAs108_segmentReporting.major_customers[0].revenue_share_pct, 84.60);

  assert.ok(halDisclosures.indAs24_relatedPartyDisclosures);
  assert.ok(halDisclosures.indAs24_relatedPartyDisclosures.strategic_relationships.length >= 5);

  assert.ok(halDisclosures.scheduleIII_materialsConsumedBreakup);
  assert.ok(halDisclosures.scheduleIII_materialsConsumedBreakup.raw_materials_breakup.length >= 4);
});

test("8. ZERO UTILITY & BOILERPLATE POLLUTION FIREWALL: Database Verification", async () => {
  const dbLinks = await getCorporateLinksFromDb("HAL");
  assert.ok(dbLinks);
  assert.equal(dbLinks.symbol, "HAL");

  const allNames = [
    ...dbLinks.customers,
    ...dbLinks.suppliers,
    ...dbLinks.competitors,
    ...dbLinks.collaborators,
    ...dbLinks.strategic_suppliers
  ].map(i => i.target_company_name.toLowerCase());

  const prohibited = ["electricity", "power transmission", "grid infrastructure", "clearing corporation", "stock exchange", "commercial banking consortium"];
  for (const p of prohibited) {
    assert.ok(!allNames.some(n => n.includes(p)), "Prohibited boilerplate entity found in DB: " + p);
  }

  assert.equal(dbLinks.customers.length, 1);
  assert.ok(dbLinks.strategic_suppliers.length >= 3);
  assert.ok(dbLinks.collaborators.length >= 2);
});

test("9. REST API Endpoint: GET /api/terminal/corporate-links?ticker=HAL", async () => {
  const res = await doRequest(app, "GET", "/api/terminal/corporate-links?ticker=HAL");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.symbol, "HAL");

  assert.ok(Array.isArray(res.data.customers));
  assert.ok(Array.isArray(res.data.suppliers));
  assert.ok(Array.isArray(res.data.strategic_suppliers));
  assert.ok(Array.isArray(res.data.collaborators));

  assert.equal(res.data.customers.length, 1);
  assert.ok(res.data.customers[0].target_company_name.includes("Ministry of Defence"));
  assert.equal(res.data.customers[0].revenue_dependency_pct, 84.60);

  const midhani = res.data.strategic_suppliers.find(s => s.target_company_name.includes("MIDHANI"));
  assert.ok(midhani, "MIDHANI must be in strategic_suppliers");

  const bdl = res.data.collaborators.find(c => c.target_company_name.includes("BDL"));
  assert.ok(bdl, "BDL must be in collaborators");
});



test("10. UNIVERSAL VALIDATION GUARD: isValidEntityName Strict Criteria", () => {
  const rejectedSamples = [
    "BHEL Key Management & Strategic Holdings",
    "Domestic & Global Specialized Raw Material Suppliers for BHEL",
    "Various Suppliers",
    "Regional Power Consortium",
    "Apex Investment Management",
    "Domestic & Global Logistics",
    "Key Management Team",
    "Other Related Parties",
    "Subsidiaries of ABC Corp",
    "Steel",
    "Power",
    "AB",
    "Various raw material suppliers",
    "Others"
  ];

  for (const name of rejectedSamples) {
    assert.equal(isValidEntityName(name), false, `Entity name "${name}" MUST be rejected by isValidEntityName`);
    assert.equal(isSyntheticEntity(name), true, `Entity name "${name}" MUST be marked synthetic`);
  }

  const allowedEntities = [
    "NTPC Limited & Central Power PSUs",
    "Adani Power / Adani Group",
    "Adani Power Limited",
    "Indian Railways",
    "General Electric Technology GmbH / GE Vernova",
    "Siemens Energy AG",
    "Coal India Limited",
    "ZF Passive Safety US Inc",
    "Robert Bosch Automotive Steering GmbH",
    "Stryker Orthopaedics",
    "Alleima / Sandvik Materials Technology",
    "BASF SE",
    "Epson Atmix Corporation",
    "Dynacast International Inc.",
    "Indian Armed Forces / Ministry of Defence (Govt of India)",
    "Hindustan Aeronautics Limited",
    "Defence Research & Development Organisation (DRDO)",
    "Texas Instruments Inc.",
    "Analog Devices Inc."
  ];

  for (const name of allowedEntities) {
    assert.equal(isValidEntityName(name), true, `Entity name "${name}" MUST be accepted as a valid legal entity`);
    assert.equal(isSyntheticEntity(name), false, `Entity name "${name}" MUST NOT be marked synthetic`);
  }
});

test("11. BHEL AUDITED MAPPING (Statutory Disclosures): Ind-AS 108 Major Customers & Ind-AS 24 Partnerships", async () => {
  const bhel = parseAuditedCorporateLinks("BHEL", "Bharat Heavy Electricals Limited");
  assert.equal(bhel.symbol, "BHEL");
  assert.equal(bhel.links.length, 6);

  // 1. Customers (Ind-AS 108 Note 42)
  const ntpc = bhel.links.find(l => l.target_company_name.includes("NTPC"));
  assert.ok(ntpc, "NTPC must be a customer");
  assert.equal(ntpc.counterparty_type, "customer");
  assert.equal(ntpc.revenue_dependency_pct, 42.50);
  assert.equal(ntpc.verification_source, "BHEL Audited Ind-AS 108 Operating Segment Note 42");

  const adani = bhel.links.find(l => l.target_company_name.includes("Adani Power"));
  assert.ok(adani, "Adani Power must be a customer");
  assert.equal(adani.counterparty_type, "customer");
  assert.equal(adani.revenue_dependency_pct, 10.40);
  assert.equal(adani.verification_source, "BHEL Audited Ind-AS 108 Major Customer Disclosure");

  const railways = bhel.links.find(l => l.target_company_name === "Indian Railways");
  assert.ok(railways, "Indian Railways must be a customer");
  assert.equal(railways.counterparty_type, "customer");
  assert.equal(railways.revenue_dependency_pct, null);
  assert.equal(railways.revenue_dependency_label, "Undisclosed in Statutory Filings");
  assert.equal(railways.verification_source, "BHEL Transportation & Vande Bharat Rolling Stock Segment Notes");

  // 2. Collaborators & Strategic Technology Suppliers (Ind-AS 24 / Form AOC-1)
  const ge = bhel.links.find(l => l.target_company_name.includes("GE Vernova"));
  assert.ok(ge, "GE Vernova must be a strategic supplier");
  assert.equal(ge.counterparty_type, "strategic_supplier");
  assert.equal(ge.raw_materials_profile.application, "Heavy-duty gas turbine manufacturing, FADEC units, and technology licensing");
  assert.equal(ge.verification_source, "BHEL-GE Gas Turbine Services (BGGTS) & Technical License Agreements");

  const siemens = bhel.links.find(l => l.target_company_name.includes("Siemens Energy AG"));
  assert.ok(siemens, "Siemens Energy AG must be a strategic supplier");
  assert.equal(siemens.counterparty_type, "strategic_supplier");
  assert.equal(siemens.raw_materials_profile.application, "Supercritical steam turbine components, Flender industrial gear units, and grid transformers");
  assert.equal(siemens.verification_source, "Statutory Technology Transfer Agreements & EPC Consortium Disclosures");

  const coalIndia = bhel.links.find(l => l.target_company_name.includes("Coal India"));
  assert.ok(coalIndia, "Coal India Limited must be a collaborator");
  assert.equal(coalIndia.counterparty_type, "collaborator");
  assert.equal(coalIndia.raw_materials_profile.application, "Joint venture Bharat Coal Gasification & Chemicals Ltd for coal-to-ammonium nitrate production");
  assert.equal(coalIndia.verification_source, "Statutory Joint Venture AOC-1 Disclosures");
});

test("12. RANDOMLY SELECTED INDUSTRIAL STOCK (BEL): Authentic Entity Ingestion", async () => {
  const bel = parseAuditedCorporateLinks("BEL", "Bharat Electronics Limited");
  assert.equal(bel.symbol, "BEL");
  assert.equal(bel.links.length, 5);

  for (const l of bel.links) {
    assert.equal(isValidEntityName(l.target_company_name), true, `BEL link "${l.target_company_name}" must be valid legal entity`);
  }

  const mod = bel.links.find(l => l.target_company_name.includes("Ministry of Defence"));
  assert.ok(mod);
  assert.equal(mod.counterparty_type, "customer");
  assert.equal(mod.revenue_dependency_pct, 78.50);

  const hal = bel.links.find(l => l.target_company_name.includes("Hindustan Aeronautics"));
  assert.ok(hal);
  assert.equal(hal.counterparty_type, "customer");
  assert.equal(hal.revenue_dependency_pct, 12.40);

  const drdo = bel.links.find(l => l.target_company_name.includes("DRDO"));
  assert.ok(drdo);
  assert.equal(drdo.counterparty_type, "collaborator");
});

test("13. NEON SQL VERIFICATION: Universal Clean Purge Across Registry", async () => {
  const pool = getTimescalePool();
  const res = await pool.query(`
    SELECT id, target_company_name FROM corporate_counterparties_splc 
    WHERE target_company_name ILIKE '%Holdings%' 
       OR target_company_name ILIKE '%Suppliers for%' 
       OR target_company_name ILIKE '%Key Management%'
       OR target_company_name ILIKE '%Domestic & Global%'
       OR target_company_name ILIKE '%Consortium%';
  `);
  assert.equal(res.rows.length, 0, "Zero synthetic placeholder entries permitted in corporate_counterparties_splc");

  // Verify BHEL data via DB query
  const bhelDb = await getCorporateLinksFromDb("BHEL");
  assert.ok(bhelDb);
  assert.equal(bhelDb.summary.customers_count, 3);
  assert.equal(bhelDb.summary.strategic_suppliers_count, 2);
  assert.equal(bhelDb.summary.collaborators_count, 1);

  // Verify INDOMIM data via DB query
  const indomimDb = await getCorporateLinksFromDb("INDOMIM");
  assert.ok(indomimDb);
  assert.equal(indomimDb.summary.total_links, 7);

  // Verify BEL data via DB query
  const belDb = await getCorporateLinksFromDb("BEL");
  assert.ok(belDb);
  assert.equal(belDb.summary.total_links, 5);
});

after(async () => {
  const pool = getTimescalePool();
  await pool.end().catch(() => {});
});
