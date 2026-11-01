import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getTimescalePool } from "./timescalePool.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env is loaded if running standalone without --env-file
if (!process.env.DATABASE_URL) {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const envLines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
      for (const line of envLines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const idx = trimmed.indexOf("=");
          if (idx !== -1) {
            const k = trimmed.substring(0, idx).trim();
            const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, "");
            if (!process.env[k]) process.env[k] = v;
          }
        }
      }
    }
  } catch (err) {
    // ignore
  }
}

/**
 * Server-side pattern-matching dictionary helper
 * Dynamically assigns baseline 'sector' and 'industry' based on corporate naming suffixes
 * Defaults to 'NSE Equities Market' for unmatched rows
 */
export function detectSectorAndIndustry(symbol, companyName) {
  const sym = String(symbol || "").toUpperCase();
  const name = String(companyName || "").toUpperCase();
  const combined = `${sym} ${name}`;

  // 1. Banking & Financial Institutions
  if (combined.includes("BANK") || combined.includes("BANKING")) {
    return { sector: "Financial Services", industry: "Banking & Financial Institutions" };
  }

  // 2. Asset Management, NBFCs & Financial Intermediaries
  if (
    combined.includes("FINANCE") ||
    combined.includes("FINANCIAL") ||
    combined.includes("CAPITAL") ||
    combined.includes("HOLDINGS") ||
    combined.includes("INSURANCE") ||
    combined.includes("SECURITIES") ||
    combined.includes("INVESTMENT") ||
    combined.includes("WEALTH") ||
    combined.includes("BROKING") ||
    combined.includes("HOUSING FIN") ||
    combined.includes("MUTUAL")
  ) {
    return { sector: "Financial Services", industry: "Asset Management & NBFCs" };
  }

  // 3. Healthcare, Pharmaceuticals & Biotech
  if (
    combined.includes("PHARMA") ||
    combined.includes("LABS") ||
    combined.includes("LABORATORIES") ||
    combined.includes("DRUGS") ||
    combined.includes("HEALTHCARE") ||
    combined.includes("HOSPITAL") ||
    combined.includes("BIOTECH") ||
    combined.includes("LIFE SCIENCES") ||
    combined.includes("MEDICINE") ||
    combined.includes("REMEDIES")
  ) {
    return { sector: "Healthcare & Pharmaceuticals", industry: "Pharmaceuticals & Biotechnology" };
  }

  // 4. Infrastructure, Construction & Energy Utilities
  if (
    combined.includes("INFRA") ||
    combined.includes("INFRASTRUCTURE") ||
    combined.includes("CONSTRUCT") ||
    combined.includes("ENGINEER") ||
    combined.includes("PROJECT") ||
    combined.includes("POWER") ||
    combined.includes("ENERGY") ||
    combined.includes("SOLAR") ||
    combined.includes("WIND") ||
    combined.includes("GAS") ||
    combined.includes("TRANSMISSION") ||
    combined.includes("PIPELINE")
  ) {
    return { sector: "Infrastructure & Energy", industry: "Infrastructure & Utilities" };
  }

  // 5. Information Technology & Digital Services
  if (
    combined.includes("TECH") ||
    combined.includes("TECHNOLOGY") ||
    combined.includes("SOFTWARE") ||
    combined.includes("INFO") ||
    combined.includes("DIGITAL") ||
    combined.includes("SYSTEMS") ||
    combined.includes("CYBER") ||
    combined.includes("DATA") ||
    combined.includes("TELECOM") ||
    combined.includes("COMMUNICATIONS")
  ) {
    return { sector: "Information Technology", industry: "Software & IT Services" };
  }

  // 6. Automobile & Ancillaries
  if (
    combined.includes("AUTO") ||
    combined.includes("AUTOMOBILE") ||
    combined.includes("MOTORS") ||
    combined.includes("TYRES") ||
    combined.includes("TIRES") ||
    combined.includes("VEHICLES") ||
    combined.includes("AUTO CORP")
  ) {
    return { sector: "Automobile & Ancillaries", industry: "Automotive Manufacturing" };
  }

  // 7. Metals & Industrial Mining
  if (
    combined.includes("STEEL") ||
    combined.includes("METAL") ||
    combined.includes("MINING") ||
    combined.includes("MINERALS") ||
    combined.includes("ALUMINIUM") ||
    combined.includes("COPPER") ||
    combined.includes("ZINC") ||
    combined.includes("IRON") ||
    combined.includes("FORGINGS")
  ) {
    return { sector: "Metals & Mining", industry: "Primary Metals & Industrial Mining" };
  }

  // 8. Chemicals, Fertilizers & Petrochemicals
  if (
    combined.includes("CHEM") ||
    combined.includes("CHEMICAL") ||
    combined.includes("FERT") ||
    combined.includes("FERTILIZER") ||
    combined.includes("PETRO") ||
    combined.includes("ORGANICS") ||
    combined.includes("PAINTS") ||
    combined.includes("POLYMERS")
  ) {
    return { sector: "Chemicals & Petrochemicals", industry: "Specialty & Industrial Chemicals" };
  }

  // 9. Fast Moving Consumer Goods & Retail
  if (
    combined.includes("RETAIL") ||
    combined.includes("CONSUMER") ||
    combined.includes("FOOD") ||
    combined.includes("FOODS") ||
    combined.includes("BEVERAGES") ||
    combined.includes("DAIRY") ||
    combined.includes("BREWERIES") ||
    combined.includes("SUGAR") ||
    combined.includes("TEA") ||
    combined.includes("COFFEE") ||
    combined.includes("HOTEL") ||
    combined.includes("HOSPITALITY")
  ) {
    return { sector: "Fast Moving Consumer Goods", industry: "Consumer Goods & Retail" };
  }

  // 10. Textiles & Apparel
  if (
    combined.includes("TEXT") ||
    combined.includes("TEXTILES") ||
    combined.includes("COTTON") ||
    combined.includes("SPINNING") ||
    combined.includes("SILK") ||
    combined.includes("YARN") ||
    combined.includes("MILLS") ||
    combined.includes("FASHION") ||
    combined.includes("GARMENTS")
  ) {
    return { sector: "Textiles & Apparel", industry: "Textile Manufacturing" };
  }

  // Default fallback for unmatched companies
  return { sector: "NSE Equities Market", industry: "NSE Equities Market" };
}

/**
 * Parse the Master NSE Listing Registry Array (2,605 Equities)
 */
export function loadMasterListingRegistry() {
  const equityMasterPath = path.resolve(__dirname, "../../../frontend/js/data/equity-master.js");
  try {
    const rawContent = fs.readFileSync(equityMasterPath, "utf8");
    const match = rawContent.match(/RAW_EQUITY_L_DATA\s*=\s*(\[[\s\S]*?\]);/);
    if (match) {
      const rawArray = JSON.parse(match[1]);
      return rawArray.map((r) => {
        const symbol = String(r[0] || "").trim().toUpperCase();
        const companyName = String(r[1] || "").trim();
        const series = String(r[2] || "EQ").trim().toUpperCase();
        const listingDateStr = String(r[3] || "");
        const isin = String(r[6] || "").trim();

        let listingYear = 2010;
        const yearMatch = listingDateStr.match(/\d{4}/);
        if (yearMatch) {
          listingYear = parseInt(yearMatch[0], 10);
        }

        const { sector, industry } = detectSectorAndIndustry(symbol, companyName);

        return {
          symbol,
          ticker: symbol,
          company_name: companyName,
          sector,
          industry,
          isin: isin || null,
          exchange: "NSE",
          group_name: series === "EQ" ? "Mainboard Equities" : "SME / Special",
          listing_year: listingYear,
        };
      }).filter((c) => Boolean(c.symbol));
    }
  } catch (err) {
    console.warn("[Seeder] Warning reading equity-master.js:", err.message);
  }

  // Fallback core listings if file is missing
  return [
    { symbol: "RELIANCE", ticker: "RELIANCE", company_name: "Reliance Industries Limited", sector: "Infrastructure & Energy", industry: "Infrastructure & Utilities", isin: "INE002A01018", exchange: "NSE", group_name: "Mainboard Equities", listing_year: 1995 },
    { symbol: "TCS", ticker: "TCS", company_name: "Tata Consultancy Services Limited", sector: "Information Technology", industry: "Software & IT Services", isin: "INE467B01029", exchange: "NSE", group_name: "Mainboard Equities", listing_year: 2004 },
    { symbol: "HDFCBANK", ticker: "HDFCBANK", company_name: "HDFC Bank Limited", sector: "Financial Services", industry: "Banking & Financial Institutions", isin: "INE040A01034", exchange: "NSE", group_name: "Mainboard Equities", listing_year: 1995 },
    { symbol: "INFY", ticker: "INFY", company_name: "Infosys Limited", sector: "Information Technology", industry: "Software & IT Services", isin: "INE009A01021", exchange: "NSE", group_name: "Mainboard Equities", listing_year: 1993 },
    { symbol: "WCIL", ticker: "WCIL", company_name: "Western Carriers (India) Limited", sector: "NSE Equities Market", industry: "NSE Equities Market", isin: "INE0RLY01019", exchange: "NSE", group_name: "Mainboard Equities", listing_year: 2024 },
  ];
}

/**
 * Bulk Upsert Companies Table on Neon Serverless Postgres
 * Strictly adheres to On-Demand Cache-Aside Architecture:
 * Populates ONLY the 'companies' table with ON CONFLICT (symbol) DO NOTHING.
 * Zero financial statements or quarterly reports are pre-loaded.
 */
export async function seedCompanies(options = {}) {
  const startTime = Date.now();
  console.log("==================================================================");
  console.log("  RAYBRIDGE DATA PIPELINE: NEON MASTER COMPANIES SEEDER           ");
  console.log("==================================================================");

  const pool = getTimescalePool();

  // 1. Ensure 'companies' table exists in database
  console.log("  * Verifying 'companies' relational table schema...");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS companies (
        symbol VARCHAR(30) PRIMARY KEY,
        ticker VARCHAR(30) UNIQUE,
        company_name TEXT NOT NULL,
        sector TEXT,
        industry TEXT,
        isin VARCHAR(30),
        exchange VARCHAR(10) DEFAULT 'NSE',
        group_name VARCHAR(100) DEFAULT 'Mainboard Equities',
        listing_year INT DEFAULT 2010,
        is_distressed BOOLEAN DEFAULT false,
        prev_close NUMERIC(14, 2) DEFAULT 0,
        mcap_cr NUMERIC(16, 2) DEFAULT 0,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_companies_ticker ON companies(ticker);
    CREATE INDEX IF NOT EXISTS idx_companies_sector ON companies(sector);
  `);

  // 2. Load 2,605 listings from registry
  const companies = loadMasterListingRegistry();
  console.log(`  * Parsed ${companies.length} official NSE listings from master registry.`);

  // 3. Chunked Bulk Upsert with ON CONFLICT (symbol) DO NOTHING
  const CHUNK_SIZE = options.chunkSize || 250;
  let insertedCount = 0;
  const totalChunks = Math.ceil(companies.length / CHUNK_SIZE);

  console.log(`  * Ingesting in ${totalChunks} batch chunks (${CHUNK_SIZE} rows/chunk)...\n`);

  for (let i = 0; i < companies.length; i += CHUNK_SIZE) {
    const chunk = companies.slice(i, i + CHUNK_SIZE);
    const valuePlaceholders = [];
    const values = [];
    let paramIdx = 1;

    for (const c of chunk) {
      valuePlaceholders.push(
        `($${paramIdx}, $${paramIdx + 1}, $${paramIdx + 2}, $${paramIdx + 3}, $${paramIdx + 4}, $${paramIdx + 5}, $${paramIdx + 6}, $${paramIdx + 7}, $${paramIdx + 8})`
      );
      values.push(
        c.symbol,
        c.ticker,
        c.company_name,
        c.sector,
        c.industry,
        c.isin,
        c.exchange,
        c.group_name,
        c.listing_year
      );
      paramIdx += 9;
    }

    const queryText = `
      INSERT INTO companies (
        symbol, ticker, company_name, sector, industry, isin, exchange, group_name, listing_year
      )
      VALUES ${valuePlaceholders.join(", ")}
      ON CONFLICT (symbol) DO NOTHING;
    `;

    const res = await pool.query(queryText, values);
    const chunkIndex = Math.floor(i / CHUNK_SIZE) + 1;
    insertedCount += res.rowCount || 0;
    process.stdout.write(`\r    [Chunk ${chunkIndex}/${totalChunks}] Processed ${Math.min(i + CHUNK_SIZE, companies.length)}/${companies.length} rows...`);
  }

  process.stdout.write("\n\n");

  // 4. Verify Final State
  const countRes = await pool.query("SELECT COUNT(1) as total FROM companies;");
  const totalInDb = Number(countRes.rows[0]?.total || 0);
  const elapsedMs = Date.now() - startTime;

  console.log("==================================================================");
  console.log(`  COMPANIES SEEDING COMPLETED IN ${elapsedMs}ms`);
  console.log(`  * Rows Processed:       ${companies.length}`);
  console.log(`  * Fresh Inserts:        ${insertedCount}`);
  console.log(`  * Total in Neon DB:     ${totalInDb}`);
  console.log(`  * Cache-Aside Guard:    Clean (0 statements pre-loaded)`);
  console.log("==================================================================");

  return {
    success: true,
    processed: companies.length,
    inserted: insertedCount,
    totalInDb,
    elapsedMs,
  };
}

/**
 * Standard seedAllData entrypoint compatible with existing pipeline runners
 */
export async function seedAllData(options = {}) {
  return seedCompanies(options);
}


/**
 * Master Seeder Function
 * Seeds all 2,605 listings into companies table
 */

// Standalone execution check
const isMain = Boolean(process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("backend/src/db/seeder.js"));
if (isMain) {
  seedCompanies()
    .then((result) => {
      console.log(`\nVerified: ${result.totalInDb} companies registered in Neon Postgres.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error("[Seeder] Critical Failure:", err);
      process.exit(1);
    });
}
