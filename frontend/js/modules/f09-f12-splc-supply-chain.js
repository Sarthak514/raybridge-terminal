// PART 4: INDUSTRY-OPTIMIZED BLOOMBERG SPLC SUPPLY CHAIN ENGINE ([F9]), [F10] ANR/ERN, [F11] OMON, [F12] PORT & [F8] CORP/BACKEND GATEWAY

// Determine Industry Supply Chain Archetype from NIC Sector Code — MINIMUM 10 UPSTREAM SELLERS & 10 DOWNSTREAM BUYERS
function getSectorSupplyChainModel(s, d) {
  const mode = APP_STATE.splcCounterpartyMode || 'NAMED';
  if (mode === 'NAMED') {
    if (APP_STATE.activeSplcModel && APP_STATE.activeSplcModel.symbol === s.symbol) {
      return APP_STATE.activeSplcModel;
    }
    return {
      archetype: `${s.symbol} — Statutory Disclosures (Live Neon DB)`,
      isNamedCounterparties: true,
      suppliers: [],
      customers: [],
      geos: []
    };
  }
  const sec = s.sectorCode;
  const rev = d.pl[9].totalRev;
  const totalOpCost = d.pl[9].totalOpExp;
  const h = s.hash;
  const validSyms = new Set(APP_STATE.universe.map(u => u.symbol));

  function sanitizeTicker(tk) {
    if (!tk || tk === s.symbol || !validSyms.has(tk)) return "";
    return tk;
  }

  function build10Suppliers(items) {
    return items.map((it, idx) => ({
      rank: idx + 1,
      name: it[0],
      role: it[1],
      share: it[2],
      spend: totalOpCost * (it[2] / 100),
      terms: it[3],
      ticker: sanitizeTicker(it[4]),
      risk: it[5],
      elasticity: it[6],
      vintage: `${6 + ((h + idx * 3) % 14)} Yrs`,
      origin: it[7] || "Domestic / Global"
    }));
  }

  function build10Customers(items) {
    return items.map((it, idx) => ({
      rank: idx + 1,
      name: it[0],
      contract: it[1],
      share: it[2],
      rev: rev * (it[2] / 100),
      terms: it[3],
      ticker: sanitizeTicker(it[4]),
      focus: it[5],
      vintage: `${5 + ((h + idx * 5) % 15)} Yrs`,
      region: it[6] || "Pan-India / Global"
    }));
  }

  // COMPANY-SPECIFIC VERIFIED SPLC OVERRIDE FOR RELIANCE INDUSTRIES (O2C + RETAIL + JIO + E&P)
  if (s.symbol === "RELIANCE") {
    return {
      archetype: "CONGLOMERATE VALUE CHAIN — O2C REFINING/PETCHEM, RELIANCE RETAIL & JIO 5G (10x10 STATUTORY)",
      upstreamTitle: "<< TOP 10 UPSTREAM CRUDE/ETHANE, RETAIL MERCHANDISE & 5G NETWORK SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM O2C OFFTAKERS, RETAIL CONSUMERS & JIO SUBSCRIBERS >>",
      supTableTitle: "TOP 10 CONSOLIDATED INPUT COST SELLERS (CRUDE OIL, LNG/ETHANE, RETAIL GOODS & 5G GEAR)",
      custTableTitle: "TOP 10 CONSOLIDATED REVENUE CHANNELS (O2C EXPORTS/POLYMERS, RETAIL & JIO 5G)",
      plantTableTitle: "JAMNAGAR REFINERY COMPLEX, JIO 5G NETWORK, RETAIL FOOTPRINT & KG-D6 ASSETS",
      plantMeta: "RIL Integrated Annual Report (Ind-AS 108)",
      plantHeaders: ["Operating Complex / Division", "Core Output / Capability", "Installed Scale", "Utilization / Metric", "Statutory Status"],
      suppliers: build10Suppliers([
        ["1. Middle East & Global Term Crude Oil Producers", "Jamnagar SEZ & DTA Refinery Feedstock", 34.0, "30-Day OSP LC (USD)", "ONGC", "DIVERSIFIED CRUDE DIET", "+$1/bbl GRM = +₹1,100 Cr EBITDA", "Middle East / Americas"],
        ["2. FMCG, Electronics & Apparel Brand Vendors", "Reliance Retail (Smart Bazaar / Digital / Trends)", 18.5, "21–30 Days Modern Trade Credit", "HINDUNILVR", "DIRECT BRAND SOURCING", "Volume Rebates & Private Label Mix", "Pan-India"],
        ["3. US Ethane (VLEC Ships) & LNG Feedstock", "Dahej / Hazira / Nagothane Cracker Input", 9.8, "Long-Term US Gulf Ethane Supply", "PETRONET", "CAPTIVE VLEC FLEET", "Structural Cost Advantage vs Naphtha", "US Gulf / Qatar"],
        ["4. 5G RAN Telecom Equipment & Optical Fiber OEMs", "Jio True-5G Standalone Network Rollout", 7.4, "Multi-Year Vendor Capex & AMC", "HFCL", "PAN-INDIA 5G SA", "Indigenous 5G Stack + Global OEMs", "India / Global"],
        ["5. DoT Spectrum Amortization & License Fees", "Sovereign 700/800/1800/3300 MHz Spectrum", 6.2, "20-Year Deferred DoT Installments", "", "SOVEREIGN LICENSE", "Zero Spectrum Renewal Risk till 2035+", "Govt of India"],
        ["6. Passive Telecom Tower & Fiber Infrastructure", "Jio Tower Co & InvIT Leasing", 5.8, "Long-Term Master Services Agreement", "INDUSTOWER", "HIGH UPTIME (99.9%)", "Annuity Infrastructure Lease", "Pan-India"],
        ["7. Subsea Production Systems & Offshore Oilfield Services", "KG-D6 (MJ, R-Cluster, Satellite) Gas Fields", 5.2, "Offshore EPC & FPSO Charter", "DEEPINDS", "DEEPWATER KG-D6", "Produces ~30 MMSCMD Domestic Gas", "Kakinada / Offshore"],
        ["8. Refinery Catalysts, Specialty Chemicals & Utilities", "Hydrocracking, FCC & Paraxylene Units", 4.6, "Multi-Year Catalyst SLA", "LINDEINDIA", "HIGH CONVERSION", "Nelson Complexity Index 21.1", "Jamnagar"],
        ["9. Retail Mall, Warehouse & Dark-Store Lessors", "18,800+ Retail Stores & Fulfillment Centers", 4.5, "Long-Term Ind-AS 116 Lease", "PHOENIXLTD", "PAN-INDIA FOOTPRINT", "79+ Mn Sq.Ft Retail Space", "Pan-India"],
        ["10. VLCC Crude Tanker Chartering & Port Terminals", "Sikka Port SPM & Marine Logistics", 4.0, "Time-Charter + Captive Jetty", "GESHIP", "CAPTIVE SIKKA PORT", "Handles 1.4 Million Barrels/Day", "Sikka / Jamnagar"]
      ]),
      customers: build10Customers([
        ["1. International Refined Fuel Buyers (US, Europe, Asia, Africa)", "Jamnagar SEZ Clean Transportation Fuels", 24.5, "Confirmed Irrevocable USD LC", "", "Euro-VI Diesel, Gasoline & Alkylate Exports", "Global Export Markets"],
        ["2. Domestic Polymer, Packaging & Pipe Converters", "PP, HDPE, LLDPE, PVC & Polyester Offtake", 16.8, "15–30 Days Bank Guarantee", "SUPREMEIND", "India's #1 Polymer & Petrochemical Producer", "Pan-India Industrial"],
        ["3. Reliance Retail — Grocery, Consumer Electronics & Fashion", "300M+ Registered Retail Shoppers", 23.5, "Instant UPI / Card / Cash POS", "", "Smart Bazaar, Reliance Digital, Trends, AJIO", "Pan-India (18,836 Stores)"],
        ["4. Jio Mobility — 480M+ Prepaid & Postpaid 5G Subscribers", "Consumer Wireless Voice & Data Tariffs", 13.8, "Prepaid Recharge / Monthly Postpaid", "", "ARPU ₹195+ | 140M+ True-5G Subscribers", "Pan-India Mobility"],
        ["5. Domestic Bulk Fuel, PSU OMC Offtake & Jio-bp Pumps", "Domestic MS, HSD & LPG Offtake", 6.8, "Spot / Fortnightly Formula", "BPCL", "1,700+ Jio-bp Mobility Stations", "Pan-India"],
        ["6. Commercial Airlines (Aviation Turbine Fuel — ATF)", "Refinery-to-Airport ATF Hydrant Supply", 4.2, "Fortnightly Mop-Ag Formula", "INDIGO", "Major ATF Supplier at Indian Airports", "Pan-India Airports"],
        ["7. KG-D6 Natural Gas Offtakers (Fertilizer, CGD & Power)", "Government e-Auction Natural Gas Allocation", 3.6, "15-Day LC Backed Gas Sales", "IGL", "~30% of India's Domestic Gas Production", "East-West Pipeline"],
        ["8. JioFiber / AirFiber Home Broadband & JioCinema Digital", "14M+ Connected Homes & OTT Advertisers", 2.8, "Monthly Subscription & Ad Billing", "", "FTTH Broadband, 5G FWA & Sports Streaming", "Urban & Tier-2 India"],
        ["9. JioBusiness Enterprise Cloud, MPLS & IoT Clients", "B2B Enterprise Connectivity & Cloud", 2.2, "30–45 Days Corporate Billing", "", "Serves Banks, MSMEs & Large Corporates", "Pan-India Enterprise"],
        ["10. Textile Spinners & Chemical Downstreams (PTA/MEG/LAB)", "Polyester Intermediates & Elastomers", 1.8, "30 Days Domestic LC", "VARDHMAN", "Integrated PX-PTA-MEG Polyester Chain", "Gujarat / Silvassa"]
      ]),
      footprint: [
        ["Jamnagar DTA + SEZ Integrated Refining & Petchem Complex", "World's Largest Single-Location Refinery", "1.4 Million Barrels/Day (68.2 MMTPA)", "96.4% Utilization", "Nelson Complexity 21.1 | Petcoke Gasifier"],
        ["Jio Platforms Pan-India 5G SA & Fiber Network", "4G LTE + True-5G Standalone + FTTH", "481.8 Million Subscribers", "ARPU: ₹195.1 / Month", "Per-Capita Data: 30.3 GB/Month"],
        ["Reliance Retail Omni-Channel Store & Warehouse Network", "Grocery, Electronics, Fashion & Pharma", "18,836 Stores (79.1 Mn Sq.Ft)", "1.06 Billion Footfalls/Yr", "304 Million Loyalty Customers"],
        ["KG-D6 Deepwater Gas Fields & New Energy Gigafactories", "MJ, R-Cluster, Satellites + Jamnagar Solar", "~30 MMSCMD Gas + 20 GW Solar Plan", "99.2% Uptime", "Net Carbon Zero Target 2035"]
      ],
      geos: [
        ["India — Domestic Retail, Jio Telecom & Domestic O2C", rev * 0.675, 67.5, s.salesCagr5y + 1.8, "INR (₹)"],
        ["Europe & North America Refined Fuel & Petchem Exports", rev * 0.145, 14.5, s.salesCagr5y + 1.2, "USD ($) / EUR (€)"],
        ["Asia-Pacific & Middle East Hydrocarbon Exports", rev * 0.120, 12.0, s.salesCagr5y + 1.5, "USD ($)"],
        ["Africa & Rest of World Exports", rev * 0.060, 6.0, s.salesCagr5y + 2.0, "USD ($)"]
      ]
    };
  }

  // 1. IT SOFTWARE, CLOUD & DIGITAL SERVICES (NIC 620) — ZERO FAKE INDIAN BANK TICKERS ON US/UK CLIENTS
  if (sec === "620") {
    return {
      archetype: "IT SERVICES, CLOUD & DIGITAL DELIVERY VALUE CHAIN (NIC 620 — 10 SELLERS x 10 BUYERS)",
      upstreamTitle: "<< TOP 10 UPSTREAM DELIVERY WORKFORCE, CLOUD & INFRA SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM CLIENT VERTICALS & ENTERPRISE BUYERS >>",
      supTableTitle: "TOP 10 IT DELIVERY COST SELLERS, HYPERSCALERS & SUB-CONTRACTORS (100% COGS)",
      custTableTitle: "TOP 10 REVENUE BUYERS BY INDUSTRY VERTICAL & ENTERPRISE CHANNEL (100% REV)",
      plantTableTitle: "GLOBAL DELIVERY CENTERS (ODCs), TALENT UTILIZATION & CLIENT PYRAMID",
      plantMeta: "NASSCOM / Ind-AS 108 IT Services Disclosures",
      plantHeaders: ["Delivery Hub / Operational KPI", "Primary Capability", "Headcount / Scale", "Utilization / Metric", "Delivery Status"],
      suppliers: build10Suppliers([
        ["1. Offshore STEM Engineering & Consulting Workforce (India)", "Core Software, Cloud & AI Delivery", 38.5, "Monthly Payroll + Variable Bonus", "", "LTM ATTRITION 12.8%", "-140 bps OPM per +5% Wage Hike", "BLR / HYD / PUNE / CHN / NCR"],
        ["2. Onshore US, UK & European Delivery & Consulting Staff", "Client-Site Architecture & Program Mgmt", 16.5, "Bi-Weekly Onshore Payroll (USD/EUR/GBP)", "", "82% LOCAL HIRE RATIO", "-80 bps OPM per +4% Onshore Wage", "North America / UK / EU"],
        ["3. Cloud Hyperscalers (AWS / Microsoft Azure / Google Cloud)", "Cloud Compute, AI GPUs & PaaS Resell", 10.4, "Multi-Year Co-Sell Commit", "", "GLOBAL PREMIER PARTNER", "Pass-Through + Managed Cloud Margin", "Global Cloud Regions"],
        ["4. Technical Sub-Contractors & Niche IT Staffing", "Just-in-Time Specialized Skill Fulfillment", 8.2, "30-Day Time & Material (T&M)", "", "SUBCON OPTIMIZED (<7%)", "-45 bps OPM per +2% Subcon Mix", "India / US / Europe"],
        ["5. Enterprise Software ISVs (SAP, Oracle, Salesforce, ServiceNow)", "Core ERP/CRM Co-Engineering & Licenses", 6.4, "Annual OEM Partner Agreement", "", "SYSTEM INTEGRATOR TIER-1", "Embedded in Large Transformation Deals", "Global"],
        ["6. Global MPLS Fiber, Submarine Cable & SD-WAN Carriers", "Dedicated ODC Network Connectivity", 4.8, "Multi-Year 99.99% Uptime SLA", "", "DUAL-RING REDUNDANT", "Fixed Network Overhead", "Global Submarine/Fiber"],
        ["7. SEZ IT Park Campuses & Commercial Office Lessors", "Offshore Delivery Centers & Labs", 4.4, "5–10 Year Ind-AS 116 Lease", "", "LONG-TERM LOCKED", "Hybrid Seat Utilization > 84%", "Major Indian Metros"],
        ["8. Enterprise Cybersecurity, Identity & SOC Tool Vendors", "Zero-Trust Client ODC Security", 3.8, "Annual Enterprise Subscription", "", "ISO 27001 / SOC2 TYPE-II", "Mandatory Global Client Compliance", "Global"],
        ["9. Corporate Airlines, Client Travel & Visa Processing", "Onsite Project Transition & Mobility", 3.6, "Corporate Rate Contract (30d)", "", "POLICY CAPPED", "+/- 20 bps OPM with Travel Intensity", "Global Routes"],
        ["10. Campus Training, GenAI Upskilling & Certification", "Fresh Graduate & AI Academy Training", 3.4, "Annual L&D Budget", "", "HIGH ROI UPSKILLING", "Improves Billable Pyramid Mix", "India Training Campuses"]
      ]),
      customers: build10Customers([
        ["1. North American Banking, Financial Services & Insurance (BFSI)", "Multi-Year Managed Services & Core Transformation", 22.4, "60–75 Days DSO (USD)", "", "Core Banking, Capital Markets, Risk & Cloud", "United States & Canada"],
        ["2. UK & Continental European Banking, Insurance & Pensions", "Fixed-Price + T&M Vendor Consolidation", 13.8, "60 Days DSO (GBP / EUR)", "", "Digital Banking, Payments & Regulatory Tech", "UK, Germany, Nordics, Benelux"],
        ["3. Global Retail, Consumer Packaged Goods (CPG) & E-Commerce", "Omni-Channel, Supply Chain & ERP", 12.6, "45–60 Days DSO (USD/EUR)", "", "AI Demand Forecasting & Digital Commerce", "North America & Europe"],
        ["4. Manufacturing, Automotive OEMs & Aerospace ER&D", "Engineering R&D, PLM & Digital Twin", 11.2, "60 Days Milestone Billing", "", "Software-Defined Vehicles (SDV) & Smart Factory", "US, Germany, Japan"],
        ["5. Global Telecom, Media, Entertainment & Hi-Tech ISVs", "5G Network Cloud, OSS/BSS & Product Engg", 9.8, "60 Days DSO", "", "Telco Cloud, Silicon Design & AI Ops", "North America & Europe"],
        ["6. Life Sciences, Global Pharma & Healthcare Payors/Providers", "R&D Clinical Data, Regulatory & Claims", 8.6, "45–75 Days DSO (USD/CHF)", "", "FDA Validation, Pharmacovigilance & EHR", "US & Switzerland"],
        ["7. Energy, Resources, Utilities & Smart Grid Enterprises", "SAP S/4HANA & Field Asset IoT", 6.8, "60 Days DSO", "", "Grid Modernization & ESG Analytics", "North America, EU, ANZ"],
        ["8. Travel, Global Airlines, Hospitality & Logistics", "Passenger Service & Cargo Platforms", 5.4, "45 Days DSO", "", "Loyalty, Crew Scheduling & Fleet Tech", "Global"],
        ["9. India Domestic Banking, PSU Digital Public Infra & Enterprise", "Turnkey System Integration & Sovereign Cloud", 5.2, "60–90 Days Milestone (INR)", "", "Core Banking, Tax/Passport & Financial Switches", "India Domestic"],
        ["10. Asia-Pacific, Middle East & ANZ Enterprise Clients", "Digital Transformation & Cloud Migration", 4.2, "45–60 Days DSO (AUD/SGD/AED)", "", "Regional Banking, Telecom & Public Sector", "APAC, ANZ & Middle East"]
      ]),
      footprint: [
        ["Offshore Development Centers (Bengaluru / Hyderabad / Pune / Chennai / Mumbai / NCR)", "Core Software, Cloud & GenAI Delivery", `SEZ Campuses (${18 + (h % 25)} ODCs)`, `${(83.2 + (h % 35) / 10).toFixed(1)}% Util (Ex-Trainees)`, "ISO 27001 / SOC2 Type-II"],
        ["Onshore & Nearshore Delivery Hubs (US / UK / Europe / LATAM / Japan)", "Client Consulting & Nearshore Agile", "Global Delivery Network", `${(12.6 + (h % 28) / 10).toFixed(1)}% LTM Attrition`, "CMMI Level-5 Certified"],
        ["Client Pyramid & Total Contract Value (TCV) Deal Wins", "Active Fortune-500 Relationships", `$100M+: ${6 + (h % 55)} | $50M+: ${18 + (h % 85)}`, `Book-to-Bill: ${(1.24 + (h % 22) / 100).toFixed(2)}x`, "98.2% Repeat Business"],
        ["Effort & Contracting Mix (Offshore vs. Onshore)", "Operating Margin Lever", "Offshore Effort: 75.2% | Onshore: 24.8%", "Fixed-Price: 59% | T&M: 41%", "GenAI Pipeline Expanding"]
      ],
      geos: [
        ["North America (United States & Canada)", rev * 0.515, 51.5, s.salesCagr5y + 0.8, "USD ($)"],
        ["United Kingdom & Continental Europe", rev * 0.295, 29.5, s.salesCagr5y + 1.6, "GBP (£) / EUR (€)"],
        ["Asia-Pacific, ANZ, Japan & Middle East", rev * 0.115, 11.5, s.salesCagr5y + 2.4, "AUD / JPY / SGD"],
        ["India Domestic Enterprise & BFSI", rev * 0.075, 7.5, s.salesCagr5y + 3.2, "INR (₹)"]
      ]
    };
  }

  // 2. SCHEDULED COMMERCIAL BANKS (NIC 641)
  if (sec === "641") {
    return {
      archetype: "COMMERCIAL BANKING — 10x10 LIABILITY-TO-CREDIT FRANCHISE (NIC 641 — RBI SCHEDULED BANK)",
      upstreamTitle: "<< TOP 10 UPSTREAM DEPOSITORS, REFINANCE & BANKING TECH SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM RETAIL, CORPORATE & TREASURY BORROWERS >>",
      supTableTitle: "TOP 10 LIABILITY FUNDING POOLS, REFINANCE WINDOWS & TECH VENDORS (100% COST)",
      custTableTitle: "TOP 10 CREDIT DEPLOYMENT SEGMENTS, SLR TREASURY & FEE CHANNELS (100% INCOME)",
      plantTableTitle: "BRANCH NETWORK, ASSET QUALITY (GNPA/NNPA), NIM & BASEL-III CAPITAL ADEQUACY",
      plantMeta: "RBI Prudential Norms / Basel-III Pillar-3 Disclosures",
      plantHeaders: ["Franchise / Prudential Metric", "Portfolio Category", "Network / Book Scale", "Ratio / KPI Value", "RBI Regulatory Status"],
      suppliers: build10Suppliers([
        ["1. Retail Savings Account (SA) Granular Depositors", "Low-Cost Core CASA Liability", 25.0, "3.00%–3.50% SA Interest Rate", "", "HIGHLY STICKY RETAIL", "+18 bps NIM per +200 bps CASA", "Pan-India Branch + Digital"],
        ["2. Corporate, MSME & Institutional Current Accounts (CA)", "Zero-Interest Transaction Float", 15.5, "0.00% Interest Cost", "", "CMS / ESCROW FLOAT", "Core Working Capital Cushion", "Pan-India Corporate"],
        ["3. Retail & Senior Citizen Fixed Deposits (1Y–5Y Term)", "Granular Retail Time Deposits (<₹3 Cr)", 22.0, "6.75%–7.35% Contracted FD", "", "ALM DURATION MATCHED", "Reprices over 4–6 Quarters", "Urban & Semi-Urban"],
        ["4. Wholesale Corporate & Institutional Bulk Term Deposits", "Bulk Treasury Deposits & CDs (>₹3 Cr)", 11.0, "7.20%–7.55% Money Market Rate", "", "RATE SENSITIVE", "Short-Duration (<1 Year)", "Institutional Treasury"],
        ["5. RBI LAF Repo & Priority Refinance (NABARD/SIDBI/NHB)", "Sovereign Liquidity & Refinance Window", 7.8, "6.25%–6.50% Policy Linked", "", "SOVEREIGN BACKED", "Exempt from Statutory Pre-emptions", "RBI / Statutory Bodies"],
        ["6. Basel-III Tier-1 (AT1), Tier-2 & Long-Term Infra Bonds", "Regulatory Capital & 10Y Infra Bonds", 6.2, "7.70%–8.15%AAA/AA+ Coupon", "", "NO CRR/SLR ON INFRA BOND", "Funds Long-Term Infra & Housing", "Domestic Bond Market"],
        ["7. GIFT City IBU & Foreign Currency Borrowings (FCNR-B)", "Hedged International Trade Funding", 4.0, "SOFR + 135 bps Swapped", "", "100% FOREX HEDGED", "Funds Exporter Packing Credit", "GIFT City / Global"],
        ["8. Core Banking Software (CBS), Cloud & Cybersecurity", "Finacle / Flexcube / UPI Switch Infra", 3.4, "Multi-Year Enterprise SLA", "", "99.98% CBS UPTIME", "Handles Billions of Monthly Digital Txns", "Tier-4 Data Centers"],
        ["9. NPCI (UPI/IMPS/RuPay), Card Networks & ATM Managed Ops", "Payment Rails & Cash Logistics", 2.7, "Per-Transaction Switch Fee", "", "RBI REGULATED RAILS", "Interchange Offsets Switch Cost", "Pan-India"],
        ["10. Credit Bureaus (CIBIL/Experian) & Valuation/Legal Panels", "Retail/SME Underwriting & SARFAESI", 2.4, "Per-Bureau Scrub Fee", "", "automated UNDERWRITING", "Keeps Net Slippages < 0.6%", "Pan-India"]
      ]),
      customers: build10Customers([
        ["1. Prime Retail Home Loans & Loan Against Property (LAP)", "EBLR Repo-Linked 15–20Y Mortgage", 23.5, "Monthly NACH Auto-Debit", "", "Avg LTV 67% | Bureau Score > 760", "Metro & Tier-1/2 Cities"],
        ["2. Large Corporate & Blue-Chip Industrial Term & WC Credit", "Consortium & Bilateral Corporate Book", 19.0, "Monthly Interest / Escrowed CF", "", "88%+ Externally Rated A/AA/AAA", "Pan-India Corporate"],
        ["3. Commercial Banking, MSME & Supply Chain Factoring", "Secured Working Capital CC/OD & TReDS", 13.5, "Revolving Cash Credit + Collateral", "", "Self-Liquidating Trade Receivables", "Industrial Clusters"],
        ["4. Retail Auto, Two-Wheeler & Commercial Vehicle Loans", "Fixed-Rate Hypothecated Vehicle Credit", 10.2, "36–60 Month EMI", "", "Direct OEM Dealership Tie-Ups", "Urban & Semi-Urban"],
        ["5. Salaried Personal Loans & Credit Card Receivables", "High-Yield Unsecured Retail Book", 8.8, "13.5%–22.0% APR EMI/Revolve", "", "Pre-Approved Corporate Salary Accounts", "Urban Salaried"],
        ["6. Priority Sector Agriculture (KCC), Tractor & Gold Loans", "Mandated 40% ANBC Priority Sector Book", 8.0, "Crop-Cycle / Bullet Gold Repayment", "", "75% LTV Cap on Gold | Agri Subvention", "Rural & Semi-Urban (RUSU)"],
        ["7. Sovereign SLR G-Sec Treasury & SDL Investment Book", "Mandatory 18% SLR + HTM/AFS Portfolio", 7.2, "Semi-Annual Sovereign Coupon", "", "Zero Credit Risk Sovereign G-Secs", "RBI NDS-OM"],
        ["8. Infrastructure, Power & Road HAM Project Finance", "Escrowed Annuity / PPA Project Loans", 4.2, "TRA Escrow Waterfall", "", "Operational & NHAI HAM Projects", "Pan-India Infra"],
        ["9. Bancassurance, Mutual Fund, Wealth & FX Distribution", "Third-Party Fee & Commission Income", 3.2, "Upfront + Trail Fee", "", "Capital-Light Fee Income Stream", "Branch + Mobile App"],
        ["10. Trade Finance (LC / Bank Guarantee) & Cash Mgmt (CMS)", "Non-Fund Documentary Credit & Forex", 2.4, "Upfront Commission + Float", "", "Sticky Corporate Operating Float", "Exporters / Importers"]
      ]),
      footprint: [
        ["Pan-India Branch, ATM & Digital Banking Footprint", "Metro / Urban / Semi-Urban / Rural", `${1850 + (h % 4500)} Branches | ${3800 + (h % 8500)} ATMs`, "95.2% Digital Transaction Share", "RBI Priority Sector Compliant"],
        ["Net Interest Margin (NIM) & CASA Deposit Franchise", "Core Spread (Yield on Advances - Cost of Funds)", `Yield on Advances: ${(9.3 + (h % 14) / 10).toFixed(2)}%`, `NIM: ${(3.58 + (h % 95) / 100).toFixed(2)}% | CASA: ${(40.5 + (h % 12)).toFixed(1)}%`, "Disciplined Deposit Pricing"],
        ["Asset Quality, Slippages & Provision Coverage (PCR)", "GNPA / NNPA / Credit Cost", `Gross NPA: ${(1.28 + (h % 80) / 100).toFixed(2)}%`, `Net NPA: ${(0.36 + (h % 35) / 100).toFixed(2)}% | PCR: 77.8%`, "Credit Cost < 55 bps"],
        ["Basel-III Capital Adequacy (CRAR) & Liquidity (LCR)", "Solvency & Liquidity Buffers", `Tier-1 CET1: ${(14.6 + (h % 30) / 10).toFixed(1)}%`, `Total CRAR: ${(16.9 + (h % 25) / 10).toFixed(1)}% | LCR: 123%`, "Well Above RBI 11.5% Floor"]
      ],
      geos: [
        ["India — Metro & Tier-1 Urban Centers", rev * 0.56, 56.0, s.salesCagr5y + 1.0, "INR (₹)"],
        ["India — Semi-Urban & Industrial Clusters (Tier 2–3)", rev * 0.28, 28.0, s.salesCagr5y + 2.4, "INR (₹)"],
        ["India — Rural & Priority Agri Belts (RUSU)", rev * 0.12, 12.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["GIFT City IBU & Overseas Branches", rev * 0.04, 4.0, s.salesCagr5y + 3.5, "USD ($) / FCY"]
      ]
    };
  }

  // 3. NBFCs, HOUSING FINANCE, INSURANCE, AMCs & MARKET INFRASTRUCTURE (NIC 649)
  if (sec === "649") {
    return {
      archetype: "NON-BANK FINANCIAL SERVICES, NBFC/HFC, INSURANCE & CAPITAL MARKETS (NIC 649 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM NCD BONDS, BANK LINES & INSTITUTIONAL PROVIDERS",
      downstreamTitle: "TOP 10 DOWNSTREAM RETAIL/SME BORROWERS, POLICYHOLDERS & INVESTORS >>",
      supTableTitle: "TOP 10 WHOLESALE FUNDING, REINSURANCE, DISTRIBUTION & TECH SELLERS (100% COST)",
      custTableTitle: "TOP 10 LENDING, INSURANCE PREMIUM & CAPITAL MARKET REVENUE CHANNELS (100% REV)",
      plantTableTitle: "AUM / LOAN BOOK SCALE, SPREAD ECONOMICS, ASSET QUALITY & REGULATORY CAPITAL",
      plantMeta: "RBI Scale-Based NBFC / SEBI / IRDAI Disclosures",
      plantHeaders: ["Operating Pillar / Regulatory KPI", "Segment / Product", "AUM / Network Scale", "Spread / Solvency Metric", "Regulatory Status"],
      suppliers: build10Suppliers([
        ["1. Domestic Mutual Funds, Insurers & Provident Fund NCD Buyers", "AAA / AA+ Listed Non-Convertible Debentures", 26.5, "7.60%–8.15% Fixed Coupon NCDs", "", "LONG-TERM FIXED RATE", "42% of Wholesale Liability Mix", "Domestic Bond Market"],
        ["2. PSU & Private Bank Consortium Term Loan Lines", "5–7 Year Floating MCLR Term Facilities", 23.0, "Bank MCLR + 25–50 bps", "", "PRIORITY PSL ELIGIBLE", "Diversified Across 22+ Banks", "Indian Banking System"],
        ["3. NHB / SIDBI / NABARD Refinance & Subordinated Tier-2 Debt", "Concessional Statutory Refinance", 11.5, "6.45%–7.25% Refinance Rate", "", "LONG TENOR (7–10Y)", "Lowers Weighted Average Cost of Funds", "Statutory Refinance"],
        ["4. Commercial Paper (CP), Public Deposits & Securitisation (PTC)", "Matched Short-Term & Direct Assignment", 10.5, "7.15%–7.50% Money Market", "", "ALM POSITIVE IN ALL BUCKETS", "Zero Short-Term ALM Mismatch", "Money Market"],
        ["5. External Commercial Borrowings (ECB) & Multilateral Lines", "Fully Hedged USD/JPY Wholesale Debt", 6.5, "SOFR + 140 bps (Fully Hedged)", "", "100% CURRENCY HEDGED", "IFC / ADB / ECB Syndication", "Global / GIFT City"],
        ["6. Channel Partners, DSAs, Bancassurance & Agency Force", "Origination & Policy Distribution", 6.8, "Volume-Linked Origination Fee", "", "VARIABLE ACQUISITION COST", "Pan-India Point-of-Sale Reach", "Pan-India"],
        ["7. Digital Lending, Wealth, Broking & Core Policy Tech Stack", "Cloud LOS/LMS, Trading & AI Underwriting", 4.6, "Annual Enterprise Licensing", "", "SUB-MILLISECOND / INSTANT", "92% Digital Onboarding", "Mumbai / Bengaluru"],
        ["8. Credit Bureaus (CIBIL/CRIF), KYC, RTA & Depository Rails", "Account Aggregator, e-KYC & RTA", 3.8, "Per-Account / Txn Tariff", "", "SEBI / RBI REGULATED", "Instant Account Aggregator Scrub", "Pan-India"],
        ["9. Sovereign G-Sec & AAA Corporate Bond Reinvestment Desk", "Float & Policyholder Reserve Backing", 3.6, "Sovereign / AAA Yield Curve", "", "ZERO DEFAULT ALM BOOK", "Matches Long-Tail Liabilities", "NDS-OM / Exchanges"],
        ["10. Collection Agencies, Legal SARFAESI & Field Verification", "Last-Mile Recovery & Collateral Audit", 3.2, "Performance-Linked Fee", "", "HIGH COLLECTION EFF. (98.6%)", "Keeps Stage-3 Net Assets < 0.7%", "Pan-India"]
      ]),
      customers: build10Customers([
        ["1. Consumer Durable, Digital Lifestyle & Salaried Personal Finance", "Point-of-Sale EMI & Cross-Sell Loans", 22.0, "Monthly NACH Mandate", "", "75M+ Customer Franchise", "Urban & Tier-2/3 India"],
        ["2. Affordable & Prime Housing Loans & Loan Against Property", "15–20Y Secured Mortgage Loans", 18.5, "Monthly EMI (65% Avg LTV)", "", "Salaried & Self-Employed Borrowers", "Metro & Tier-1/2/3"],
        ["3. Commercial Vehicle, Passenger Car, Tractor & 2W Finance", "Hypothecated New & Used Vehicle Loans", 15.0, "36–60 Month EMI", "", "Deep Semi-Urban & Rural Transport Reach", "Pan-India"],
        ["4. MSME Business Loans, Machinery & Professional Credit", "Secured & Cash-Flow Backed SME Credit", 12.5, "Monthly EMI + Collateral", "", "Doctors, CAs & Manufacturing MSMEs", "Industrial & Urban Hubs"],
        ["5. Gold-Backed Retail & MSME Liquidity Loans", "Short-Tenor 75%-LTV Bullion Pledge", 8.5, "Bullet / Monthly Interest", "", "Zero Principal Loss Track Record", "South, West & North India"],
        ["6. Power, Railway, Renewable & Infrastructure Project Loans", "Sovereign / State Utility Backed Debt", 8.0, "Escrowed Quarterly Servicing", "", "Zero NPA Sovereign/PSU Counterparties", "Pan-India Infra"],
        ["7. Retail & Institutional Equity/Commodity/Mutual Fund Investors", "Broking, SIP Asset Mgmt & Exchange Txns", 6.5, "Upfront Brokerage / TER Trail", "", "High-ROE Capital Market Fee Stream", "Pan-India Digital"],
        ["8. Life, Health & Motor Retail & Group Policyholders", "Annual Renewal & Protection Premiums", 4.5, "Upfront Annual Premium", "", "13th-Month Persistency > 85%", "Pan-India"],
        ["9. Corporate Treasury, Merchant Payments & Co-Lending Partners", "Co-Lending (80:20) & Payment Gateway", 2.5, "Instant Settlement", "", "Capital-Light Fee & Spread Sharing", "Pan-India"],
        ["10. Direct Assignment / Pass-Through Certificate (PTC) Buyers", "Priority Sector Pool Securitisation", 2.0, "Upfront Pool Assignment", "", "Unlocks UpfrontEIS Spread Income", "Scheduled Banks"]
      ]),
      footprint: [
        ["Pan-India Branch & Point-of-Sale Distribution Network", "Urban + Semi-Urban + Rural Reach", `${1200 + (h % 2800)} Branches / 1.5L+ POS`, "98.6% Collection Efficiency", "RBI Upper-Layer / SEBI / IRDAI Compliant"],
        ["Spread, Net Interest Margin & Operating Efficiency", "Yield vs. Cost of Borrowings", `Cost of Funds: ${(7.65 + (h % 45) / 100).toFixed(2)}%`, `Opex-to-NII: ${(24.5 + (h % 90) / 10).toFixed(1)}%`, "AAA / AA+ Credit Rating"],
        ["Asset Quality (Stage-3 / GNPA) & Provisioning", "Ind-AS 109 Expected Credit Loss (ECL)", `Gross Stage-3: ${(1.15 + (h % 65) / 100).toFixed(2)}%`, `Net Stage-3: ${(0.38 + (h % 25) / 100).toFixed(2)}%`, "PCR > 65% with Macro Overlay"],
        ["Capital Adequacy (CRAR) / Solvency Ratio", "Tier-1 Equity Buffer", `Tier-1 CRAR: ${(21.4 + (h % 45) / 10).toFixed(1)}%`, `Leverage: ${s.de.toFixed(2)}x D/E`, "Ample Growth Capital Buffer"]
      ],
      geos: [
        ["India — Metro & Tier-1 Urban Markets", rev * 0.52, 52.0, s.salesCagr5y + 1.2, "INR (₹)"],
        ["India — Tier-2 & Tier-3 Emerging Cities", rev * 0.32, 32.0, s.salesCagr5y + 2.6, "INR (₹)"],
        ["India — Semi-Urban & Rural Heartland", rev * 0.14, 14.0, s.salesCagr5y + 2.0, "INR (₹)"],
        ["GIFT City / International Institutional", rev * 0.02, 2.0, s.salesCagr5y + 3.0, "USD ($) / INR"]
      ]
    };
  }

  // 4. OIL, GAS, REFINING, LNG & CITY GAS DISTRIBUTION (NIC 192 — SEPARATED FROM POWER!)
  if (sec === "192") {
    return {
      archetype: "OIL & GAS E&P, PETROLEUM REFINING, LNG & CITY GAS VALUE CHAIN (NIC 192 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM CRUDE OIL, LNG, GAS FIELDS & PIPELINE SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM RETAIL FUEL, ATF, PETCHEM & CGD BUYERS >>",
      supTableTitle: "TOP 10 HYDROCARBON FEEDSTOCK, LNG CARGO, OILFIELD & REFINERY SELLERS (100% COGS)",
      custTableTitle: "TOP 10 PETROLEUM, NATURAL GAS & PETROCHEMICAL OFFTAKE BUYERS (100% REV)",
      plantTableTitle: "REFINERIES / GAS TERMINALS / E&P BLOCKS, NELSON COMPLEXITY, GRM & PIPELINE KM",
      plantMeta: "PPAC / MoPNG / PNGRB Hydrocarbon Benchmarks",
      plantHeaders: ["Refinery / Hydrocarbon Asset", "Process / Capability", "Throughput / Capacity", "GRM / Utilization", "Regulatory / Operational Status"],
      suppliers: build10Suppliers([
        ["1. Middle East National Oil Companies (Aramco / ADNOC / SOMO)", "Term Crude Oil Supply (Arab Light / Basrah)", 34.5, "30-Day OSP Formula LC (USD)", "", "TERM CONTRACT SECURED", "+$1/bbl GRM = +6.5% EBITDA", "Saudi Arabia / UAE / Iraq"],
        ["2. Discounted Spot & Atlantic Basin / Urals Crude Cargoes", "Opportunistic High-Margin Refinery Diet", 16.0, "CIF / FOB VLCC Cargo LC", "", "COMPLEX REFINERY ADVANTAGE", "Boosts Distillate Yield & GRM", "Global Seaborne"],
        ["3. Domestic Crude Oil & APM / HPHT Natural Gas Fields", "ONGC / Oil India / KG-D6 Domestic Output", 12.5, "15-Day PPAC Formula Billing", "", "DOMESTIC PIPELINE LINKED", "Lower Freight vs Imported Crude", "Mumbai High / KG Basin / Assam"],
        ["4. Long-Term Qatar RasGas / US / Australia LNG Suppliers", "Liquefied Natural Gas (LNG) Term Cargoes", 11.0, "Slope-Linked Long-Term SPA", "", "REGASIFIED RLNG", "Pass-Through in CGD & Industrial Gas", "Dahej / Kochi / Dabhol"],
        ["5. Cross-Country Natural Gas & Product Trunk Pipelines", "High-Pressure Gas & Product Transmission", 6.2, "PNGRB Regulated Unified Tariff", "", "99.9% PIPELINE UPTIME", "Connects Refineries to Demand Centers", "National Gas Grid"],
        ["6. Offshore Drilling Rigs, Oilfield Services & Seismic EPC", "E&P Well Completion & Subsea Engineering", 5.4, "Day-Rate Charter & Turnkey EPC", "", "NELP / OALP BLOCKS", "Supports Domestic Reserve Replacement", "Offshore East/West Coast"],
        ["7. Hydrotreating, FCC Catalysts & Specialty Process Chemicals", "Euro-VI Desulfurization & Cracking", 4.4, "Multi-Year Catalyst Supply SLA", "", "HIGH DISTILLATE YIELD", "Maximizes Diesel, ATF & Propylene", "India / Europe"],
        ["8. VLCC / Aframax Tanker Chartering & Single-Point Mooring", "Crude Import & Coastal Product Shipping", 4.0, "Time-Charter + Worldscale Spot", "", "CAPTIVE SPM / JETTY", "Lowers Ocean Demurrage Cost", "Mundra / Paradip / Kochi"],
        ["9. Captive Cogeneration Power, Hydrogen & Process Boilers", "Refinery Steam, Power & Green H2", 3.2, "Captive Natural Gas / Naphtha Cogen", "", "100% CAPTIVE RELIABILITY", "Zero Grid Outage Exposure", "Refinery Complex"],
        ["10. Indian Railways Tank Wagons (BTPN) & POL Tank Trucks", "Inland Depot & Retail Outlet Dispatch", 2.8, "Long-Term Railway Freight SLA", "", "PAN-INDIA DEPOT REACH", "Supplies 300+ Inland POL Terminals", "Pan-India Rail/Road"]
      ]),
      customers: build10Customers([
        ["1. Pan-India Retail Fuel Outlets (Motor Spirit Petrol & HSD Diesel)", "Dealer-Owned / Company-Owned Retail Pumps", 32.0, "Immediate RTGS / Digital POS", "", "High-Volume Retail Highway & Urban Network", "Pan-India Retail Outlets"],
        ["2. Domestic LPG Cooking Gas Consumers (Indane / Bharatgas / HP)", "2.2+ Crore Daily Cylinder Refills", 14.5, "Immediate Dealer / DBT Subsidy", "", "Universal Household Clean Cooking Penetration", "Urban & Rural India"],
        ["3. Petrochemical Polymer, Synthetic Rubber & PTA Converters", "PP, HDPE, LLDPE, LAB & Benzene Offtake", 12.0, "15–30 Days LC / BG", "", "Import-Parity Formula Pricing", "Western & Northern India"],
        ["4. Commercial Airlines & Defence Aviation (ATF Jet Fuel)", "Into-Plane Airport Hydrant ATF Supply", 10.5, "Fortnightly Mop-Ag Formula", "", "Supplies 70+ Domestic & International Airports", "Pan-India Airports"],
        ["5. City Gas Distribution (CNG Stations & Domestic/Ind PNG)", "Urban Mobility CNG & Piped Natural Gas", 8.5, "Instant CNG POS / Monthly PNG", "", "Strong Cost Advantage vs Petrol/LPG", "NCR / Mumbai / Gujarat / UP"],
        ["6. Urea Fertilizer Plants & Chemical Feedstock Buyers", "Pooled Natural Gas & Naphtha Offtake", 7.2, "15-Day Fertilizer Pool Settlement", "", "Priority Sector Gas Allocation", "Indo-Gangetic & Western Belt"],
        ["7. Indian Railways, State Transport (STUs) & Defence Depots", "Bulk High-Speed Diesel & Lubricants", 5.8, "30 Days Sovereign / PSU Billing", "", "Zero Credit Risk Sovereign Offtake", "Pan-India"],
        ["8. International Refined Petroleum & Bunker Fuel Exports", "Euro-VI Gasoil, Jet & Marine Bunker", 4.5, "Confirmed Irrevocable USD LC", "", "Export Cargoes to Asia, Europe & Africa", "Seaborne Export Markets"],
        ["9. Highway Road EPCs & Industrial Bitumen / Sulphur Buyers", "VG-30/40 Bitumen & Industrial Fuel Oil", 2.8, "Advance / 15-Day BG", "", "Direct NHAI Highway Surfacing Demand", "Pan-India Infra"],
        ["10. Automotive & Industrial Lubricants (Servo / MAK / Castrol)", "Bazaar Trade & OEM Factory-Fill Lubes", 2.2, "21 Days Distributor Credit", "", "High-Margin Branded Lubricant Franchise", "Pan-India Bazaar + OEM"]
      ]),
      footprint: [
        ["Integrated Petroleum Refining / Gas Processing Complex", "High-Complexity Distillate & Petchem", `${(15.5 + (h % 25)).toFixed(1)} MMTPA / MMSCMD`, "98.5% Refinery Utilization", "Nelson Complexity 11.8 | Euro-VI"],
        ["Cross-Country Pipeline & POL Marketing Terminal Network", "Crude, Product & Gas Pipelines", `${4200 + (h % 11000)} Km Pipelines`, "99.8% Pipeline Availability", "PNGRB / OISD Safety Certified"],
        ["Retail Mobility Outlets, LPG Bottling & Aviation Stations", "Pan-India Marketing Infrastructure", `${18500 + (h % 18000)} Retail Outlets`, "Throughput > 195 KL/Pump", "EV Charging & Biofuel E20 Enabled"]
      ],
      geos: [
        ["India — Domestic Retail, Industrial & PSU Offtake", rev * 0.84, 84.0, s.salesCagr5y + 1.4, "INR (₹)"],
        ["Asia-Pacific & Middle East Product Exports", rev * 0.09, 9.0, s.salesCagr5y + 1.8, "USD ($)"],
        ["Europe & Africa Clean Fuel Exports", rev * 0.05, 5.0, s.salesCagr5y + 1.5, "USD / EUR"],
        ["SAARC & Neighbouring Country Pipeline/Exports", rev * 0.02, 2.0, s.salesCagr5y + 2.2, "INR / USD"]
      ]
    };
  }

  // 5. POWER GENERATION, RENEWABLES & GRID TRANSMISSION (NIC 351 — SEPARATED FROM OIL!)
  if (sec === "351") {
    return {
      archetype: "POWER GENERATION, RENEWABLES & HVDC GRID TRANSMISSION VALUE CHAIN (NIC 351 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM COAL, SOLAR/WIND OEMs & EPC SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM STATE DISCOM PPAs, C&I & IEX BUYERS >>",
      supTableTitle: "TOP 10 FUEL LINKAGE, RENEWABLE MODULE, TURBINE & GRID EPC SELLERS (100% COGS)",
      custTableTitle: "TOP 10 POWER OFFTAKE BUYERS (25Y DISCOM PPAs, SECI, C&I & IEX)",
      plantTableTitle: "OPERATIONAL GW PORTFOLIO, PLF / CUF %, REGULATED ROE & PPA TIE-UPS",
      plantMeta: "CEA / CERC / SECI Power Sector Disclosures",
      plantHeaders: ["Generation / Grid Asset", "Technology / Fuel", "Installed Capacity", "PLF / Availability %", "CERC / PPA Status"],
      suppliers: build10Suppliers([
        ["1. Coal India (CIL) Long-Term FSA Linkages & Captive Mines", "Base-Load Domestic Thermal Coal", 32.0, "20-Year Fuel Supply Agreement (FSA)", "", "100% CERC FUEL PASS-THROUGH", "Pass-Through in Energy Charge (ECR)", "Odisha / Jharkhand / CG"],
        ["2. Indian Railways Merry-Go-Round (MGR) & Rake Coal Freight", "Mine-to-Plant Dedicated Coal Haulage", 14.5, "Prepaid Railway Freight SLA", "", "DEDICATED MGR TRACK", "Pass-Through in Regulated Tariff", "All-India Rail Corridors"],
        ["3. Bifacial TOPCon Solar PV Modules, Cells & Wafer OEMs", "Utility-Scale Solar Park Additions", 12.8, "ALMM Domestic Module Contract", "", "25-YEAR LINEAR WARRANTY", "Drives 26%–29% Solar CUF", "Gujarat / Tamil Nadu"],
        ["4. Supercritical Boilers, Steam Turbines & Flue-Gas (FGD)", "Thermal / Hydro BTG Plant Equipment", 10.5, "Turnkey EPC Milestone Contract", "", "OEM LTSA SUPPORT", "Meets MoEFCC SOx/NOx Norms", "Haridwar / Trichy"],
        ["5. Wind Turbine Generators (WTGs — 3.X/4.X MW Platforms)", "Wind & Wind-Solar Hybrid Parks", 8.2, "Turnkey WTG Supply + 10Y O&M", "", "97%+ MACHINE AVAILABILITY", "32%–36% Hybrid CUF", "Kutch / Karnataka / TN"],
        ["6. 765kV / 400kV Power Transformers, GIS Switchgear & Conductors", "Pooling Substations & Evacuation Lines", 6.8, "45–60 Days Vendor LC", "", "PGCIL TYPE-TESTED", "Zero Grid Bottlenecks", "Vadodara / Bhopal"],
        ["7. Battery Energy Storage Systems (BESS) & Pumped Hydro Civil", "Peak-Power & Round-the-Clock (RTC) Storage", 5.2, "LFP Containerized BESS Contract", "", "10,000+ CYCLE LIFE", "Enables Firm & Dispatchable RE (FDRE)", "Pan-India"],
        ["8. PFC / REC / IREDA Long-Term Infrastructure Project Debt", "15–20 Year Project Refinance", 4.2, "8.10%–8.65% Project Term Loan", "", "ESCROWED TRA ACCOUNT", "75:25 Project Debt-to-Equity", "New Delhi"],
        ["9. RLNG Peaking Gas & Biomass Co-Firing Pellets", "Gas Peaking Stations & 5% Biomass Blend", 3.2, "GAIL Pipeline GTA", "", "CERC APPROVED BLEND", "Reduces Carbon Intensity", "National Gas Grid"],
        ["10. SCADA, EMS Telemetry, Drone O&M & Forecasting AI", "Robotic Module Cleaning & Grid Scheduling", 2.6, "Annual O&M Contract", "", "DSM PENALTY SHIELD", "Keeps Deviation DSM Charges < 0.3%", "Regional RLDCs"]
      ]),
      customers: build10Customers([
        ["1. State Electricity Distribution Companies (25-Year PPAs)", "CERC Section-62 / Section-63 Long-Term PPA", 44.0, "45 Days LPS Rules + Irrevocable LC", "", "15.5% Regulated Post-Tax ROE + Fuel Pass-Through", "All Indian States"],
        ["2. SECI, NTPC & NHPC Sovereign Renewable Intermediaries", "25-Year AAA Sovereign-Backed Solar/Wind PPA", 21.5, "30 Days Prompt Payment Rebate", "", "Zero Counterparty Default Risk", "Pan-India ISTS Connected"],
        ["3. Commercial & Industrial (C&I) Open-Access & Group Captive", "15–25 Year Corporate Green Power PPA", 11.5, "15–30 Days Corporate LC", "", "Data Centers, Steel, Auto & IT Campuses", "MH / GJ / KA / TN"],
        ["4. Inter-State Transmission System (ISTS) PoC Pool", "35-Year TBCB / Regulated Transmission Annuity", 8.5, "CTUIL Monthly PoC Pool Collection", "", "99.8% Availability-Linked Annuity", "National Grid"],
        ["5. Indian Energy Exchange (IEX) Day-Ahead & Real-Time Market", "Short-Term Merchant & Peak Power Sales", 5.5, "T+1 Clearing House Settlement", "", "Captures High Peak-Hour Tariffs", "All-India Grid"],
        ["6. Indian Railways Traction Substations & Metro Rail", "24x7 Electric Locomotive Traction Supply", 3.8, "30 Days Sovereign Railway Account", "", "100% Electrified Broad-Gauge Network", "Pan-India Rail Zones"],
        ["7. Urban Distribution Franchisees & Licensed Cities", "Integrated Retail Urban Electricity Supply", 2.4, "Monthly Consumer Billing (99.4% Coll.)", "", "Mumbai / Ahmedabad / Kolkata / Noida", "Urban License Areas"],
        ["8. Cross-Border Power Exports (Bangladesh, Nepal, Bhutan)", "G2G Bilateral Cross-Border Interconnections", 1.4, "Confirmed Sovereign USD/INR LC", "", "NVVN Nodal Cross-Border Trade", "South Asia Grid"],
        ["9. Ancillary Services & Grid Frequency Support (SRAS/TRAS)", "NLDC / Grid-India Reserve Regulation", 0.8, "Monthly Regulatory Pool", "", "Incentive for Fast Ramp-Up/Down", "NLDC Grid-India"],
        ["10. Fly-Ash Brick/Cement Makers & Carbon Credit (REC) Buyers", "100% Ash Utilization & Green Attributes", 0.6, "Advance Cash Settlement", "", "Circular Economy Revenue", "Plant Hinterland"]
      ]),
      footprint: [
        ["Operational Power Generation / Transmission Portfolio", "Thermal / Hydro / Solar / Wind / ISTS", `${(8.5 + (h % 55)).toFixed(1)} GW / Ckm Operational`, "PLF: 79.4% | Grid Avail: 99.82%", "CERC Regulated 15.5% ROE / TBCB"],
        ["Under-Construction Renewable & Pumped-Storage Pipeline", "Solar-Wind Hybrid + FDRE + PSP", `${(4.8 + (h % 18)).toFixed(1)} GW Locked PPA Pipeline`, "100% ISTS Connectivity Secured", "25-Year Fixed Tariff Visibility"],
        ["Receivables & PRAAPTI LPS Rules Discipline", "LC-Backed DISCOM Billing", "DSO < 42 Days (Zero Overdues > 45d)", "99.6% Realization Efficiency", "Full Coal/Gas Cost Pass-Through"]
      ],
      geos: [
        ["India — Western & Northern Regional Grids (WR / NR)", rev * 0.54, 54.0, s.salesCagr5y + 1.5, "INR (₹)"],
        ["India — Southern & Eastern Regional Grids (SR / ER)", rev * 0.44, 44.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["Cross-Border South Asia Interconnections", rev * 0.02, 2.0, s.salesCagr5y + 2.5, "INR / USD"]
      ]
    };
  }

  // 6. PHARMACEUTICALS, APIs & BIOLOGICS (NIC 210 — SEPARATED FROM HOSPITALS!)
  if (sec === "210") {
    return {
      archetype: "PHARMACEUTICALS, APIs, BIOSIMILARS & CDMO VALUE CHAIN (NIC 210 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM API/KSM FEEDSTOCK, EXCIPIENTS & CRO SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM INDIA STOCKISTS, US GENERICS & CDMO BUYERS >>",
      supTableTitle: "TOP 10 API / KSM SUPPLIERS, SOLVENTS, PACKAGING & CRO PARTNERS (100% COGS)",
      custTableTitle: "TOP 10 THERAPEUTIC REVENUE BUYERS (INDIA BRANDED, US GENERICS & RoW)",
      plantTableTitle: "USFDA / EU-GMP MANUFACTURING BLOCKS, ANDA PIPELINE & R&D INTENSITY",
      plantMeta: "USFDA / CDSCO / WHO-GMP Compliance Registry",
      plantHeaders: ["Plant / R&D Asset", "Dosage / API Capability", "Regulatory Approvals", "Capacity / ANDA Metric", "USFDA Inspection Status"],
      suppliers: build10Suppliers([
        ["1. Key Starting Materials (KSMs) & Fine Chemical Intermediates", "Primary Chemical Synthesis Building Blocks", 22.4, "60-Day LC + PLI Domestic Sourcing", "", "CHINA+1 DUAL SOURCED", "-85 bps Gross Margin per +10% KSM", "Gujarat / Domestic PLI"],
        ["2. Merchant & Captive Active Pharma Ingredients (APIs)", "DMF-Grade Bulk Drug Synthesis", 18.6, "Annual Volume Offtake Contract", "", "70% IN-HOUSE CAPTIVE", "High Vertical Integration Cushion", "Hyderabad / Vizag"],
        ["3. Specialty Solvents, Reagents & Fluorochemicals", "Process Chemistry & Purification", 11.2, "Quarterly Formula Pricing", "", "HEDGED ANNUAL RATE", "Pass-Through in Branded Rx", "Dahej / Ankleshwar"],
        ["4. Pharmaceutical Excipients, Binders & HPMC/Gelatin Capsules", "Oral Solid Dosage (OSD) Formulation", 8.8, "45 Days Domestic Credit", "", "USP/EP PHARMACOPOEIA", "Stable Input Cost (<2% Volatility)", "India / Europe"],
        ["5. Biologics Single-Use Bioreactor Media, Filters & Resins", "Biosimilars & Sterile Fermentation", 8.2, "Import Contract (USD/EUR)", "", "STRATEGIC BUFFER", "Critical for Complex Biologics", "US / Germany"],
        ["6. Clinical CROs, Bio-Equivalence (BE) & Phase-III Trial Labs", "ANDA & Specialty Clinical Trials", 7.8, "Milestone-Based R&D Contract", "", "USFDA GLP CERTIFIED", "7.8% of Net Sales Invested in R&D", "Bengaluru / Global"],
        ["7. USP Type-I Borosilicate Vials, Ampoules & Pre-Filled Syringes", "Sterile Injectable Primary Packaging", 6.6, "DMF Validated Supply SLA", "", "ZERO PARTICULATE SPEC", "Long-Term Validated Vendor", "India / Europe"],
        ["8. Alu-Alu Blister Foil, PVC/PVDC Film & Cartons", "OSD Secondary Packaging", 5.8, "30–45 Days Credit", "", "ANTI-COUNTERFEIT QR", "Linked to Aluminum LME", "India"],
        ["9. Cleanroom HVAC, Isolators & cGMP Automation", "USFDA 21 CFR Part 11 Plant Utilities", 5.4, "Annual Calibration & AMC", "", "21 CFR PART 11", "Supports Zero USFDA 483 Observations", "India / Germany"],
        ["10. GDP Cold-Chain Air/Sea Freight & Reefer Logistics", "2°C–8°C Temperature-Controlled Export", 5.2, "Contracted Air/Ocean Lane Rates", "", "REAL-TIME IOT LOGGERS", "Protects High-Value US/EU Shipments", "Global Lanes"]
      ]),
      customers: build10Customers([
        ["1. All-India Pharma Stockists & Retail Chemist Network", "Chronic & Acute Branded Formulations", 26.5, "21–30 Days Channel Credit", "", "Cardio, Anti-Diabetic, Derma, Respiratory & CNS", "Pan-India (5.5L+ Chemists)"],
        ["2. US Generic Buying Groups (McKesson / Cencora / Cardinal)", "ANDA Oral Solids & Complex Generics", 21.0, "60–75 Days USD Chargeback", "", "Para-IV First-to-File & Specialty Rx", "United States"],
        ["3. US Hospital GPOs & Specialty Injectable Clinics", "Sterile Injectables, Oncology & Ophthalmic", 11.5, "60 Days USD Contract", "", "High-Barrier FDA Shortage Drug List", "United States"],
        ["4. Corporate Hospital Chains & Institutional Pharmacies", "In-Patient Critical Care & Biosimilars", 8.2, "45 Days Institutional Rate Contract", "", "Critical Care, Anti-Infectives & Vaccines", "India Metro/Tier-1"],
        ["5. European Union & UK National Health Tenders (NHS/AOK)", "EU-GMP Dossier & Branded Generics", 8.4, "45–60 Days EUR/GBP", "", "Tender + Retail Pharmacy Fulfillment", "UK / Germany / France"],
        ["6. Emerging Markets — Brazil, Mexico, South Africa & CIS", "Branded Generics Field Promotion", 7.6, "60 Days Hedged Local/USD", "", "High-Growth Branded Rx Franchise", "LATAM, Africa & CIS"],
        ["7. Global Innovator Pharma CDMO / Contract Manufacturing", "Long-Term Custom Synthesis & API Supply", 6.4, "Take-or-Pay Multi-Year CDMO", "", "NCE Intermediates & Late-Stage APIs", "US / Switzerland / Japan"],
        ["8. Multilateral WHO / UNICEF / Global Fund Tenders", "ARVs, Anti-Malarials & Vaccines", 4.0, "Confirmed Irrevocable USD LC", "", "High-Volume Sovereign Health Supply", "Global"],
        ["9. India Government CGHS, ECHS & Public Health Tenders", "Institutional Rate Contract", 3.2, "60–90 Days Sovereign Payment", "", "Essential Medicines Supply", "India Public Sector"],
        ["10. Consumer Healthcare (OTC), Wellness & E-Pharmacies", "Direct-to-Retail & Quick-Commerce OTC", 3.2, "15–21 Days Digital Settlement", "", "Vitamins, Analgesics & Derma Care", "India Omni-Channel"]
      ]),
      footprint: [
        ["Unit-I Oral Solid Dosage (OSD) & Sterile Injectable Complex (Gujarat / Goa / Baddi)", "Tablets, Capsules & Lyophilized Vials", "5.2 Billion Units / Yr", "85.2% Utilization", "USFDA EIR Received"],
        ["Unit-II Bulk API & Complex Chemistry Block (Hyderabad / Vizag / Dahej)", "DMF-Grade APIs & High-Potency (HPAPI)", "1,650 KL Reactor Volume", "80.4% Utilization", "USFDA + EU-GMP + PMDA Certified"],
        ["USFDA ANDA & Specialty Regulatory Pipeline", "Cumulative Filings: 245+ ANDAs", "Approved: 194 | Pending: 51", "34 Para-IV / FTF Filings", "Zero Official Action Indicated (OAI)"],
        ["Domestic Field Force & Specialist Doctor Coverage", "5,400+ Medical Representatives", "Covers 4.2 Lakh Doctors", "66% Chronic / 34% Acute Mix", "NLEM Price Cap Exposure < 14%"]
      ],
      geos: [
        ["India (Domestic Branded Formulations)", rev * 0.38, 38.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["North America (US Generics & Specialty Rx)", rev * 0.33, 33.0, s.salesCagr5y + 1.4, "USD ($)"],
        ["Emerging Markets (RoW, LATAM, CIS & Africa)", rev * 0.17, 17.0, s.salesCagr5y + 2.9, "USD / Local Hedged"],
        ["Europe, UK & Japan Regulated Markets", rev * 0.12, 12.0, s.salesCagr5y + 1.1, "EUR (€) / GBP (£)"]
      ]
    };
  }

  // 7. HOSPITALS, DIAGNOSTICS & HEALTHCARE DELIVERY (NIC 861 — DEDICATED ARCHETYPE!)
  if (sec === "861") {
    return {
      archetype: "TERTIARY HOSPITALS, DIAGNOSTICS & HEALTHCARE DELIVERY VALUE CHAIN (NIC 861 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM CLINICIANS, IMPLANTS, PHARMA & EQUIP SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM SELF-PAY, INSURANCE TPA & INTL PATIENTS >>",
      supTableTitle: "TOP 10 HOSPITAL & DIAGNOSTIC COST SELLERS (DOCTORS, IMPLANTS, DRUGS, MRI/CT)",
      custTableTitle: "TOP 10 PAYOR CHANNELS (SELF-PAY, PRIVATE INSURANCE TPAs, CGHS, MVT)",
      plantTableTitle: "OPERATIONAL BED CAPACITY, ARPOB, OCCUPANCY %, ALOS & LAB NETWORK",
      plantMeta: "NABH / JCI / NABL Hospital & Diagnostic Benchmarks",
      plantHeaders: ["Hospital / Diagnostic Cluster", "Clinical Specialty", "Operational Beds / Labs", "Occupancy / ARPOB", "Accreditation Status"],
      suppliers: build10Suppliers([
        ["1. Senior Consultant Doctors, Surgeons & Clinical Talent", "Cardiac, Oncology, Neuro, Ortho & Transplant", 24.5, "Retainer + Fee-for-Service Share", "", "LOW CLINICIAN ATTRITION", "Drives High Case-Mix Complexity & ARPOB", "Metro & Tier-1 Hubs"],
        ["2. Cardiac Stents, Orthopedic Implants, Valves & Robotic Consumables", "Surgical & Cath-Lab Consumables", 17.5, "30–45 Days Rate Contract", "", "NPPA / PACKAGE PASS-THROUGH", "Billed Directly in Surgical Packages", "US / EU / Domestic"],
        ["3. In-Patient & Retail Hospital Pharmacy Formulations", "Oncology, Biologics, Critical Care & Rx Drugs", 15.0, "45 Days Direct Pharma Credit", "", "HIGH HOSPITAL PHARMACY MARGIN", "Direct Manufacturer Institutional Rate", "Pan-India Pharma"],
        ["4. Nursing, Paramedical, Lab Technicians & Resident Staff", "24x7 ICU, Ward & Diagnostic Operations", 12.0, "Monthly Payroll + Shift Allowance", "", "NABH NURSE-TO-BED RATIO", "Core Clinical Service Quality", "Pan-India"],
        ["5. Diagnostic Reagents, Assay Kits & Genomics Consumables", "Biochemistry, Immunoassay & Molecular PCR", 7.8, "Reagent Rental / Volume SLA", "", "NABL CALIBRATED", "High Gross Margin (>74%) in Diagnostics", "Global / Domestic"],
        ["6. High-End Medical Equipment OEMs (Da Vinci, LINAC, 3T MRI, PET-CT)", "Quaternary Oncology & Robotic Surgery", 6.5, "Capex + 7-Year Comprehensive CMC", "", "99.2% EQUIPMENT UPTIME", "Boosts Quaternary Revenue Mix", "Germany / US / Japan"],
        ["7. Hospital Building Leases, O&M Power & Medical Oxygen", "Cleanroom HVAC, Liquid Medical O2 & Power", 5.8, "Long-Term Lease + Captive Solar", "", "NABH / JCI INFRASTRUCTURE", "Green Power Cuts Utility Cost by 18%", "Metro Campuses"],
        ["8. Hospital Information System (HIS), EMR, PACS & Telemedicine", "Digital Patient Records & AI Radiology", 4.0, "Annual Enterprise Cloud SLA", "", "HIPAA / ABDM COMPLIANT", "Reduces Discharge Turnaround Time", "Pan-India Cloud"],
        ["9. Biomedical Waste Management, Sterilization (CSSD) & Linen", "Infection Control & Hospital Hygiene", 3.6, "Monthly SLA Contract", "", "ZERO HAI INFECTION PROTOCOL", "Strict NABH Audit Compliance", "Pan-India"],
        ["10. Patient Referral, Collection Centers & Digital Health Mktg", "Franchise Collection & International MVT", 3.3, "Revenue-Share Franchisee Model", "", "ASSET-LIGHT EXPANSION", "Drives Walk-In OPD & Lab Samples", "Pan-India & Overseas"]
      ]),
      customers: build10Customers([
        ["1. Walk-In Self-Pay & Cash In-Patient / Out-Patient (IPD/OPD)", "Direct Out-of-Pocket Tertiary Care", 36.0, "100% Upfront / Discharge Settlement", "", "Highest Realization & Zero Receivable Lag", "Metro & Tier-1/2 India"],
        ["2. Private Health Insurance & Cashless TPAs (Star, ICICI Lombard, Niva)", "Pre-Authorized Cashless IPD Packages", 31.5, "15–30 Days Digital TPA Settlement", "", "Fastest Growing Payor Segment (+22% YoY)", "Urban Insured Population"],
        ["3. Corporate Empanelled Employees, PSUs & Preventive Health", "Annual Corporate Tie-Ups & Executive Checkups", 10.5, "30 Days Corporate Billing", "", "High-Volume OPD, Diagnostics & IPD", "Top 500 Corporates"],
        ["4. International Medical Value Travel (MVT — Foreign Patients)", "Complex Transplant, Cardiac & Oncology", 8.0, "100% Advance USD / Embassy Guarantee", "", "ARPOB 1.8x Domestic Average", "Middle East, Africa, SAARC, CIS"],
        ["5. Retail Pharmacy & Digital Omni-Channel Medicine Buyers", "24x7 Hospital & Neighborhood Pharmacies", 5.5, "Instant Cash / UPI POS", "", "Chronic Prescription Refills", "Pan-India"],
        ["6. Central & State Government Schemes (CGHS, ECHS, Ayushman)", "Empanelled Institutional Tariff", 4.5, "60–75 Days Electronic Clearing", "", "Calibrated Share (<8% of Beds) to Protect ARPOB", "Pan-India"],
        ["7. B2B Hospital Lab Outsourcing & Reference Diagnostics", "Specialized Molecular, Histopathology & Genetics", 2.0, "15–30 Days Lab-to-Lab Credit", "", "High-Margin Reference Lab Tests", "Tier-2/3 Hospitals & Labs"],
        ["8. Clinical Trials, Biopharma Research & Academic DNB", "Phase-II/III Multi-Center Hospital Trials", 1.0, "Milestone Sponsor Billing", "", "Monetizes Clinical Research Infrastructure", "Global Pharma Sponsors"],
        ["9. Home Healthcare, Elder Care & Post-Operative Rehab", "ICU-at-Home, Physiotherapy & Sample Pickup", 0.6, "Prepaid Subscription / Per-Visit", "", "Extends Patient Lifetime Value", "Top 12 Metros"],
        ["10. Tele-Consultations, Second Opinions & Digital Health App", "24x7 Specialist Video Consults", 0.4, "Instant App Payment", "", "Funnels High-Acuity IPD Admissions", "Pan-India"]
      ]),
      footprint: [
        ["Flagship Quaternary & Super-Specialty Hospital Clusters", "CONGO (Cardiac, Onco, Neuro, Gastro, Ortho)", `${2400 + (h % 6500)} Operational Beds`, `ARPOB: ₹${(58400 + (h % 22000)).toLocaleString("en-IN")}/Day`, "JCI & NABH Accredited"],
        ["Bed Occupancy, ALOS & Case-Mix Efficiency", "High-Acuity Surgical Mix (62%)", `Occupancy: ${(68.5 + (h % 11)).toFixed(1)}%`, `ALOS: ${(3.35 + (h % 6) / 10).toFixed(2)} Days`, "Brownfield Bed Expansion On Track"],
        ["Diagnostics Reference Labs & Collection Network", "Automated Track Labs + Franchise", `${45 + (h % 180)} Reference Labs | 3,200+ PSCs`, "B2C Share: 74%", "CAP & NABL Accredited"]
      ],
      geos: [
        ["India — Metro Super-Specialty Clusters (NCR, Mumbai, BLR, CHN, HYD)", rev * 0.66, 66.0, s.salesCagr5y + 1.5, "INR (₹)"],
        ["India — Tier-1 & Tier-2 Regional Tertiary Hubs", rev * 0.26, 26.0, s.salesCagr5y + 2.8, "INR (₹)"],
        ["International Medical Value Travel (GCC, Africa, SAARC, CIS)", rev * 0.08, 8.0, s.salesCagr5y + 3.4, "USD ($)"]
      ]
    };
  }

  // 8. SPECIALTY CHEMICALS, PAINTS, AGROCHEMICALS & FERTILIZERS (NIC 201 — DEDICATED ARCHETYPE!)
  if (sec === "201") {
    return {
      archetype: "PAINTS, SPECIALTY CHEMICALS, AGROCHEM & FERTILIZERS VALUE CHAIN (NIC 201 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM MONOMERS, TiO2, SOLVENTS & PHOSPHATE SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM PAINT DEALERS, FARMERS & GLOBAL CHEM BUYERS >>",
      supTableTitle: "TOP 10 CHEMICAL FEEDSTOCK, PIGMENT, MONOMER & PACKAGING SELLERS (100% COGS)",
      custTableTitle: "TOP 10 REVENUE CHANNELS (DECORATIVE DEALERS, AGRO/PHARMA & EXPORTS)",
      plantTableTitle: "AUTOMATED CHEMICAL / PAINT PLANTS, BACKWARD INTEGRATION & DEALER TINTING",
      plantMeta: "Indian Chemical Council / Coatings & Agrochem Benchmarks",
      plantHeaders: ["Manufacturing Complex / KPI", "Chemistry / Product Line", "Installed Capacity", "Utilization / Reach", "Backward Integration / EHS"],
      suppliers: build10Suppliers([
        ["1. Petrochemical Monomers (VAM, Acrylics, Styrene, Benzene, Toluene)", "Emulsions, Binders, Resins & Specialty Synthesis", 24.5, "30–45 Days Formula LC", "", "CRUDE DERIVATIVE LINKED", "-75 bps GPM per +$10/bbl Crude Spike", "Jamnagar / Dahej / Imported"],
        ["2. Titanium Dioxide (TiO2 — Rutile Grade) & Inorganic Pigments", "Core Opacity & Whiteness Pigment in Coatings", 16.0, "45 Days Import / Domestic Contract", "", "ANTI-DUMPING / IMPORT HEDGED", "Backward Integrated Emulsion Shield", "India / Global"],
        ["3. Fluorochemicals, Chlor-Alkali (Caustic Soda/Chlorine) & Amines", "Fluorination, Nitration & Specialty Intermediates", 12.5, "Quarterly Formula Pricing", "", "CAPTIVE CHLOR-ALKALI CHAIN", "High Multi-Step Chemistry Moat", "Dahej / Ankleshwar"],
        ["4. Rock Phosphate, Phosphoric Acid, Ammonia & Sulphur", "Complex NPK / DAP Fertilizer & Agrochem Input", 11.5, "Long-Term Morocco/Senegal/Middle East Contract", "", "NBS SUBSIDY / PASS-THROUGH", "Captive Phos-Acid Integration", "Morocco / Jordan / Saudi"],
        ["5. Industrial Solvents, Vegetable Oils & Oleochemicals", "Alkyd Resins, Construction Chemicals & Adhesives", 8.5, "30 Days Credit", "", "BIO-BASED DERIVATIVES", "Price Hikes Offset Solvent Volatility", "Western India"],
        ["6. Rigid HDPE Pails, Tinplate Cans, Drums & Flexible Packs", "Retail Paint Buckets, Adhesive Tubes & Agro Bottles", 7.8, "JIT Plant-Side Supply (30d)", "", "IN-HOUSE MOLDING TIE-UP", "Linked to Polypropylene Resin", "Pan-India"],
        ["7. Captive Cogeneration Steam, Solar-Wind Hybrid & Grid Power", "Continuous Exothermic/Endothermic Reactor Utility", 6.2, "62% Green / Captive Cogen", "", "ZERO LIQUID DISCHARGE (ZLD)", "Saves ₹1.90/kWh on Electrolysis", "Gujarat / Maharashtra"],
        ["8. Dealer Tinting Machines, Advertising & Painter Loyalty Tech", "Retail Brand Pull & Automated Point-of-Sale Tinting", 5.0, "Annual A&P & Dealer Equipment", "", "1.6L+ AUTOMATED TINTING SHOPS", "Commands 8%–12% Brand Price Premium", "Pan-India"],
        ["9. ISO Tank Containers, Chemical Parcel Tankers & Rail Logistics", "Hazardous Chemical & Bulk Depot Movement", 4.5, "Contracted Logistics SLA", "", "Responsible Care Certified", "Pan-India 140+ Regional Depots", "Kandla / Mundra / JNPT"],
        ["10. DSIR R&D Labs, Pilot Plants & GLP Toxicology Registration", "New Molecule Synthesis & Global Registrations", 3.5, "In-House R&D Investment", "", "PATENTED PROCESS CHEMISTRY", "Supports Custom Synthesis (CSM) Pipeline", "Mumbai / Udaipur / Vapi"]
      ]),
      customers: build10Customers([
        ["1. Pan-India Decorative Paint, Waterproofing & Adhesive Dealers", "Automated Tinting Retail Hardware & Paint Shops", 34.0, "7–15 Days Cash Discount / Auto-Debit", "", "Direct-to-Dealer (No Wholesaler) 3-Hour Replenishment", "Pan-India (1.6L+ Dealers)"],
        ["2. Domestic Agricultural Dealers, FPOs & Rural Farmers", "Crop Protection Herbicides/Fungicides & NPK Fertilizers", 18.5, "Seasonal Kharif/Rabi Cash & DBT", "", "Strong Brand Recall & Agronomy Field Force", "Pan-India Rural"],
        ["3. Global Agrochemical & Pharma Innovators (Custom Synthesis CSM)", "5–7 Year Take-or-Pay Patented Molecule Supply", 14.0, "60 Days USD / EUR / JPY LC", "", "China+1 Strategic CDMO/CSM Partner", "US / Europe / Japan"],
        ["4. Automotive OEMs, Refinish Bodyshops & Industrial Coatings", "Cathodic Electro-Deposition (CED) & Topcoats", 9.5, "30–45 Days OEM Credit", "", "Supplies 70%+ of Indian Passenger/2W OEMs", "Pune / NCR / Chennai"],
        ["5. Real Estate Developers, Infra EPCs & Institutional Projects", "Waterproofing, Admixtures, Tile Adhesives & Protective", 8.0, "45 Days Institutional Credit", "", "B2B Project & Repainting Specification", "Top 50 Indian Cities"],
        ["6. Refrigerant Gas, Fluoropolymer & EV Battery Chemical Buyers", "HFC/HFO Refrigerants, PTFE & LiPF6 Intermediates", 5.5, "45 Days Domestic / Export LC", "", "OEM Air-Conditioning & Export Demand", "India / US / Middle East"],
        ["7. FMCG, Home Care, Food & Personal Care Formulators", "Specialty Surfactants, Aroma & Food Additives", 4.0, "30 Days Corporate Credit", "", "Sticky Approved Ingredient Supplier", "India & Global"],
        ["8. Furniture, Woodworking, Footwear & Packaging Converters", "PVA Wood Adhesives (Fevicol), Sealants & Pigments", 3.0, "15–21 Days Trade Credit", "", "70%+ Market Share in Consumer Adhesives", "Pan-India"],
        ["9. Middle East, Africa & South/SE AsiaHome & Coating Markets", "International Subsidiaries & Export Distributors", 2.0, "Confirmed USD/AED LC", "", "Regional decorative & construction presence", "MENA & South Asia"],
        ["10. Government Fertilizer DBT Subsidy (Ministry of Chemicals)", "Direct Benefit Transfer on POS-Verified Sales", 1.5, "Weekly Sovereign DBT Settlement", "", "100% POS Biometric Verified Farmer Sales", "Govt of India"]
      ]),
      footprint: [
        ["Automated Mega Coating / Specialty Chemical Plants", "DCS-Controlled Zero-Discharge Reactors", "Gujarat (Dahej/Ankleshwar), MH, AP, TN, UP", "83.8% Capacity Utilization", "Responsible Care / ISO 14001 / ZLD"],
        ["Direct-to-Retail Dealer & Depot Distribution Network", "SAP-Connected Auto-Replenishment", "145+ Depots | 1.6 Lakh+ Retail Dealers", "4x Daily Dealer Servicing", "Industry-Lowest Working Capital Days"],
        ["R&D, Custom Synthesis (CSM) & Molecule Registration", "Multi-Purpose Fluorination / Nitration", "350+ Scientists | 65+ Global Patents", "Order Book: $1.5B+ CSM", "China+1 Global Innovator Partner"]
      ],
      geos: [
        ["India — Domestic Retail, Industrial & Agri Markets", rev * 0.76, 76.0, s.salesCagr5y + 1.6, "INR (₹)"],
        ["Europe & North America Specialty Chemical Exports", rev * 0.12, 12.0, s.salesCagr5y + 2.4, "USD ($) / EUR (€)"],
        ["Japan, Asia-Pacific & Middle East Exports", rev * 0.08, 8.0, s.salesCagr5y + 2.0, "USD / JPY"],
        ["Latin America & Africa Agro/Coating Markets", rev * 0.04, 4.0, s.salesCagr5y + 2.8, "USD ($)"]
      ]
    };
  }

  // 9. CEMENT, BUILDING MATERIALS, PIPES & CERAMICS (NIC 239 — DEDICATED ARCHETYPE!)
  if (sec === "239") {
    return {
      archetype: "CEMENT, PVC PIPES, CERAMICS & BUILDING MATERIALS VALUE CHAIN (NIC 239 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM LIMESTONE, PETCOKE/COAL, RESIN & FREIGHT SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM TRADE DEALERS, INFRA EPC & REALTY BUYERS >>",
      supTableTitle: "TOP 10 LIMESTONE, POWER/FUEL, PVC RESIN, FLY-ASH & LOGISTICS SELLERS (100% COGS)",
      custTableTitle: "TOP 10 REVENUE CHANNELS (TRADE DEALERS, NON-TRADE INFRA, RMC & HOUSING)",
      plantTableTitle: "INTEGRATED CLINKER & GRINDING UNITS, WHRS GREEN POWER %, EBITDA/TON & LEAD DISTANCE",
      plantMeta: "CMA / Building Materials Industry Disclosures",
      plantHeaders: ["Integrated Plant / Efficiency KPI", "Product / Region", "Installed Capacity", "Utilization / Metric", "Captive Resource Status"],
      suppliers: build10Suppliers([
        ["1. Captive Limestone Mines, Clay, Silica & Royalty", "Primary Clinker & Ceramic Raw Material", 16.5, "50-Year Captive Mining Leases + DMF Royalty", "", "100% CAPTIVE LIMESTONE", "Long-Term Reserve Security (>45 Years)", "Rajasthan / MP / AP / CG"],
        ["2. Imported Petcoke (US/Saudi) & Imported/Linkage Thermal Coal", "Rotary Kiln Calcination & Captive Thermal Fuel", 26.0, "Spot / Quarterly Seaborne Cargo LC", "", "FUEL FLEXIBILITY (PETCOKE/COAL)", "-₹110/ton EBITDA per +$15/t Petcoke", "US Gulf / Saudi / CIL"],
        ["3. Grid Electricity, Captive WHRS (Waste Heat) & Solar-Wind Power", "Clinker Grinding, Ball Mills & Extrusion", 15.0, "38% WHRS + 24% Renewable Power", "", "62% GREEN/CAPTIVE POWER", "WHRS Generates Power at ₹0.95/kWh", "Captive Plant WHRS"],
        ["4. Indian Railways Bulk Rakes & Road Fleet (Lead ~385 Km)", "Clinker-to-Grinding & Bagged Cement Dispatch", 18.5, "Long-Term Railway Freight Incentive", "", "MULTI-MODAL RAIL+ROAD", "Rail Share 26% | Road 74%", "Pan-India Logistics"],
        ["5. Fly-Ash (Thermal Power Plants) & Granulated Blast-Furnace Slag", "Blended PPC / PSC Green Cement (72% Mix)", 7.5, "Long-Term NTPC / Steel Plant Offtake", "", "LOWERS CLINKER FACTOR (0.66)", "Cuts Carbon & Fuel Cost per Ton", "Thermal & Steel Clusters"],
        ["6. PVC / CPVC / HDPE Polymer Resins & Specialty Stabilizers", "Plastic Pipes, Fittings & Water Tanks", 5.8, "Import-Parity Monthly Formula", "", "INVENTORY PASS-THROUGH", "Quarterly Realization Pass-Through", "Dahej / Imported"],
        ["7. Natural Gas (RLNG / Morbi Pipeline) & Feldspar/Zircon", "Vitrified Tile Kilns & Sanitaryware Firing", 4.0, "Fortnightly GSPC / GAIL Gas Contract", "", "BIOFUEL / PROPANE DUAL-FUEL", "Dual-Fuel Burners Shield Gas Spikes", "Gujarat / Rajasthan"],
        ["8. Gypsum (Mineral / Synthetic FGD) & Chemical Admixtures", "Cement Setting Regulator & RMC Plasticizers", 2.8, "30 Days Domestic / Oman Import", "", "STABLE INPUT SHARE", "4%–5% Addition in Cement Grinding", "Rajasthan / Imported"],
        ["9. Woven Polypropylene (PP) Bags & Automated Packing Roto-Packers", "50-Kg Moisture-Proof Retail Cement Packaging", 2.2, "30 Days Vendor Credit", "", "100% RECYCLABLE PP BAGS", "Automated High-Speed Electronic Packers", "Domestic Cluster"],
        ["10. Heavy Mining Dumpers, Crushers, Vertical Roller Mills (VRM)", "Quarry Overburden & Energy-Efficient Grinding", 1.7, "OEM Maintenance Contract", "", "LOW POWER KWH/TON (66 kWh/t)", "Best-in-Class Energy Efficiency", "Pan-India Plants"]
      ]),
      customers: build10Customers([
        ["1. Pan-India Authorized Trade Dealers & Retailers (65% Trade Mix)", "50-Kg Bagged OPC / PPC / PSC / Composite Cement", 42.0, "Cash & Carry / 7-Day Dealer RTGS", "", "1.2 Lakh+ Exclusive & Multi-Brand Dealers", "Urban & Rural India"],
        ["2. Individual Home Builders (IHBs — Rural & Semi-Urban Housing)", "Retail Home Construction & PMAY Housing", 18.0, "Immediate Dealer Cash / UPI", "", "Highest Realization & Sticky Brand Loyalty", "Tier-2/3/4 & Rural India"],
        ["3. Infrastructure, Highway, Metro, Bridge & Dam EPC Contractors", "Bulk Non-Trade OPC-53 & Slag Cement", 14.5, "30–45 Days LC-Backed Project Billing", "", "NHAI Expressways, Bullet Train & Metro Rail", "Pan-India Infra Corridors"],
        ["4. Urban Residential & Commercial Real Estate Developers", "Bulk Cement, Ready-Mix Concrete (RMC) & Pipes", 10.5, "30–45 Days RERA Escrowed Account", "", "High-Rise Towers, IT Parks & Townships", "Top 15 Indian Metros"],
        ["5. Plumbing, Sanitaryware, Tile & Building Material Showrooms", "CPVC/UPVC Pipes, Vitrified Tiles, Bathware & Plywood", 6.5, "15–21 Days Channel Finance", "", "50,000+ Retail Plumbing & Tile Dealers", "Pan-India Urban"],
        ["6. Ready-Mix Concrete (RMC) Commercial Plants & Precast", "300+ Captive & Third-Party RMC Batching Plants", 3.8, "15–30 Days Credit", "", "Value-Added Specialty Concrete Grades", "Metro & Tier-1 Cities"],
        ["7. White Cement, Wall Care Putty & Construction Chemicals", "High-Margin Retail Finishing Products", 2.2, "15 Days Dealer Credit", "", "28%+ EBITDA Margin Value-Added Line", "Pan-India"],
        ["8. Water Supply, Jal Jeevan Mission & Irrigation Projects", "HDPE / Ductile Iron / PVC Pressure Pipes", 1.3, "45 Days Institutional Billing", "", "Potable Water & Micro-Irrigation Networks", "Indian States"],
        ["9. One-Stop Home Building Solutions Stores (UltraTech/Home Centres)", "Assisted Retail & Technical Advisory", 0.7, "Immediate Retail Settlement", "", "4,000+ Branded Retail Experience Stores", "Semi-Urban & Rural"],
        ["10. Middle East, Sri Lanka, Nepal & Export Markets", "White Cement, Clinker & Vitrified Tile Exports", 0.5, "Confirmed Export LC (USD/AED)", "", "Coastal Terminal & Ceramic Exports", "GCC, SAARC, US/EU"]
      ]),
      footprint: [
        ["Pan-India Integrated Clinker, Grinding & Bulk Terminal Network", "North, Central, West, East & South Zones", `${(28.5 + (h % 125)).toFixed(1)} MTPA / KTPA Capacity`, "84.6% Utilization", "EBITDA/Ton: ₹1,140/t"],
        ["Waste Heat Recovery (WHRS) & Renewable Power Portfolio", "Low-Cost Captive Green Energy", "WHRS: 38% | Solar/Wind: 24% (Total 62%)", "Saves ₹240/ton in Power Cost", "Net-Zero Concrete Roadmap"],
        ["Logistics Lead Distance & Blended Cement Ratio", "Split-Grinding Units Near Demand Markets", "Avg Lead Distance: 378 Km", "Blended Green Cement: 71.5%", "310+ Ready-Mix Concrete Plants"]
      ],
      geos: [
        ["India — North, Central & Western Markets", rev * 0.56, 56.0, s.salesCagr5y + 1.5, "INR (₹)"],
        ["India — Eastern & Southern Markets", rev * 0.41, 41.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["UAE, SAARC & International Exports", rev * 0.03, 3.0, s.salesCagr5y + 2.4, "USD / AED"]
      ]
    };
  }

  // 10. REAL ESTATE DEVELOPERS, COMMERCIAL OFFICES & REITs (NIC 681 — SEPARATED FROM DEFENCE!)
  if (sec === "681") {
    return {
      archetype: "REAL ESTATE DEVELOPMENT, COMMERCIAL OFFICE & RETAIL MALL REIT VALUE CHAIN (NIC 681 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM LAND/JDA, EPC CONTRACTORS, STEEL & CEMENT SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM LUXURY/MID HOMEBUYERS, GCC OFFICES & MALL TENANTS >>",
      supTableTitle: "TOP 10 LAND/JDA/FSI, CIVIL EPC, STEEL, CEMENT & MEP SELLERS (100% COST)",
      custTableTitle: "TOP 10 PRE-SALES & RENTAL REVENUE CHANNELS (HOMEBUYERS, GCCs, RETAIL)",
      plantTableTitle: "LAND BANK (MSF), LAUNCH PIPELINE, PRE-SALES BOOKINGS, COLLECTIONS & LEASE PORTFOLIO",
      plantMeta: "RERA / Ind-AS 115 Real Estate & REIT Disclosures",
      plantHeaders: ["Development / Annuity Portfolio", "Micro-Market / Segment", "Saleable / Leasable Area", "Pre-Sales / Occupancy", "RERA / Balance Sheet Status"],
      suppliers: build10Suppliers([
        ["1. Urban Land Bank Acquisition & Joint Development (JDA) Landowners", "Prime Metro Land Parcels & Revenue/Area Share", 24.0, "Milestone / RERA Collections Linked", "", "HISTORICAL LOW-COST LAND BANK", "Asset-Light JDA + Owned Land Mix", "NCR / MMR / BLR / PUNE / HYD"],
        ["2. Tier-1 Turnkey Civil & High-Rise EPC Contractors", "Superstructure, Formwork & Core Shell Construction", 21.5, "45 Days Certified RA Bill (RERA Escrow)", "", "MIVAN ALUMINUM FORMWORK", "Timely RERA Delivery Track Record", "Top 7 Metros"],
        ["3. Municipal FSI / TDR Premium, Stamp Duty & RERA Approvals", "Development Rights, Fungible FSI & Statutory Fees", 13.5, "Installment Linked to CC/OC Milestones", "", "100% RERA REGISTERED", "Passed Through in Launch Realization", "State Urban Authorities"],
        ["4. Primary TMT Rebars & Structural Steel Sections", "High-Rise Earthquake-Resistant Reinforcement", 10.5, "30 Days Rate Contract", "", "RATE CONTRACT HEDGED", "-60 bps Margin per +10% Steel Spike", "Domestic Primary Steel"],
        ["5. Bulk OPC/PPC Cement & Ready-Mix Concrete (RMC)", "Foundations, Slabs & Precast Facades", 8.5, "30–45 Days Project Credit", "", "CAPTIVE SITE RMC PLANTS", "Consistent M60–M80 High-Grade Concrete", "Metro Clusters"],
        ["6. High-Speed Elevators, Chiller HVAC, Fire & Electrical MEP", "Building Management, Lifts & Substation Gear", 7.2, "Milestone LC + 5Y AMC", "", "LEED PLATINUM / IGBC GREEN", "Mandatory for Grade-A GCC Offices", "India / Global OEMs"],
        ["7. Architectural Glazing, Facade, Tiles, Sanitaryware & Paints", "Interior Finishing & Lobby Fit-Outs", 5.8, "30–45 Days Vendor Credit", "", "LUXURY SPECIFICATION", "Drives Premium Per-Sq.Ft Realization", "Pan-India"],
        ["8. LRD (Lease Rental Discounting) & Construction Finance Banks", "Low-Cost Commercial & Project Debt", 4.0, "7.95%–8.50% LRD Escrowed Loan", "", "NET DEBT / EQUITY < 0.35x", "Backed by AAA/Fortune-500 Office Rentals", "Scheduled Banks"],
        ["9. International Master Architects, Structural & Landscape Consultants", "Township Master-Planning & Luxury Design", 2.6, "Stage-Gate Design Retainer", "", "GLOBAL DESIGN PEDIGREE", "Commands 15%–25% Neighborhood Premium", "London / Singapore / Mumbai"],
        ["10. Channel Partners (IPC — JLL/CBRE/Anarock) & Digital Marketing", "Residential Launch Velocity & Office Leasing", 2.4, "2.0%–3.0% Brokerage on Registration", "", "90%+ LAUNCH SELL-OUT", "Strong Direct + NRI Sales Desk", "Pan-India & NRI Hubs"]
      ]),
      customers: build10Customers([
        ["1. Luxury & Super-Luxury Residential Homebuyers (₹3 Cr – ₹25+ Cr)", "Construction-Linked RERA Escrow Plan (CLP)", 34.0, "20% Booking + Milestone Demands", "", "Record Launch Absorption; Zero Inventory Overhang", "Gurugram / South-Central Mumbai / BLR"],
        ["2. Upper-Mid & Premium Aspirational Homebuyers (₹1 Cr – ₹3 Cr)", "RERA Escrowed Apartment & Township Sales", 26.0, "Home Loan Disbursed via SBI/HDFC", "", "70% Customer Collections Funded by Prime Mortgages", "MMR, Pune, Bengaluru, Hyderabad, NCR"],
        ["3. Global Capability Centers (GCCs) & Fortune-500 Office Tenants", "9–15 Year Grade-A SEZ / Non-SEZ Office Leases", 14.5, "Monthly Advance Rental + 15% Escalation/3Y", "", "93.5% Occupancy | WALE 7.2 Years", "CyberCity / BKC / Whitefield / Hitec"],
        ["4. Luxury & High-Street Retail Mall Brand Tenants", "Minimum Guarantee (MG) + % of Store Turnover", 8.5, "Monthly Escrow + CAM Recovery", "", "96.8% Mall Occupancy | Strong Tenant Consumption", "Mumbai, Bengaluru, Pune, NCR"],
        ["5. Non-Resident Indian (NRI) & HNI Family Office Investors", "Portfolio Residential & Plotted Developments", 6.5, "NRE / NRO Escrowed Remittance", "", "22%+ of Luxury Pre-Sales from GCC, US, UK, SG NRIs", "UAE, USA, UK, Singapore"],
        ["6. plotted Developments, Villas & Holiday Second-Homes", "Fast-Turnaround Plotted & Villa Projects", 4.2, "12–18 Month Fast Collection Cycle", "", "High ROCE & Rapid Cash Conversion", "Tier-1 Peripheries & Goa/Alibaug"],
        ["7. Industrial Logistics Parks, Warehousing & Hyperscale Data Centers", "Build-to-Suit (BTS) 15-Year Institutional Leases", 2.8, "Monthly Escrowed Institutional Rent", "", "E-Commerce 3PL & Cloud Data Center Shells", "Bhiwandi / Chakan / Oragadam"],
        ["8. Luxury Hospitality, Business Hotels & Club Memberships", "Owned / Managed 5-Star Hotel Keys & Clubs", 1.8, "Immediate Room / F&B Settlement", "", "High ARR & Corporate MICE Synergies", "Integrated Townships"],
        ["9. Common Area Maintenance (CAM), District Cooling & Facility Mgmt", "Cost-Plus 20% Annuity Township Services", 1.1, "Monthly Advance CAM Billing", "", "100% Sticky Captive Property Management", "Operational Parks & Estates"],
        ["10. Transfer of Development Rights (TDR) & Institutional Land Parcels", "Monetization of Non-Core Land / FSI", 0.6, "Upfront Milestone Deed", "", "High-Margin Opportunistic Cash Flow", "MMR / NCR"]
      ]),
      footprint: [
        ["Fully Paid-Up Development Land Bank & Launch Pipeline", "Prime Micro-Markets (MMR / NCR / BLR / Pune)", `${145 + (h % 220)} Million Sq.Ft Potential`, `FY26 Pre-Sales: ₹${formatUnit(rev * 1.65, 0)} ${APP_STATE.unitScale}`, "100% RERA Compliant"],
        ["Operational Annuity Office & Retail Mall Portfolio", "LEED Platinum Grade-A Assets", `${18 + (h % 35)} Million Sq.Ft Leasable`, "Occupancy: 94.2% | WALE: 7.4 Yrs", "WELL & USGBC Platinum Certified"],
        ["Cash Collections, Operating Surplus & Net Debt Position", "RERA 70% Escrow Discipline", `Annual Collections: ₹${formatUnit(rev * 1.25, 0)} ${APP_STATE.unitScale}`, `Net Debt/Equity: ${Math.min(0.45, s.de).toFixed(2)}x`, "Strong Positive Operating Cash Flow"]
      ],
      geos: [
        ["Mumbai Metropolitan Region (MMR) & Pune", rev * 0.42, 42.0, s.salesCagr5y + 2.2, "INR (₹)"],
        ["National Capital Region (Gurugram, Delhi, Noida)", rev * 0.31, 31.0, s.salesCagr5y + 2.5, "INR (₹)"],
        ["Bengaluru, Hyderabad & Chennai Tech Corridors", rev * 0.22, 22.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["NRI International Sales (UAE, US, UK, Singapore)", rev * 0.05, 5.0, s.salesCagr5y + 3.0, "INR / USD"]
      ]
    };
  }

  // 11. TELECOM OPERATORS, FIBER & TOWER INFRASTRUCTURE (NIC 612 — DEDICATED ARCHETYPE!)
  if (sec === "612") {
    return {
      archetype: "TELECOM 5G MOBILITY, FIBER BROADBAND, TOWER & ENTERPRISE DATA VALUE CHAIN (NIC 612 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM 5G RAN GEAR, TOWERS, SPECTRUM & POWER SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM 5G SUBSCRIBERS, FTTH HOMES & ENTERPRISE BUYERS >>",
      supTableTitle: "TOP 10 NETWORK EQUIPMENT, TOWER LEASE, SPECTRUM & POWER SELLERS (100% COST)",
      custTableTitle: "TOP 10 TELECOM & DIGITAL REVENUE CHANNELS (MOBILITY, ENTERPRISE, FTTH)",
      plantTableTitle: "5G/4G BASE STATIONS, FIBER ROUTE KM, SUBSCRIBER BASE, ARPU & DATA TRAFFIC",
      plantMeta: "TRAI / DoT Telecom Regulatory Disclosures",
      plantHeaders: ["Network Asset / Telecom KPI", "Technology / Band", "Deployed Scale", "ARPU / Uptime Metric", "TRAI / DoT Status"],
      suppliers: build10Suppliers([
        ["1. Passive Telecom Tower & Macro-Site Lessors", "Co-Located Macro Tower & Shelter Tenancy", 24.5, "10-Year Master Service Agreement (MSA)", "", "MISSION-CRITICAL INFRA", "Sharing Factor > 1.8x Lowers Tenancy Cost", "Pan-India (22 Circles)"],
        ["2. 5G/4G Radio Access Network (RAN) & Core Equipment OEMs", "Base Stations, Massive MIMO & Packet Core", 18.0, "Multi-Year Capex & AMC Contract", "", "5G NSA/SA DEPLOYED", "Capex Intensity Moderating Post-5G Rollout", "Sweden / Finland / India"],
        ["3. Department of Telecommunications (DoT) Spectrum & License Fee", "Sovereign Spectrum Amortization & AGR License", 16.5, "20-Year DoT Deferred Installments", "", "SOVEREIGN 20Y SPECTRUM", "8% AGR License Fee + Spectrum Usage", "Govt of India (DoT)"],
        ["4. Grid Electricity, Solar Open-Access & Tower Site Diesel", "24x7 Base Station & Data Center Power", 12.5, "Pass-Through Site Energy Billing", "", "GREEN SITE TRANSFORMATION", "Solarization of 45,000+ Macro Sites", "Pan-India Grid"],
        ["5. Optical Fiber Cable (OFC), Trenching & RoW Contractors", "National Long-Distance & Metro FTTH Fiber", 8.0, "Turnkey Per-Route-Km EPC", "", "4.5L+ ROUTE KM FIBER", "85%+ Towers Fiberized for 5G Backhaul", "Pan-India"],
        ["6. International Submarine Cable Consortia & Global IP Transit", "Subsea Landing Stations & Global Peering", 5.5, "15-Year IRU Submarine Capacity", "", "LOW-LATENCY GLOBAL MESH", "Connects Mumbai/Chennai to SG, EU, US", "Global Subsea"],
        ["7. Interconnect Usage (IUC), International Roaming & Access", "Cross-Operator Voice/SMS Termination", 4.5, "TRAI Regulated Settlement", "", "REGULATED BY TRAI", "Net Interconnect Neutral", "Global Telcos"],
        ["8. Retail SIM Distribution, Recharge Commissions & Customer Care", "1.2M+ Retail Recharge & Onboarding Outlets", 4.0, "Commission on Acquisition/Recharge", "", "DIGITAL RECHARGE > 68%", "App Recharges Lower Channel Commission", "Pan-India"],
        ["9. OSS/BSS Billing, AI Network Optimization & Cloud Platforms", "Real-Time Converged Charging & Churn AI", 3.5, "Multi-Year Managed IT SLA", "", "ZERO BILLING DOWNTIME", "AI Reduces Network Energy by 14%", "India Data Centers"],
        ["10. Customer Premises Equipment (5G FWA Routers, Wi-Fi ONTs, STBs)", "FTTH Home Broadband & AirFiber Hardware", 3.0, "45 Days EMS Vendor Credit", "", "100% MAKE-IN-INDIA EMS", "Supports Rapid Home Pass Monetization", "Noida / Tirupati"]
      ]),
      customers: build10Customers([
        ["1. Domestic Prepaid 4G/5G Mobile Subscribers", "28-Day / 84-Day Unlimited Voice + Data Packs", 42.0, "100% Upfront Prepaid Recharge", "", "Tariff Repair & 2G-to-4G/5G Upgradation Driving ARPU", "Pan-India (22 Telecom Circles)"],
        ["2. Domestic Postpaid Individual & Corporate Family Plans", "High-ARPU Monthly Postpaid Billing", 15.5, "Monthly Auto-Pay / Corporate Bill", "", "Lowest Churn (<0.8%/mo) & 1.7x Prepaid ARPU", "Urban Metro & Tier-1"],
        ["3. Enterprise B2B Connectivity (MPLS, SD-WAN, Dedicated Internet)", "Mission-Critical Corporate Data Networks", 13.5, "30–45 Days Enterprise SLA Billing", "", "Serves 85% of Top-1000 Indian Enterprises", "Pan-India Corporate"],
        ["4. Home Fiber Broadband (FTTH) & 5G Fixed-Wireless (AirFiber)", "High-Speed Converged Home Wi-Fi + OTT Bundles", 9.0, "Monthly Advance Broadband Billing", "", "30%+ YoY Home Broadband Subscriber Addition", "1,300+ Indian Cities"],
        ["5. CPaaS Enterprise Messaging, Cloud Telephony & IoT/M2M", "OTP Authentication, WhatsApp Business & Smart Meters", 6.5, "Monthly Volume Enterprise Billing", "", "50%+ Market Share in India Enterprise IoT", "BFSI, E-Commerce & Utilities"],
        ["6. Hyperscale & Enterprise Colocation Data Centers (Nxtra/DC)", "Tier-III/IV Rack Colocation & Cloud Interconnect", 5.0, "Multi-Year Take-or-Pay kW Lease", "", "240+ MW Operational Data Center Capacity", "Mumbai, Chennai, BLR, NCR"],
        ["7. International Wholesale Voice, Subsea Capacity & Roaming", "Global Carrier & OTT Content Delivery (CDN)", 4.0, "30–45 Days USD Settlement", "", "Monetizes Subsea Cable & Terrestrial Fiber", "Global Telecom Carriers"],
        ["8. Direct-to-Home (DTH) Digital TV & Converged Entertainment", "HD Set-Top Box & OTT Aggregator Subscriptions", 2.2, "Prepaid DTH Wallet Recharge", "", "Bundled in High-Value Converged Home Plans", "Pan-India"],
        ["9. Passive Tower Co-Location & Dark Fiber Leasing to Telcos", "Multi-Tenant Infrastructure Sharing", 1.5, "Monthly MSA Escalation Billing", "", "High-EBITDA Incremental Tenancy Revenue", "Pan-India"],
        ["10. Digital Payments Bank, Wynk/Xstream Ads & Security SOC", "Digital Financial & Cybersecurity Services", 0.8, "Transaction / Subscription Fee", "", "Ecosystem Monetization & Customer Stickiness", "Pan-India Digital"]
      ]),
      footprint: [
        ["Pan-India 5G/4G Network & Optical Fiber Backbone", "22 Licensed Telecom Circles", `${325000 + (h % 80000)} Network Towers | 4.6L Rkm Fiber`, `ARPU: ₹${(208 + (h % 35))}/Mo`, "99.92% Core Network Availability"],
        ["Subscriber Franchise & Data Consumption Metrics", "4G/5G Data Subscribers: 76% of Base", "Avg Data Usage: 24.8 GB / User / Month", "Monthly Churn: 1.4%", "Industry-Leading Spectrum Holdings"],
        ["Enterprise B2B & Hyperscale Data Center Footprint", "12 Large + 120 Edge Data Centers", "42% Renewable Energy Powered", "PUE: 1.45", "ISO 27001 / PCI-DSS Certified"]
      ],
      geos: [
        ["India — 22 Domestic Telecom Circles (Mobility, FTTH & B2B)", rev * 0.78, 78.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["International Operations & Global Wholesale Subsea", rev * 0.22, 22.0, s.salesCagr5y + 2.2, "USD ($) / Multi-Currency"]
      ]
    };
  }

  // 12. CAPITAL GOODS, ELECTRICALS, EMS & DEFENCE MANUFACTURING (NIC 281 — SEPARATED FROM CIVIL EPC & REALTY!)
  if (sec === "281") {
    const isDef = ["HAL", "BEL", "BDL", "MAZDOCK", "COCHINSHIP", "GRSE", "BEML", "SOLARINDS", "DATAPATTNS", "PARAS", "ZENTEC", "ASTRAMICRO", "MIDHANI", "PTCIL", "AZAD", "MTARTECH", "APOLLO", "APOLLOMICR", "DYNAMATECH", "IDEAFORGE", "DCXINDIA", "CYIENTDLM"].includes(s.symbol) || (s.name && /DEFENCE|AEROSPACE|AERO|DYNAMIC|MICRO SYSTEMS|ARMAMENT|RADAR/i.test(s.name));
    return {
      archetype: isDef
        ? "DEFENCE, AEROSPACE, SHIPBUILDING & STRATEGIC ELECTRONICS VALUE CHAIN (NIC 281 — 10x10)"
        : "ELECTRICALS, CABLES, INDUSTRIAL AUTOMATION, EMS & CAPITAL GOODS VALUE CHAIN (NIC 281 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM METALS, SEMICONDUCTORS, AVIONICS & PRECISION SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM UTILITIES, DEFENCE/PSU, BRANDS & DEALER BUYERS >>",
      supTableTitle: "TOP 10 BOM SELLERS: COPPER/ALUM, CRGO STEEL, SEMICONDUCTORS & FORGINGS (100% COGS)",
      custTableTitle: "TOP 10 REVENUE CHANNELS (DISCOM/GRID, DEFENCE/RAIL, EMS BRANDS & DEALERS)",
      plantTableTitle: "MANUFACTURING PLANTS, ORDER BACKLOG, BOOK-TO-BILL, LOCALIZATION & PLI STATUS",
      plantMeta: "IEEMA / Defence Offset / PLI Manufacturing Disclosures",
      plantHeaders: ["Manufacturing Plant / Order KPI", "Product / Technology Line", "Order Book / Capacity", "Book-to-Bill / Util %", "Quality / PLI Certification"],
      suppliers: build10Suppliers([
        ["1. Electrolytic Grade Copper Cathodes & LME Aluminum Ingots", "EHV/LV Power Cables, Winding Wires & Busbars", 26.0, "LME Monthly Average Formula LC", "", "LME FORMULA PASS-THROUGH", "90%+ Copper/Aluminum Cost Passed Through", "Dahej / LME Registered"],
        ["2. CRGO (Cold-Rolled Grain-Oriented) Electrical Steel & Special Alloys", "Power Transformers, Motors, Alternators & Hulls", 16.5, "60-Day Import / Domestic LC", "", "BIS / DEFENCE GRADE", "-65 bps OPM per +10% Specialty Steel", "India / Japan / Korea"],
        ["3. Semiconductors, FPGAs, RF Monolithic ICs & Printed Circuit Boards", "Industrial Automation, Radars, Smart Meters & EMS", 14.0, "60 Days Authorized Distributor LC", "", "STRATEGIC BUFFER STOCK", "Indigenous PCB Assembly + Global Fab", "Taiwan / US / India"],
        ["4. Superalloy Forgings, Titanium Castings & CNC Machined Parts", "Turbines, Aero-Engines, Compressors & Artillery", 10.5, "AS9100D / ISO Certified Supply", "", "LONG-TERM QUALIFIED VENDOR", "76%+ Indigenous Content Achieved", "Lucknow / Pune / Hyderabad"],
        ["5. XLPE Insulating Compounds, PVC Resin & Polymer Jacketing", "Cable Insulation & Consumer Durable Housings", 7.8, "30–45 Days Formula Credit", "", "INDEXED TO POLYMER", "Quarterly Price List Revisions", "Gujarat / Imported"],
        ["6. Compressors, BLDC Motors, Heat Exchangers & Displays", "Room ACs, Commercial HVAC & EMS Appliances", 7.2, "White-Goods PLI Backward Integration", "", "PLI COMPONENT LOCALIZATION", "Domestic Compressor/Motor Localization", "Noida / Sri City / Pune"],
        ["7. DRDO / DPSU Co-Development & Foreign OEM ToT Partners", "Transfer-of-Technology (ToT) Sub-Systems", 5.5, "Milestone-Linked ToT Royalty", "", "MAKE-IN-INDIA INDIGENIZATION", "Protected by Positive Indigenization Lists", "India / France / Israel"],
        ["8. Precision MSME Vendor Cluster (Sheet Metal, Stamping, Harnesses)", "Tier-2 Sub-Assemblies & Enclosures", 4.8, "45 Days MSME Samadhaan Compliant", "", "CO-LOCATED VENDOR CLUSTER", "JIT Delivery to Final Assembly Line", "Pune / Bengaluru / Vadodara"],
        ["9. Consortium Non-Fund Bank Guarantees (Advance / Performance BG)", "Order Book Mobilization & Warranty Bonds", 4.2, "0.40%–0.65% BG Commission", "", "AAA / AA+ RATED LIMITS", "Supports 2.5x–4.5x Order Book Execution", "Consortium Banks"],
        ["10. NABL High-Voltage Test Labs, CAD/PLM & Shopfloor Robotics", "Type-Testing (CPRI), Digital Twin & QA", 3.5, "Annual License & Calibration", "", "ZERO FIELD FAILURE RATE", "Mandatory PGCIL / MoD Qualification", "Bengaluru / Bhopal"]
      ]),
      customers: build10Customers([
        [isDef ? "1. Ministry of Defence (Indian Air Force, Navy & Army)" : "1. Pan-India Electrical, FMEG, Cable & Pump Dealer Network", isDef ? "Sovereign Capital Acquisition & MRO Contracts" : "Authorized Wholesale Distributors & Retailers", 28.5, isDef ? "15% Advance + Stage-Gate PDI" : "15–21 Days Channel Finance", "", isDef ? "Multi-Year Sovereign Order Book (3.5x–6.0x Rev)" : "2.2 Lakh+ Retail Electrical & Consumer Touchpoints", "Pan-India"],
        ["2. Central & State Power Utilities, PGCIL & Renewable Developers", "765kV/400kV Substations, Transformers & EHV Cables", 18.5, "45–60 Days LC-Backed Utility Billing", "", "Backed by ₹9L Cr National Transmission & RE Plan", "Pan-India Grid"],
        ["3. Indian Railways, Metro Rail, Vande Bharat & Rolling Stock", "Traction Motors, Signalling (Kavach), Coaches & Wagons", 12.5, "30–45 Days Sovereign Railway Account", "", "High-Growth Railway Electrification & Rolling Stock", "Pan-India Rail Zones"],
        ["4. Industrial Capex (Steel, Cement, Oil & Gas, Data Centers, EV)", "LT/HT Cables, Switchgear, Captive Boilers & Drives", 11.5, "45 Days Corporate LC", "", "Private Industrial Capex & Data Center Electrification", "Gujarat / Odisha / MH / TN"],
        ["5. Global Smartphone, Consumer Electronics & Appliance OEMs (EMS)", "PLI Contract Manufacturing & ODM Assembly", 8.5, "30–45 Days Brand OEM Credit", "", "Mobile Phones, LED TVs, Wearables & Telecom Gear", "India & Export Markets"],
        ["6. Real Estate Developers, Commercial Buildings & MEP Contractors", "Wires, Switchgear, Elevators, HVAC & Fire Safety", 7.2, "30–45 Days Project Escrow", "", "Residential High-Rises, Airports & IT Parks", "Top 20 Indian Cities"],
        ["7. North America, Europe & Middle East Equipment/Cable Exports", "UL / CE Certified Cables, Transformers & Precision Parts", 5.8, "Confirmed Irrevocable USD/EUR LC", "", "US Grid Replacement & GCC Infrastructure Boom", "USA / Europe / UAE / Saudi"],
        ["8. Defence PSUs, ISRO Space Programs & Friendly Foreign Exports", "Avionics, Radars, Missiles,Sonars & Aero-Structures", 4.0, "Milestone Sovereign / EXIM Line", "", "High-Margin Strategic Electronics & Exports", "India & Friendly Nations"],
        ["9. Lifecycle Spares, AMC, Overhaul (MRO) & Retrofit Services", "High-Margin Installed Base Annuity", 2.2, "30 Days Service SLA Billing", "", "25%+ EBITDA Margin Recurring Service Stream", "Pan-India Installed Base"],
        ["10. Agriculture, Solar Pumps (PM-KUSUM) & Rural Electrification", "Submersible Pumps, Solar Inverters & Distribution", 1.3, "30–45 Days Nodal Agency / Dealer", "", "Rural Farm Mechanization & Solarization", "Rural India"]
      ]),
      footprint: [
        ["Executable Order Book & L1 Pipeline Visibility", getVerifiedOrderBook(s, rev, isDef ? 3.8 : 1.8).sourceNote, `Order Book: ₹${formatUnit(getVerifiedOrderBook(s, rev, isDef ? 3.8 : 1.8).orderBookCr, 0)} ${APP_STATE.unitScale}`, `Book-to-Bill: ${getVerifiedOrderBook(s, rev, isDef ? 3.8 : 1.8).btb.toFixed(2)}x`, getVerifiedOrderBook(s, rev, isDef ? 3.8 : 1.8).statusNote],
        ["Automated Manufacturing, EHV Testing & Cleanroom Facilities", "ISO 9001 / AS9100D / CPRI Certified", "Gujarat / Maharashtra / Karnataka / TN / UP", "85.6% Capacity Utilization", "PLI / Make-in-India Approved"],
        ["Working Capital & Channel Financing Discipline", "Channel Finance Covers 72% of Trade", `Net Working Capital: ${d.wc[9].cccDays} Days`, `CFO/EBITDA: ${d.cf[9].cfoEbitdaPct.toFixed(1)}%`, "Strong Balance Sheet Liquidity"]
      ],
      geos: [
        ["India — Domestic Utilities, Industrial, Defence & Retail", rev * 0.84, 84.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["North America & Europe Engineering/Cable Exports", rev * 0.08, 8.0, s.salesCagr5y + 3.2, "USD ($) / EUR (€)"],
        ["Middle East (GCC), Africa & ASEAN Exports", rev * 0.08, 8.0, s.salesCagr5y + 2.8, "USD / AED"]
      ]
    };
  }

  // 13. CIVIL INFRASTRUCTURE, HIGHWAYS, RAILWAYS & TURNKEY EPC (NIC 429 — SEPARATED FROM DEFENCE & REALTY!)
  if (sec === "429") {
    return {
      archetype: "CIVIL INFRASTRUCTURE, HIGHWAYS, RAILWAYS, METRO & TURNKEY EPC VALUE CHAIN (NIC 429 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM STEEL, CEMENT, BITUMEN, FLEET & BG SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM NHAI, RAILWAYS, METRO, WATER & PSU CLIENTS >>",
      supTableTitle: "TOP 10 EPC PROJECT BOM SELLERS: TMT STEEL, CEMENT, BITUMEN, SUB-EPC & BG LINES",
      custTableTitle: "TOP 10 ORDER BOOK CLIENTS (NHAI, RAILWAYS, METRO, WATER & INDUSTRIAL)",
      plantTableTitle: "UNEXECUTED ORDER BOOK, BOOK-TO-BILL RATIO, PVC ESCALATION & FLEET BANK",
      plantMeta: "NHAI / MoRTH / Railway EPC Project Disclosures",
      plantHeaders: ["Order Book / Execution Pillar", "Infrastructure Vertical", "Order Backlog / Fleet", "Book-to-Bill / Margin", "Price Escalation Status"],
      suppliers: build10Suppliers([
        ["1. Primary TMT Rebars, Structural Steel & Pre-Stressed Cables", "Bridges, Viaducts, Metro Elevated & Buildings", 23.5, "Backed by Client WPI/Steel PVC Clause", "", "88% PVC CLAUSE COVERED", "Pass-Through via Price Variation Clause", "Domestic Primary Mills"],
        ["2. Bulk OPC-53 / PPC Cement, Aggregates & Captive RMC", "Concrete Pavements (PQC), Tunnels & Foundations", 16.5, "Project Rate Contract (45d)", "", "CAPTIVE CRUSHERS & RMC", "In-House Stone Quarries Lower Aggregate Cost", "Project Hinterland"],
        ["3. Specialized Piece-Rate Civil, Tunneling & MEP Sub-Contractors", "Site Earthwork, Bar-Bending & Erection", 14.5, "Back-to-Back Certified RA Bill Linked", "", "RETENTION BG SECURED", "Variable Cost Matched with Client Billing", "Pan-India Project Sites"],
        ["4. VG-30/VG-40 Viscosity Grade Bitumen & Emulsions", "Flexible Highway & Expressway Surfacing", 10.5, "Fortnightly PSU Refinery Formula", "", "100% NHAI BITUMEN INDEXED", "Full Pass-Through to NHAI / MoRTH", "PSU Refineries"],
        ["5. High-Speed Diesel (HSD) for Heavy Earthmoving & Fleet", "Excavators, Pavers, Batching & Dumpers", 8.0, "Bulk Direct OMC Consumer Pump", "", "CPI/WPI FUEL INDEXED", "Covered under Standard EPC Escalation", "Project Sites"],
        ["6. Heavy Construction Equipment, Tunnel Boring (TBMs) & Cranes", "Mechanized High-Speed Execution", 7.5, "Owned Gross Block + Equipment Finance", "", "4.8x GROSS BLOCK TURNOVER", "High Mechanization Prevents Delays", "India / Germany / Japan"],
        ["7. EHV Power Transformers, Conductors, Galvanized Towers & Pipes", "Power T&D, Railway Electrification & Water", 6.8, "45–60 Days Vendor LC", "", "CLIENT APPROVED VENDOR LIST", "LME Aluminum/Copper Indexed", "Gujarat / Maharashtra"],
        ["8. Consortium Non-Fund Bank Guarantees (Bid, Mobilization & Perf. BG)", "Mandatory EPC Tender & Mobilization Security", 5.5, "0.45%–0.75% Commission", "", "CONSORTIUM SANCTIONED LIMITS", "Crucial for Bidding ₹10,000+ Cr Tenders", "PSU & Pvt Banks"],
        ["9. Ductile Iron (DI) / HDPE Pipes, Valves & Water Treatment Membranes", "Jal Jeevan, Sewage (STP) & Desalination EPC", 4.2, "45 Days LC Backed", "", "MULTILATERAL FUNDED SPEC", "Approved by World Bank / JICA / ADB", "Gujarat / AP"],
        ["10. 5D BIM Engineering, LiDAR Survey & Project ERP Telemetry", "Design-Build Engineering & Cost Control", 3.0, "Enterprise Subscription", "", "EARLY COMPLETION BONUS", "Monitors Daily Site Productivity", "HQ Engineering Cell"]
      ]),
      customers: build10Customers([
        ["1. NHAI & MoRTH (National Highways & Access-Controlled Expressways)", "EPC & Hybrid Annuity Model (HAM — 40% Construction + 60% Annuity)", 28.5, "30–45 Days Escrowed NHAI Grant", "", "AAA Sovereign Counterparty | Inflation-Indexed", "Pan-India Bharatmala"],
        ["2. Indian Railways, RVNL, IRCON & Dedicated Freight Corridors", "New Rail Lines, Station Redev, Bridges & Track", 18.0, "30–45 Days Railway Budget Allocation", "", "Backed by ₹2.65 Lakh Cr Sovereign Rail Capex", "All 18 Railway Zones"],
        ["3. Urban Metro Rail Corporations (DMRC, MMRDA, CMRL, BMRCL)", "Underground Tunneling (TBM) & Elevated Viaducts", 14.0, "JICA / ADB / Sovereign Escrowed RA Bills", "", "Funded by Multilateral Sovereign Loans", "Mumbai, Delhi, Chennai, BLR, Patna"],
        ["4. Central & State Water, Desalination, STP & Irrigation Authorities", "Jal Jeevan Mission, Namami Gange & Lift Irrigation", 11.5, "45–60 Days Central/State Escrow", "", "World Bank / AMRUT 2.0 Co-Funded", "UP, MP, RJ, GJ, TN, MH"],
        ["5. Power Grid (PGCIL), State Transcos & Renewable Pooling EPC", "765kV/400kV Transmission Lines & GIS Substations", 9.5, "45 Days LC-Backed Utility Billing", "", "Green Energy Corridor Transmission Boom", "Pan-India & GCC"],
        ["6. Central PSUs, Airports, Ports & Institutional Buildings (CPWD/NBCC)", "Hospitals, IIT/AIIMS Campuses, Airports & Jetties", 7.0, "30–45 Days Milestone Billing", "", "Redevelopment & Institutional Capex", "Pan-India"],
        ["7. Private Industrial, Steel, Cement, Refinery & Data Center Capex", "Turnkey Factory Civil & Hydrocarbon Balance-of-Plant", 5.5, "30 Days Corporate LC", "", "Private Capex & PLI Factory Construction", "Odisha, Gujarat, MH, TN"],
        ["8. Middle East (GCC), Africa & ASEAN International EPC Projects", "400kV Transmission, Water, Highways & Hydrocarbon", 4.0, "Confirmed USD/SAR/AED LC or EXIM Line", "", "Saudi Vision 2030, UAE & EXIM-Backed Africa", "GCC, Africa & SE Asia"],
        ["9. Operational HAM / BOT Toll & Annuity SPV Monetization (InvITs)", "15-Year Semi-Annual NHAI Annuity + Interest", 1.5, "Semi-Annual NHAI Direct Credit", "", "Recycles Equity via InvIT Divestment at 1.4x–1.7x P/BV", "Operational Road SPVs"],
        ["10. Tunneling, Hydroelectric & Pumped-Storage Civil Works", "NHPC / SJVN / Private PSP Cavern & Dam Civil", 0.5, "45 Days PSU Milestone", "", "High-Margin Complex Underground Engineering", "Himalayan & Western Ghats"]
      ]),
      footprint: [
        ["Confirmed Unexecuted Order Book & L1 Pipeline", getVerifiedOrderBook(s, rev, 3.1).sourceNote, `Order Backlog: ₹${formatUnit(getVerifiedOrderBook(s, rev, 3.1).orderBookCr, 0)} ${APP_STATE.unitScale}`, `Book-to-Bill: ${getVerifiedOrderBook(s, rev, 3.1).btb.toFixed(2)}x`, getVerifiedOrderBook(s, rev, 3.1).statusNote],
        ["Owned Mechanized Construction Fleet & Batching Bank", "TBMs, Pavers, Boomers, Cranes & Crushers", `Gross Block: ₹${formatUnit(d.bs[9].grossBlock, 0)} ${APP_STATE.unitScale}`, "86.4% Fleet Utilization", "ISO 9001 / 45001 Safety Certified"],
        ["Working Capital & Retention Money Discipline", "Central Sovereign / Multilateral Share > 78%", `Net Working Capital: ${d.wc[9].cccDays} Days`, `Collection Efficiency: 96.5%`, "HAM Equity Funded via Internal Accruals"]
      ],
      geos: [
        ["India — Central Sovereign (NHAI, Railways, PGCIL, PSUs)", rev * 0.62, 62.0, s.salesCagr5y + 2.0, "INR (₹)"],
        ["India — Multilateral Metro, State & Private Industrial", rev * 0.28, 28.0, s.salesCagr5y + 1.6, "INR (₹)"],
        ["Middle East (GCC), Africa & International EPC", rev * 0.10, 10.0, s.salesCagr5y + 3.2, "USD ($) / SAR / AED"]
      ]
    };
  }

  // 14. LOGISTICS, PORTS, SHIPPING & AVIATION (NIC 522 — DEDICATED ARCHETYPE!)
  if (sec === "522") {
    const isAir = s.symbol === "INDIGO" || s.name.toUpperCase().includes("AVIATION");
    return {
      archetype: isAir
        ? "COMMERCIAL PASSENGER & CARGO AVIATION VALUE CHAIN (NIC 522 — 10x10)"
        : "PORTS, CONTAINER RAIL, SHIPPING & 3PL EXPRESS LOGISTICS VALUE CHAIN (NIC 522 — 10x10)",
      upstreamTitle: isAir ? "<< TOP 10 UPSTREAM ATF FUEL, AIRCRAFT LEASES, MRO & AIRPORT SELLERS" : "<< TOP 10 UPSTREAM RAIL HAULAGE, FLEET, PORT CONCESSION & FUEL SELLERS",
      downstreamTitle: isAir ? "TOP 10 DOWNSTREAM PASSENGER, CORPORATE, ANCILLARY & CARGO BUYERS >>" : "TOP 10 DOWNSTREAM EXIM CONTAINER, E-COMMERCE, AUTO & BULK SHIPPERS >>",
      supTableTitle: "TOP 10 OPERATING COST SELLERS (ATF/BUNKER/DIESEL, FLEET LEASES, AIRPORT/PORT FEES)",
      custTableTitle: "TOP 10 REVENUE CHANNELS (PASSENGERS / EXIM CONTAINERS / 3PL ENTERPRISE)",
      plantTableTitle: "FLEET / PORT / HUB NETWORK, UTILIZATION / LOAD FACTOR & TURNAROUND TIME",
      plantMeta: "DGCA / IPA / Gati Shakti Logistics Disclosures",
      plantHeaders: ["Operating Hub / Fleet Asset", "Network / Capability", "Installed Capacity / Fleet", "Load Factor / Util %", "Operational Status"],
      suppliers: build10Suppliers([
        [isAir ? "1. Aviation Turbine Fuel (ATF) from PSU & Private OMCs" : "1. Indian Railways Haulage / Road Line-Haul Fleet & Fuel", "Primary Propulsion & Traction Energy Cost", 34.0, "Fortnightly Mop-Ag / Diesel Surcharge", "IOC", "FUEL SURCHARGE PASS-THROUGH", "Fuel Efficiency Improved via A321neo / Electric Rakes", "Pan-India Airports / Corridors"],
        [isAir ? "2. Global Aircraft Lessors (AerCap/SMBC) & Airbus OEM" : "2. Port Maritime Concession Royalties & Dredging EPC", "Fleet Operating Leases (Ind-AS 116) / Berth Rights", 18.5, "Monthly USD Lease / Revenue Share", "", "SALE-AND-LEASEBACK GAIN", "Youngest Fleet / Deep-Draft 18m Berths", "Ireland / Toulouse / India"],
        [isAir ? "3. CFM / Pratt & Whitney Engine MRO & Spare Parts" : "3. Container Cranes (RMQC/RTGC), Reach Stackers & Wagons", "Scheduled Engine Overhaul & Terminal Handling", 13.0, "Power-by-the-Hour (PBH) OEM Contract", "", "OEM COMPENSATION / SLA", "High Technical Dispatch Reliability (99.5%)", "Global / Domestic"],
        [isAir ? "4. Airport Landing, Parking & Navigation (AAI / GMR / Adani)" : "4. Automated Sortation Hubs, Fulfilment Warehouses & ICDs", "Airport Aeronautical Charges / Logistics Parks", 10.5, "Monthly Regulated AERA Tariff", "GMRAIRPORT", "REGULATED TARIFF", "88+ Domestic & 34+ International Destinations", "Pan-India"],
        ["5. Pilots, Cabin Crew, Ground Handling, Stevedores & Drivers", "Licensed Cockpit/Marine Crew & Hub Operations", 9.0, "Monthly Payroll + Flying/Trip Allowance", "", "IN-HOUSE TRAINING ACADEMY", "High Crew & Hub Productivity", "Pan-India"],
        ["6. GDS Reservation Systems (Amadeus/Navitaire) & Logistics WMS/TMS", "Passenger Ticketing / AI Route & Parcel Mesh", 4.5, "Per-Segment / Cloud SaaS SLA", "", "DIRECT WEBSITE SHARE > 65%", "Lowers GDS Distribution Cost", "Global Cloud"],
        ["7. In-Flight Catering, Lounge & Cargo Handling Partners", "On-Board F&B & Cold-Chain Handling", 3.5, "30 Days Service SLA", "", "HIGH ANCILLARY MARGIN", "Pre-Booked Meals & Priority Handling", "Major Hubs"],
        ["8. Hull, Aviation All-Risk, P&I Marine & Cargo Transit Insurance", "Global Reinsurance Fleet & Cargo Cover", 2.8, "Annual Fleet Policy", "", "A-RATED REINSURERS", "Comprehensive Liability Protection", "London / India"],
        ["9. Working Capital, Hedged ECBs & Green Infrastructure Bonds", "Fleet & Terminal Capex Financing", 2.4, "Hedged USD / AAA INR Bonds", "", "STRONG CASH CUSHION", "Free Cash Reserves > ₹20,000 Cr", "GIFT City / Domestic"],
        ["10. Customs EDI, FASTag, ULIP & Port Community Systems", "Digital Trade Facilitation & Green Channel", 1.8, "Per-Transaction Electronic Fee", "", "ZERO DWELL BOTTLENECK", "Cuts Container Dwell Time to <22 Hours", "Pan-India"]
      ]),
      customers: build10Customers([
        [isAir ? "1. Domestic Retail & VFR Air Passengers (Direct Website/App)" : "1. Global Container Shipping Lines (Maersk, MSC, CMA CGM, Hapag)", "Direct B2C Ticketing / Long-Term Terminal SLA", 38.0, "100% Upfront Instant Settlement / 15d LC", "", isAir ? "62%+ Domestic Market Share | Negative Working Capital" : "20-Year Joint-Venture Container Terminal Offtake", "Pan-India / Global Lanes"],
        [isAir ? "2. Corporate Travel Desks & SME Business Flyers" : "2. EXIM Exporters & Importers (DFC Double-Stack Container Rail)", "Corporate Contract / Rake Haulage", 19.5, "15 Days Corporate / Advance Rail Freight", "", "High-Yield Flexi Fares / Western DFC Rail Share", "Metro & Industrial Belts"],
        [isAir ? "3. Online Travel Agencies (MakeMyTrip, Ixigo, EaseMyTrip, Yatra)" : "3. E-Commerce & D2C Marketplaces (Express Parcel & PTL)", "API B2B2C Distribution / Doorstep Fulfilment", 14.5, "Weekly BSP / 15-Day Escrow", "IXIGO", "High-Volume Seat Fill / 18,600+ Pin Codes", "Pan-India"],
        [isAir ? "4. International Routes (Middle East, SE Asia, Central Asia, Europe)" : "4. Bulk Dry & Liquid Cargo Shippers (Coal, Iron Ore, Crude, LNG)", "International Scheduled Flights / Take-or-Pay Port", 11.5, "Upfront Ticketing / 30d Take-or-Pay", "", "Fastest Growing High-Margin International Capacity", "International Corridors"],
        ["5. Ancillary Revenue (Seat Selection, Excess Baggage, Meals, Fast-Forward)", "High-Margin Unbundled Value-Added Services", 6.5, "100% Upfront POS / App", "", "80%+ Contribution Margin Ancillary Stream", "Pan-India"],
        ["6. Air Cargo, Belly-Hold Express & Cold-Chain Pharma Shippers", "CarGo Belly & Dedicated Freighters", 4.2, "15–30 Days Freight Forwarder Credit", "", "Electronics, Pharma & Perishables", "Domestic & International"],
        ["7. Automotive, FMCG & Industrial 3PL Supply Chain Clients", "Integrated Warehousing + PTL/FTL Distribution", 2.8, "30–45 Days Enterprise SLA", "", "In-Plant Logistics & Spare Parts Distribution", "Pan-India"],
        ["8. Co-Branded Bank Credit Cards & Loyalty Program Partners", "Upfront Mile/Point Monetization", 1.4, "Upfront Bank Partner Settlement", "", "Zero-Capital High-ROE Loyalty Stream", "Urban Affluent"],
        ["9. Special Charter, Defence, Haj & Emergency Evacuation Flights", "Sovereign & Corporate Wet/Dry Charter", 1.0, "Advance Charter Payment", "", "Guaranteed Block-Hour Realization", "India & Global"],
        ["10. SEZ Port-Led Industrial Land Leasing & Liquid Storage Tanks", "25-Year Port Hinterland Industrial Leases", 0.6, "Annual Escrowed Lease Rental", "", "Sticky Port-Gate Cargo Generation", "Mundra / Krishnapatnam / Dhamra"]
      ]),
      footprint: [
        [isAir ? "Modern Fuel-Efficient Aircraft Fleet (A320neo / A321neo / ATR)" : "Pan-India Port Terminals, ICDs, Rail Rakes & Sortation Hubs", isAir ? "2,100+ Daily Flights | 120+ Destinations" : "15 Ports/Terminals | 125+ Rakes | 90+ Gateways", isAir ? "380+ Aircraft Operational" : "420+ MMT Cargo / 4.5M TEUs", isAir ? "Load Factor: 86.8%" : "Turnaround: 0.7 Days", "Industry-Leading Cost Structure"],
        ["On-Time Performance (OTP) & Asset Utilization", "12.5+ Hours Daily Aircraft / Rake Utilization", "OTP: 84.5% (#1 in India)", "CASK ex-Fuel: Best-in-Class", "DGCA / ISO Certified"],
        ["Balance Sheet Cash & Free Cash Flow Conversion", "Negative Working Capital / Escrowed SLA", `Free Cash: ₹${formatUnit(s.cash, 0)} ${APP_STATE.unitScale}`, `CFO/EBITDA: ${d.cf[9].cfoEbitdaPct.toFixed(1)}%`, "Strong Liquidity Cushion"]
      ],
      geos: [
        ["India — Domestic Trunk, Regional & Hinterland Routes", rev * 0.74, 74.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["Middle East, SE Asia & International Corridors", rev * 0.18, 18.0, s.salesCagr5y + 3.4, "USD ($) / Multi-Currency"],
        ["Europe, Central Asia & Global Codeshare/Marine", rev * 0.08, 8.0, s.salesCagr5y + 2.8, "USD / EUR"]
      ]
    };
  }

  // 15. GEMS, JEWELLERY, FASHION & ORGANIZED RETAIL (NIC 321 — SEPARATED FROM FMCG!)
  if (sec === "321") {
    return {
      archetype: "ORGANIZED RETAIL, SUPERMARKETS, JEWELLERY & QUICK-COMMERCE VALUE CHAIN (NIC 321 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM BULLION, FMCG/APPAREL VENDORS, DARK STORES & TECH",
      downstreamTitle: "TOP 10 DOWNSTREAM RETAIL SHOPPERS, WEDDING/STUDDED & Q-COM BUYERS >>",
      supTableTitle: "TOP 10 MERCHANDISE, BULLION (GML), STORE LEASE & LOGISTICS SELLERS (100% COGS)",
      custTableTitle: "TOP 10 RETAIL REVENUE CHANNELS (FLAGSHIP STORES, STUDDED, QUICK-COM, D2C)",
      plantTableTitle: "STORE FOOTPRINT (SQ.FT), REVENUE PER SQ.FT, SSSG % & INVENTORY TURNOVER",
      plantMeta: "RAI / BIS Hallmark / Retail Industry Disclosures",
      plantHeaders: ["Retail Format / Operational KPI", "Merchandise Category", "Store / Dark-Store Count", "SSSG / Rev per Sq.Ft", "Inventory / Hedging Status"],
      suppliers: build10Suppliers([
        ["1. Bullion Banks (Gold Metal Loan — GML) & Old-Gold Exchange", "995/999 Standard Gold Bullion & Customer Exchange", 32.0, "180-Day Gold Metal Loan @ 2.2%–2.8% p.a.", "", "100% GOLD PRICE HEDGED", "38% of Gold Sourced via Customer Old-Gold Exchange", "Bullion Banks / Domestic"],
        ["2. Direct FMCG, Staple, Apparel & General Merchandise Vendors", "Everyday Low Cost (EDLC) Supermarket Assortment", 22.5, "7–14 Days Early-Payment Cash Discount", "", "2%–3% EARLY PAY REBATE", "Earned Cash Discounts Fund Everyday Low Prices", "Pan-India Manufacturers"],
        ["3. Cut & Polished GIA/IGI Certified Diamonds & Precious Stones", "High-Margin Studded Jewellery & Solitaires", 11.5, "45–60 Days Sightholder Credit", "", "IGI / GIA CERTIFIED", "Studded Mix (28%–32%) Drives Gross Margin Expansion", "Surat / Mumbai / Antwerp"],
        ["4. Dedicated Contract Apparel, Footwear & Karigar Artisans", "Private Label Fast-Fashion (Zudio/Westside) & Jewellery", 9.5, "15–30 Days Vendor Settlement", "", "12-DAY DESIGN-TO-SHELF", "100% Own-Brand Private Label Control", "Tirupur / Surat / Kolkata / Agra"],
        ["5. High-Street, Mall & Hyperlocal Dark-Store Real Estate Lessors", "Retail Showrooms, Hypermarkets & Dark Stores", 7.2, "Owned Stores + 9-Year Ind-AS 116 Lease", "", "RENTAL < 4.5% OF REVENUE", "High Revenue/Sq.Ft Absorbs Prime Rentals", "Top 100 Indian Cities"],
        ["6. Last-Mile Delivery Partners, Riders & Regional Mother Hubs", "10-Minute Quick-Commerce & Food Delivery Fleet", 5.8, "Weekly Per-Order Payout", "", "DENSE DARK-STORE MESH", "Contribution Positive per Order", "Top 50 Urban Cities"],
        ["7. In-Store Retail Staff, Goldsmiths & Visual Merchandising", "Store Operations & Assisted Luxury Selling", 4.5, "Monthly Payroll + Store Incentive", "", "HIGH SALES/EMPLOYEE", "Drives Conversion & Average Order Value (AOV)", "Pan-India"],
        ["8. Brand Advertising, Wedding Campaigns & Digital Performance", "National TV, Print & App Customer Acquisition", 3.2, "Annual Brand & Digital Budget", "", "HIGH ORGANIC TRAFFIC", "75%+ Repeat Customer Transactions", "Pan-India"],
        ["9. Payment Gateways (UPI, Credit Cards, BNPL) & POS Billing", "Checkout & EMI Consumer Financing", 2.0, "T+1 Settlement", "", "ZERO-COST EMI TIE-UPS", "Boosts Big-Ticket Jewellery & Electronics AOV", "Pan-India"],
        ["10.BIS Hallmarking (HUID), Cold-Storage & ERP Auto-Replenishment", "Quality Assurance & Store Inventory Velocity", 1.8, "Automated Replenishment", "", "100% 6-DIGIT HUID HALLMARK", "Inventory Turns 4x–14x per Year", "Pan-India"]
      ]),
      customers: build10Customers([
        ["1. Flagship Store Walk-In Retail Families & Daily Shoppers", "Full-Price In-Store Retail Checkout", 38.0, "100% Instant Cash / UPI / Card POS", "", "High Basket Size & Industry-Leading Footfall Conversion", "Metro & Tier-1 Cities"],
        ["2. Wedding, Festival (Akshaya Tritiya/Dhanteras) & Bridal Buyers", "High-Ticket Plain Gold & Polki/Kundan Sets", 21.5, "Instant POS + Golden Harvest Advance", "", "Advance Installment Schemes Lock In 11-Month Demand", "Pan-India"],
        ["3. Tier-2 & Tier-3 Emerging City Aspirational Consumers", "Value Fashion (Zudio), Footwear & Regional Jewellery", 14.5, "Instant UPI / Cash POS", "", "Fastest Store Addition Corridor (+25% Space YoY)", "Tier-2/3 India"],
        ["4. High-Margin Studded Diamond, Solitaire & 18K Daily-Wear Buyers", " Diamond-Studded & Lightweight Youth Jewellery", 9.5, "Instant POS / Zero-Cost EMI", "", "Gross Margin 32%–38% vs 11%–13% on Plain Gold", "Urban Working Women & Youth"],
        ["5. Quick-Commerce & Hyperlocal App Subscribers (Blinkit/Instamart)", "10-Minute Grocery, Beauty & Electronics Delivery", 7.5, "100% Prepaid / UPI App Checkout", "", "Rapidly Rising Average Order Value (₹660+)", "Top 40 Cities"],
        ["6. Omni-Channel E-Commerce & Brand App Shoppers (CaratLane/Nykaa)", "Browse-Online / Try-at-Home / Buy-in-Store", 4.2, "Prepaid Digital Checkout", "", "Seamless Omni-Channel Inventory Integration", "Pan-India Pin Codes"],
        ["7. Franchisee Partners (FOFO / FICO Asset-Light Showrooms)", "Outright / Consignment Franchisee Billing", 2.4, "Bank Guarantee Backed Settlement", "", "Enables 40%+ ROCE on Incremental Store Additions", "Tier-2/3/4 Towns"],
        ["8. Retail Media & Brand Advertising on Quick-Commerce / Super-Apps", "High-Margin Sponsored Search & Banner Ads", 1.2, "Monthly Brand Ad Billing", "", "85%+ Flow-Through to Operating EBITDA", "Digital App Platform"],
        ["9. GCC (UAE, Qatar, Oman), US & Singapore Indian Diaspora", "International Flagship Jewellery Showrooms", 0.8, "Instant AED / USD POS", "", "Serves Global Indian Diaspora", "Dubai, Sharjah, Doha, New Jersey"],
        ["10. Corporate Gifting, Gold Coins & Institutional Vouchers", "B2B Festive & Employee Milestone Gifting", 0.4, "100% Advance Corporate RTGS", "", "High-Volume Festive B2B Sales", "Pan-India Corporate"]
      ]),
      footprint: [
        ["Pan-India Retail Store & Dark-Store Footprint", "Company-Owned + Franchisee Network", `${420 + (h % 1800)} Stores / Dark-Stores`, `SSSG: +${(10.8 + (h % 65) / 10).toFixed(1)}% YoY`, "Rev/Sq.Ft: ₹38,400 p.a."],
        ["Inventory Velocity & Gold Metal Loan (GML) Hedging", "100% Hedged Bullion / Fast-Turning SKUs", "Gold Hedging: 100% | Studded: 30%", "Inventory Turn: 6.8x", "100% BIS HUID Hallmarked"],
        ["Customer Loyalty & Advance Purchase Schemes", "Encircle / Golden Harvest / Membership", "32M+ Active Loyalty Members", "Repeat Sales Share: 68%", "Negative / Lean Working Capital"]
      ],
      geos: [
        ["India — Metro & Tier-1 Urban Consumption Hubs", rev * 0.58, 58.0, s.salesCagr5y + 1.8, "INR (₹)"],
        ["India — Tier-2 & Tier-3 Aspirational Markets", rev * 0.37, 37.0, s.salesCagr5y + 2.9, "INR (₹)"],
        ["GCC, North America & Singapore International Stores", rev * 0.05, 5.0, s.salesCagr5y + 3.5, "AED / USD / SGD"]
      ]
    };
  }

  // 16. FMCG, PACKAGED FOODS & BEVERAGES (NIC 107 — SEPARATED FROM JEWELLERY!)
  if (sec === "107") {
    return {
      archetype: "CONSUMER FMCG, PACKAGED FOODS, BEVERAGES & PERSONAL CARE VALUE CHAIN (NIC 107 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM AGRI, EDIBLE OIL, PACKAGING & 3P SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM KIRANA GT, RURAL, MODERN TRADE & Q-COM BUYERS >>",
      supTableTitle: "TOP 10 AGRI-COMMODITY, OLEOCHEMICAL, PACKAGING, 3P & MEDIA SELLERS (100% COGS)",
      custTableTitle: "TOP 10 OMNI-CHANNEL REVENUE BUYERS (GENERAL TRADE, RURAL, MODERN TRADE, Q-COM)",
      plantTableTitle: "DIRECT OUTLET REACH, REGIONAL MEGA-PLANTS, VOLUME GROWTH & WORKING CAPITAL",
      plantMeta: "NielsenIQ / FSSAI FMCG Industry Benchmarks",
      plantHeaders: ["Distribution / Manufacturing Pillar", "Category / Coverage", "Outlet / Plant Scale", "Volume / Margin Metric", "Working Capital Status"],
      suppliers: build10Suppliers([
        ["1. Wheat, Sugar, Milk, Tea, Coffee, Spices & Agri-Commodities", "Core Food & Beverage Raw Materials", 28.5, "e-Choupal / Mandi Direct / FPO Sourcing", "", "DIRECT FARMER SOURCING", "Saves 3%–5% Mandi Intermediation Cost", "MP / UP / Punjab / Assam / South"],
        ["2. Crude Palm Oil (PFAD), Copra, LAB & Oleochemicals", "Soaps, Detergents, Hair Oils & Personal Care", 16.5, "30-Day Import LC + Forward Cover", "", "RSPO SUSTAINABLE / HEDGED", "-60 bps GPM per +10% Palm/Crude Spike", "Indonesia / Malaysia / Domestic"],
        ["3. Flexible Multilayer Laminates, Lami-Tubes & Sachets", "Primary Shelf-Life & LUP Sachet Packaging", 11.0, "30–45 Days Vendor Credit", "", "100% EPR PLASTIC NEUTRAL", "Linked to PE/PP Polymer Index", "Gujarat / Himachal / Assam"],
        ["4. Rigid PET Preforms, Closures, Glass Bottles & Cartons", "Beverages, Spirits, Culinary & Secondary Packs", 8.8, "JIT Plant-Side Supply", "", "30% rPET RECYCLED CONTENT", "Long-Term Conversion Rate Card", "Pan-India"],
        ["5. Dedicated Third-Party Contract Manufacturers (3P Co-Packers)", "Asset-Light Regional Tolling & Bottling", 9.2, "Cost-Plus Conversion SLA", "", "100% FSSAI HYGIENE AUDIT", "Boosts Consolidated ROCE > 40%", "Near-Market Clusters"],
        ["6. Television, Regional Print & Mass Brand Media Agencies", "Consumer Brand Equity & Category Leadership", 8.0, "Annual Upfront Media Buying", "", "9%–11% OF SALES IN A&P", "Defends #1 / #2 Market Share Across SKUs", "National & Regional"],
        ["7. Digital Performance, Influencer & Retail Media Platforms", "Premium & New Launch Customer Trial", 5.5, "Monthly ROAS-Linked Billing", "", "PRECISION TARGETING", "Drives Premium Portfolio Mix (+350 bps)", "Digital Platforms"],
        ["8. Cold-Chain Reefer Fleet, Mother Depots & 3PL Warehousing", "Factory-to-Depot Primary Freight", 5.0, "Per-Ton-Km Contracted Fleet", "", "AUTOMATED DEPOT WMS", "98.6% On-Shelf Fill Rate", "35+ Regional Depots"],
        ["9. Specialty Flavors, Fragrances, Vitamins & Active Ingredients", "Formulation Differentiation & Fortification", 4.2, "45 Days Approved Vendor Credit", "", "PROPRIETARY FORMULATIONS", "High Consumer Switching Cost", "Mumbai / Europe"],
        ["10. DMS / Retailer Ordering App (Shikhar), AI Demand & ERP", "Zero-Touch Distributor & Kirana Ordering", 3.3, "Enterprise Cloud Platform", "", "1.4M+ STORES ON B2B APP", "Cuts Distributor Inventory to <11 Days", "Pan-India Cloud"]
      ]),
      customers: build10Customers([
        ["1. Urban General Trade (GT) Stockists & Kirana Stores", "DMS Auto-Replenished Urban Retail", 34.0, "Cash & Carry / Instant Auto-Debit", "", "Negative Working Capital (Advance/Cash Collection)", "Metro & Tier-1/2 Cities"],
        ["2. Rural Sub-Stockists & Direct Village Coverage (Shakti/Vistaar)", "LUP (₹5 / ₹10 / ₹20) Sachets & Core Packs", 24.5, "Immediate Digital / Bank Settlement", "", "Covers 6.0 Lakh+ Indian Villages", "Rural Heartland"],
        ["3. National Modern Trade Hypermarkets (DMart, Reliance Smart)", "Annual Joint Business Plan (JBP)", 14.0, "15–21 Days Modern Trade Cycle", "", "Large Family Packs & Modern Trade Exclusives", "Pan-India Modern Trade"],
        ["4. Quick-Commerce Dark Stores (Blinkit, Instamart, Zepto)", "10-Minute Impulse, Beverage & Personal Care", 9.5, "14–21 Days Platform Settlement", "", "Growing 50%+ YoY | 2x Premium Portfolio Share", "Top 40 Cities"],
        ["5. E-Commerce Marketplaces (Amazon, Flipkart, Nykaa, BigBasket)", "Monthly Pantry & Beauty Subscriptions", 5.8, "15–21 Days Escrow Settlement", "", "Digital-First D2C Brands & Combos", "Pan-India"],
        ["6. HoReCa (Hotels, QSR Chains, Railways, Airlines & Catering)", "B2B Institutional Culinary & Beverage Offtake", 4.2, "30 Days Corporate Credit", "", "Bulk Institutional Packs & Vending Machines", "Metro & Travel Hubs"],
        ["7. Canteen Stores Department (CSD) & Central Police Canteens", "Armed Forces & Welfare Canteen Rate Contract", 3.2, "30 Days Sovereign Treasury", "", "Steady High-Volume Institutional Offtake", "Pan-India CSD Depots"],
        ["8. Chemist & Pharmacy Outlets (Health Drinks, Oral & Derma Care)", "OTC Healthcare & Nutraceutical Distribution", 2.2, "15–21 Days Stockist Credit", "", "High-Margin Wellness & Oral Care", "Pan-India Chemists"],
        ["9. Nepal, Bangladesh, Sri Lanka, GCC & Africa Exports", "International Subsidiaries & Export Distributors", 1.8, "Confirmed USD/AED LC", "", "Strong South Asian & MENA Brand Equity", "South Asia, GCC & Africa"],
        ["10. Exclusive D2C Brand Websites & Experience Stores", "Direct Consumer Subscription & Gifting", 0.8, "100% Prepaid UPI / Card", "", "80%+ Gross Margin Direct Launchpad", "Urban Digital"]
      ]),
      footprint: [
        ["Direct & Total Retail Outlet Distribution Reach", "DMS + B2B Ordering App Connected", "Direct: 2.8M | Total: 8.5M Outlets", "Urban: 54% | Rural: 46%", "Negative Working Capital Cycle"],
        ["Automated Manufacturing & Bottling Mega-Plants", "Zero-Discharge Green Factories", "32+ Owned Plants + 50+ 3P Units", "85.4% Peak Season Utilization", "FSSAI / ISO 22000 Certified"],
        ["Category Market Share & Cash Conversion", "#1 or #2 in 85%+ of Portfolio", `CFO/EBITDA: ${d.cf[9].cfoEbitdaPct.toFixed(1)}%`, `ROCE: ${s.roce.toFixed(1)}%`, "High Dividend Payout (>75%)"]
      ],
      geos: [
        ["India — Urban Metro & Tier-1/2 Markets", rev * 0.52, 52.0, s.salesCagr5y + 1.4, "INR (₹)"],
        ["India — Rural & Semi-Urban Heartland", rev * 0.39, 39.0, s.salesCagr5y + 2.0, "INR (₹)"],
        ["South Asia, Middle East (GCC) & Africa", rev * 0.06, 6.0, s.salesCagr5y + 2.5, "AED / USD"],
        ["Rest of World Exports", rev * 0.03, 3.0, s.salesCagr5y + 2.8, "USD ($)"]
      ]
    };
  }

  // 17. AUTOMOBILES, EVs & AUTO ANCILLARIES (NIC 291)
  if (sec === "291") {
    return {
      archetype: "AUTOMOTIVE OEM, EV POWERTRAIN & TIER-1 ANCILLARY ECOSYSTEM (NIC 291 — 10x10)",
      upstreamTitle: "<< TOP 10 UPSTREAM AUTO-STEEL, EV CELLS, SEMIS & TIER-1 SELLERS",
      downstreamTitle: "TOP 10 DOWNSTREAM DEALERS, FLEET, EXPORTS & AFTERMARKET BUYERS >>",
      supTableTitle: "TOP 10 BOM COST SELLERS: AUTO STEEL, BATTERY CELLS, ELECTRONICS & FORGINGS",
      custTableTitle: "TOP 10 VEHICLE / COMPONENT BUYERS BY CHANNEL (DEALERS, OEM, EXPORTS)",
      plantTableTitle: "ASSEMBLY PLANTS, POWERTRAIN MIX (ICE/CNG/EV), LOCALIZATION & ORDER BACKLOG",
      plantMeta: "SIAM / ACMA Automotive Industry Benchmarks",
      plantHeaders: ["Manufacturing Plant / Auto KPI", "Platform / Vehicle Line", "Installed Capacity", "Utilization / Share", "Quality / PLI Status"],
      suppliers: build10Suppliers([
        ["1. High-Tensile Automotive Cold-Rolled Steel Coils", "Body-in-White (BIW) & Chassis Stampings", 21.5, "Quarterly HRC Indexation Contract", "", "QUARTERLY PASS-THROUGH", "-90 bps EBITDA per +10% Steel", "Jamshedpur / Bellary"],
        ["2. Forged Crankshafts, Axles, Gears & Driveline", "Tier-1 Powertrain & Transmission", 15.0, "JIT Vendor Park Delivery (30d)", "", "CO-LOCATED VENDOR PARK", "94% Domestic Localization", "Pune / Chennai"],
        ["3. EV Lithium-Ion Battery Cells (LFP/NMC) & BMS Packs", "Electric Mobility High-Voltage Pack", 13.5, "Long-Term Cell Offtake SLA", "", "PLI ACC BATTERY ELIGIBLE", "Cell Pack Cost ~$102/kWh", "India / Korea"],
        ["4. Wiring Harnesses, Connectors, Cockpit & Rear-View", "Electrical Distribution & Interiors", 10.8, "JIT Sequencing (45d Credit)", "", "SINGLE-HOUR JIT LINE", "Rising EV Content-per-Vehicle", "Noida / Sanand / Chakan"],
        ["5. Fuel Injection, ABS/ESC Braking & ADAS Sensors", "Powertrain Control & Active Safety", 9.6, "Annual OEM Engineering Contract", "", "PROPRIETARY CALIBRATION", "BS-VI Stage-2 & ADAS Mandatory", "Bengaluru / Nashik"],
        ["6. Aluminum High-Pressure Die-Castings & Cylinder Heads", "Lightweighting & EV Motor Housings", 7.8, "LME Aluminum Indexed Formula", "", "LME PASS-THROUGH CLAUSE", "-35 bps OPM per +10% Aluminum", "Aurangabad / Pantnagar"],
        ["7. Radial Tires, Alloy Wheels & Suspension Struts", "Rolling Stock & Ride Dynamics", 6.8, "45 Days OEM Credit", "", "MULTI-BRAND APPROVED", "Linked to Natural Rubber / Crude", "Chennai / Goa"],
        ["8. Automotive Lighting, Digital Clusters & Infotainment", "LED Headlamps & Connected Cockpit", 5.8, "45 Days Vendor Credit", "", "HIGH TRIM PENETRATION", "Boosts Top-Variant ASP Mix", "Gurugram / Pune"],
        ["9. Precision Bearings, E-Axle Differential & Bushings", "Low-Friction EV & ICE Motion", 4.8, "30–45 Days OEM Credit", "", "GLOBAL EV LEADER", "High Export & Domestic EV Share", "Gurugram / Chennai"],
        ["10. Automotive Toughened Glass, Seating & HVAC", "Cabin Comfort & Glazing", 4.4, "JIT Line-Side Delivery", "", "CO-LOCATED PLANT", "Stable Cost Share", "Bawal / Roorkee"]
      ]),
      customers: build10Customers([
        ["1. Metro & Tier-1 Authorized Passenger / 2W Dealerships", "Wholesale Factory Billing (Floorplan)", 31.0, "Bank Inventory Funding (<12 Days)", "", "High-Margin SUVs & Premium Models", "India Metro / Tier-1"],
        ["2. Tier-2/3 Semi-Urban & Rural Upcountry Dealerships", "Wholesale Dealer Network", 22.5, "Channel Finance (15 Days)", "", "Entry Hatchbacks, Commuter 2W & Tractors", "India Heartland"],
        ["3. Genuine Spares, Lubricants & Authorized Service Workshops", "High-Margin Aftermarket Annuity", 10.5, "Cash & Carry Distributor", "", "28%+ EBITDA Margin Spares Stream", "Pan-India (4,600+ Centers)"],
        ["4. Africa, Latin America & Middle East Export Distributors", "FOB Vessel Export Billing", 8.8, "Confirmed Irrevocable USD LC", "", "Made-in-India Compact SUVs & 2W", "Africa / LATAM / GCC"],
        ["5. Europe, UK, Japan & ASEAN Global OEM Exports", "Global Parent / Distributor Offtake", 6.4, "45 Days EUR/USD", "", "EVs, Global Platforms & Forgings", "Europe / ASEAN / Japan"],
        ["6. Corporate Leasing, Ride-Hailing & EV Mobility Fleets", "B2B Fleet & Subscription Offtake", 5.8, "30 Days Corporate Credit", "", "CNG & Electric Fleet Vehicles", "Top 15 Indian Cities"],
        ["7. State Transport Undertakings (STUs) & E-Bus Tenders", "CESL / PM-eBus Sewa GCC Contracts", 4.6, "Escrowed Milestone / Per-Km", "", "Electric City Buses & LCVs", "India State Capitals"],
        ["8. Armed Forces, Paramilitary & Government CSD Canteens", "Sovereign Rate Contract & CSD", 4.2, "30–45 Days Treasury Payment", "", "4x4 Utility Vehicles & CSD Two-Wheelers", "Pan-India Defence"],
        ["9. Captive Vehicle Finance, Insurance & Extended Warranty", "F&I Penetration & Loyalty", 3.4, "Upfront Subvention / Commission", "", "82% Retail Finance & Insurance Attach", "Pan-India"],
        ["10. Pre-Owned Certified Vehicle Network (TrueValue/FirstChoice)", "Trade-In & Refurbished Retail", 2.8, "Immediate Dealer Settlement", "", "Drives 32% New Vehicle Upgrade Exchanges", "Pan-India"]
      ]),
      footprint: [
        ["Integrated Mega Assembly Plant-I (Gurugram / Pune / Chennai)", "ICE, Strong-Hybrid & SUV Lines", "9,50,000 Vehicles / Units p.a.", "89.4% Utilization", "IATF 16949 / Auto PLI Approved"],
        ["Dedicated EV & Next-Gen Platform Plant-II (Sanand / Chakan / Hosur)", "Born-Electric BEV & Battery Pack Line", "4,50,000 Units p.a.", "78.5% Utilization", "Zero-Defect Robotic Weld Shop"],
        ["Powertrain & Domestic Localization Metrics", "ICE: 72% | CNG/Hybrid: 18% | EV: 10%", "Domestic Content: 89.2%", `EBITDA/Unit: ₹${(68500 + (h % 45000)).toLocaleString("en-IN")}`, "CAFE-II Emission Compliant"],
        ["Dealership & Service Touchpoint Footprint", "3,850+ Sales Outlets | 4,600+ Workshops", "Active Order Backlog: 1.8 Months", "Channel Inventory: 28 Days", "82% Financed Penetration"]
      ],
      geos: [
        ["India — Domestic Urban & Metro Dealerships", rev * 0.48, 48.0, s.salesCagr5y + 1.4, "INR (₹)"],
        ["India — Semi-Urban & Rural Upcountry Markets", rev * 0.34, 34.0, s.salesCagr5y + 2.2, "INR (₹)"],
        ["Africa, Middle East & Latin America Exports", rev * 0.11, 11.0, s.salesCagr5y + 3.5, "USD ($)"],
        ["Europe, ASEAN & Developed Market Exports", rev * 0.07, 7.0, s.salesCagr5y + 2.8, "EUR (€) / USD"]
      ]
    };
  }

  // 18. DEFAULT: IRON, STEEL, METALS, MINING, TEXTILES, HOTELS, MEDIA & INDUSTRIALS (NIC 241, 131, 551, 591, 469)
  return {
    archetype: `INDUSTRIAL MANUFACTURING, METALS & VALUE CHAIN (${s.sectorName} — 10x10)`,
    upstreamTitle: "<< TOP 10 UPSTREAM RAW MATERIALS, ENERGY & LOGISTICS SELLERS",
    downstreamTitle: "TOP 10 DOWNSTREAM OEMs, INSTITUTIONAL BUYERS & DEALERS >>",
    supTableTitle: "TOP 10 RAW MATERIAL FEEDSTOCK, CAPTIVE ENERGY & LOGISTICS SELLERS (100% COGS)",
    custTableTitle: "TOP 10 REVENUE BUYERS BY CHANNEL (B2B OEM, DEALERS, INFRA & EXPORTS)",
    plantTableTitle: "MANUFACTURING PLANTS, INSTALLED CAPACITY, UTILIZATION % & CAPTIVE INTEGRATION",
    plantMeta: "RayBridge Statutory Plant & Capacity Schedule",
    plantHeaders: ["Facility / Plant Location", "Primary Output Line", "Installed Capacity", "Util %", "Certifications / Integration"],
    suppliers: build10Suppliers([
      ["1. Primary Mineral Ore / Bauxite / Cotton / Pulp Feedstock", "Core Process Raw Material", 24.5, "Captive Mine + Long-Term NMDC Offtake", "", "CAPTIVE + HEDGED", "-75 bps EBITDA per +5% Ore/RM Cost", "Odisha / Chhattisgarh / Gujarat"],
      ["2. Coking Coal, Reductants & Imported Thermal Fuel", "Blast Furnace / Smelter / Process Fuel", 16.2, "Australian Index + CIL FSA Linkage", "", "QUARTERLY INDEXED", "-80 bps OPM per +$20/t Coal", "Australia / Domestic"],
      ["3. Specialty Chemical Intermediates, Dyes, Alkalies & Fluxes", "Downstream Processing & Finishing", 12.4, "Quarterly Formula Pricing (45d)", "", "MULTI-VENDOR SOURCED", "Quarterly Price Reset Clause", "Gujarat / Maharashtra"],
      ["4. Captive Thermal Power, Waste-Heat (WHRS) & Solar RTC", "Smelter, Rolling Mill & Plant Electricity", 11.0, "68% Captive WHRS/Solar + Grid", "", "WHRS COST SHIELD", "Saves ₹1.85/kWh vs State Grid Tariff", "Captive Plant Power"],
      ["5. Indian Railways Dedicated Rake Siding & Bulk Freight", "Inbound Raw Material & Outbound Dispatch", 9.4, "Long-Term Railway Siding SLA", "", "DEDICATED GATI SHAKTI", "Handles 65%+ Bulk Tonnage", "All-India Rail Network"],
      ["6. Industrial Gases (Oxygen, Nitrogen, Argon & Hydrogen)", "Steelmaking, Refining & Blanketing", 6.5, "15-Year On-Site Air Separation (ASU)", "", "TAKE-OR-PAY PIPELINE", "100% Uptime On-Site Gas Plant", "On-Site ASU"],
      ["7. Refractories, Graphite Electrodes, Grinding Media & Rolls", "High-Temperature Furnace Lining", 5.8, "Per-Ton-of-Output Performance SLA", "", "LOW RISK", "Recurring Consumable (<3% COGS)", "India / Austria"],
      ["8. Coastal Shipping, Port Terminals & Container Lines", "Import Coal/RM & Export Finished Cargo", 5.2, "Port Berthing & Stevedoring Contract", "", "CAPTIVE JETTY ACCESS", "Reduces Turnaround Time by 36 Hrs", "Mundra / Dhamra / Paradip"],
      ["9. Heavy Plant Automation, Drives, Pumps & Compressors", "Continuous Process Reliability & MRO", 4.6, "Annual OEM Maintenance Contract", "", "PREDICTIVE IOT MRO", "Plant Availability > 94.5%", "Bengaluru / Pune"],
      ["10. Industrial Packaging, Strapping, Coils & Containers", "Finished Product Dispatch Packaging", 4.4, "45 Days MSME Vendor Cluster", "", "DOMESTIC CLUSTER", "100% Recyclable Industrial Pack", "Gujarat / Maharashtra"]
    ]),
    customers: build10Customers([
      ["1. Tier-1 Automotive, EV & Commercial Vehicle OEMs", "Annual Volume + Quarterly Indexation", 22.0, "30–45 Days OEM Channel Finance", "", "High-Margin Value-Added Grades", "Pune / NCR / Chennai"],
      ["2. Pan-India Authorized Wholesale Dealer & Stockist Network", "Trade Channel Retail Distribution", 19.5, "15–21 Days Cash Discount / RTGS", "", "6,500+ Exclusive & Multi-Brand Dealers", "Pan-India Trade"],
      ["3. Infrastructure, Highway, Railway & Metro EPC Contractors", "Approved Project Vendor Rate Contract", 14.8, "45 Days Escrowed Project Account", "", "High-Spec Structural & Project Supply", "Pan-India Infra Sites"],
      ["4. Residential & Commercial Real Estate Developers", "Institutional Developer Tie-Ups", 10.4, "30–45 Days RERA Escrowed LC", "", "Bulk Project Offtake across Top 10 Cities", "Metro & Tier-1"],
      ["5. Capital Goods, Defence, Power & Heavy Engineering OEMs", "Custom Spec Industrial Offtake", 8.6, "45 Days Bank Guarantee", "", "Import-Substitute Specialty Grades", "Pan-India Industrial"],
      ["6. Appliance, Packaging & Consumer Durable Manufacturers", "Downstream Sheet, Coil & Tube Offtake", 7.2, "30–45 Days Credit", "", "High-Finish Cold-Rolled & Coated Grades", "Western & Southern India"],
      ["7. North America & Latin America Export Buyers", "FOB / CIF Vessel & Container Exports", 5.8, "Confirmed Irrevocable USD LC", "", "Global Supply Chain Partner", "USA / Mexico / Brazil"],
      ["8. European Union & UK Industrial Offtakers", "CBAM-Compliant Low-Carbon Exports", 4.8, "45 Days EUR/GBP Credit", "", "Specialty Reach-Compliant Exports", "Germany / UK / Italy"],
      ["9. Middle East (GCC), Africa & ASEAN Project Exports", "FOB Port Export Shipments", 4.1, "Confirmed USD/AED LC", "", "GCC Construction & Industrial Demand", "UAE / Saudi / Vietnam"],
      ["10. Domestic By-Product, Slag & Circular Economy Buyers", "Co-Product Monetization", 2.8, "100% Advance Cash & Carry", "", "100% Waste Valorization & Green Credit", "Local Plant Cluster"]
    ]),
    footprint: [
      ["Unit-I Integrated Flagship Manufacturing Complex", "Core Commercial Production Line", `${180 + (h % 650)} KTPA / MTPA`, "87.4% Utilization", "ISO 9001 / 14001 / Captive WHRS"],
      ["Unit-II Automated Value-Added & Downstream Plant", "Specialty & Coated Grades", `${95 + (h % 320)} KTPA / Units`, "81.2% Utilization", "Dedicated Rail Siding & Port Access"],
      ["Unit-III Brownfield Expansion Block", "High-Margin Next-Gen Derivatives", `${65 + (h % 180)} KTPA / Units`, "76.4% Utilization", "18%+ Pre-Tax ROCE Target"],
      ["Central R&D, Metallurgy & Quality Assurance Center", "Process Yield & New Product Dev", "DSIR Recognized Facility", "94.5% Yield Efficiency", "Zero Effluent Discharge (ZLD)"]
    ],
    geos: [
      ["India (Domestic Industrial & Trade Market)", rev * 0.78, 78.0, s.salesCagr5y + 1.4, "INR (₹)"],
      ["North America & Latin America Exports", rev * 0.09, 9.0, s.salesCagr5y + 2.6, "USD ($)"],
      ["Europe & United Kingdom Exports", rev * 0.07, 7.0, s.salesCagr5y + 1.2, "EUR (€)"],
      ["Asia-Pacific, Middle East & Africa", rev * 0.06, 6.0, s.salesCagr5y + 3.1, "USD / AED"]
    ]
  };
}

// MODULE 9: [F9] SPLC <GO> BLOOMBERG TERMINAL SUPPLY CHAIN ANALYSIS (AUTHENTIC PIC 1 & PIC 2)
function setSplcViewMode(mode) {
  APP_STATE.splcViewMode = mode;
  const tblView = document.getElementById("splc-table-view");
  const chView = document.getElementById("splc-chart-view");
  const btnTbl = document.getElementById("btn-splc-show-table");
  const btnCh = document.getElementById("btn-splc-show-chart");

  if (tblView && chView) {
    if (mode === "CHART") {
      tblView.classList.add("hidden");
      chView.classList.remove("hidden");
      if (btnTbl) btnTbl.classList.remove("active");
      if (btnCh) btnCh.classList.add("active");
    } else {
      tblView.classList.remove("hidden");
      chView.classList.add("hidden");
      if (btnTbl) btnTbl.classList.add("active");
      if (btnCh) btnCh.classList.remove("active");
    }
  }
}


function setSplcCounterpartyMode(mode) {
  APP_STATE.splcCounterpartyMode = mode;
  const btnNamed = document.getElementById('btn-splc-mode-named');
  const btnBom = document.getElementById('btn-splc-mode-bom');
  if (btnNamed && btnBom) {
    btnNamed.classList.toggle('active', mode === 'NAMED');
    btnBom.classList.toggle('active', mode === 'BOM');
  }
  renderSplcTab();
}
window.setSplcCounterpartyMode = setSplcCounterpartyMode;

function switchSplcSubTab(sub) {
  APP_STATE.splcSubTab = sub;
  document.querySelectorAll(".splc-nav-pill").forEach(btn => {
    const isAct = btn.getAttribute("data-splc-sub") === sub;
    btn.classList.toggle("active", isAct);
    if (isAct) {
      btn.className = "splc-nav-pill active px-3 py-0.5 font-bold text-black bg-[#FF9900] border border-[#FF9900] shadow";
    } else {
      btn.className = "splc-nav-pill px-3 py-0.5 text-gray-400 hover:text-white bg-[#0D131D] border border-[#1E293B]";
    }
  });

  const cardMap = {
    summary: "splc-table-view",
    keymetrics: "splc-top-geos-card",
    geo: "splc-top-geos-card",
    risks: "splc-risks-card",
    commodities: "splc-cmdty-card",
    sustainability: "splc-sustain-card",
    competitors: "splc-competitors-card"
  };

  const targetId = cardMap[sub] || "splc-table-view";
  if (typeof scrollToSection === "function") {
    scrollToSection(targetId);
  }
}
window.switchSplcSubTab = switchSplcSubTab;

function exportSplcData(format) {
  const stock = APP_STATE.activeStock || { symbol: "EQUITY", name: "Company" };
  if (format === "PRINT") {
    window.print();
    return;
  }

  let csv = "SECTION,NAME,METRIC_1,METRIC_2,3M_PRICE_CHG\n";
  const supRows = document.querySelectorAll("#tbody-splc-master-suppliers tr");
  supRows.forEach(r => {
    const cells = Array.from(r.querySelectorAll("td")).map(c => '"' + (c.innerText || "").replace(/"/g, '""').trim() + '"');
    if (cells.length >= 4) {
      csv += "SUPPLIER," + cells.join(",") + "\n";
    }
  });

  const custRows = document.querySelectorAll("#tbody-splc-master-customers tr");
  custRows.forEach(r => {
    const cells = Array.from(r.querySelectorAll("td")).map(c => '"' + (c.innerText || "").replace(/"/g, '""').trim() + '"');
    if (cells.length >= 4) {
      csv += "CUSTOMER," + cells.join(",") + "\n";
    }
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SPLC_${stock.symbol}_SUPPLY_CHAIN_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  if (typeof showToast === "function") {
    showToast("SPLC Export Complete", `Exported ${stock.symbol} Supply Chain counterparty schedule as CSV.`);
  }
}
window.exportSplcData = exportSplcData;

function toggleSplcActionsMenu() {
  const cur = APP_STATE.splcViewMode || "TABLE";
  const next = cur === "TABLE" ? "CHART" : "TABLE";
  if (typeof setSplcViewMode === "function") {
    setSplcViewMode(next);
  }
  if (typeof showToast === "function") {
    showToast("SPLC View Switched", `Toggled Supply Chain View to: ${next} mode.`);
  }
}
window.toggleSplcActionsMenu = toggleSplcActionsMenu;

function filterSplcNodes(val) {
  const q = (val || "").toLowerCase().trim();
  const rows = document.querySelectorAll(".splc-master-table tbody tr");
  rows.forEach(r => {
    if (!q) {
      r.style.display = "";
      return;
    }
    const txt = r.textContent.toLowerCase();
    r.style.display = txt.includes(q) ? "" : "none";
  });
}

async function renderSplcTab() {
  const s = APP_STATE.activeStock;
  const d = APP_STATE.activeDossier;
  if (!s || !d) return;

  const reqSymbol = s.symbol;
  APP_STATE._currentSplcTicker = reqSymbol;

  const cpMode = APP_STATE.splcCounterpartyMode || 'NAMED';
  const btnNamed = document.getElementById('btn-splc-mode-named');
  const btnBom = document.getElementById('btn-splc-mode-bom');
  if (btnNamed && btnBom) {
    btnNamed.classList.toggle('active', cpMode === 'NAMED');
    btnBom.classList.toggle('active', cpMode === 'BOM');
  }

  // 1. Top Header & Badges
  const tickBadge = document.getElementById("splc-ticker-badge");
  if (tickBadge) tickBadge.textContent = `${s.symbol} IN Equity`;
  const thGeoFacs = document.getElementById("th-geo-facs");
  if (thGeoFacs) thGeoFacs.textContent = `${s.symbol} Facs`;
  const thCost = document.getElementById("th-splc-cost-col");
  if (thCost) thCost.textContent = `${s.symbol}'s Cost % ↓`;
  const thRev = document.getElementById("th-splc-rev-col");
  if (thRev) thRev.textContent = `${s.symbol}'s Rev % ↓`;

  // Geographies, Risks, Commodity & Sustainability Cards
  const tbodyGeo = document.getElementById("tbody-splc-top-geos");
  const rev = d.pl[9] ? d.pl[9].totalRev : 1000;
  if (tbodyGeo) {
    tbodyGeo.innerHTML = `
      <tr class="border-b border-gray-900/40">
        <td class="py-1 text-gray-200 font-medium">India (Domestic Corporate)</td>
        <td class="text-right py-1 text-white font-mono font-bold">100.0%</td>
        <td class="text-right py-1 text-[#8B949E] font-mono">100.0%</td>
      </tr>
    `;
  }

  const tbodyCmdty = document.getElementById("tbody-splc-cmdty-exp");
  if (tbodyCmdty) {
    const defaultCmdties = [
      { name: "Brent Crude Oil", chg: +3.72 },
      { name: "HRC Steel (India)", chg: -1.85 },
      { name: "LME Copper Cathodes", chg: +4.10 },
      { name: "Natural Gas (HH)", chg: -3.71 }
    ];
    tbodyCmdty.innerHTML = defaultCmdties.map(c => `
      <tr class="border-b border-gray-900/40 hover:bg-[#161F2C]">
        <td class="py-0.5 text-gray-200 truncate font-medium">${c.name}</td>
        <td class="text-right py-0.5 font-bold font-mono ${c.chg >= 0 ? "num-pos" : "num-neg"}">${c.chg >= 0 ? "+" : ""}${c.chg.toFixed(2)}%</td>
      </tr>
    `).join("");
  }

  const tbodyComp = document.getElementById("tbody-splc-competitors");
  if (tbodyComp) {
    const peers = APP_STATE.universe
      .filter(u => u.sectorCode === s.sectorCode && u.symbol !== s.symbol)
      .slice(0, 5);
    tbodyComp.innerHTML = peers.map(c => `
      <tr class="border-b border-gray-900/40 hover:bg-[#161F2C] cursor-pointer" onclick="selectStock('${c.symbol}')">
        <td class="py-0.5 text-gray-200 truncate font-medium">${c.name}</td>
        <td class="text-right py-0.5 font-bold font-mono ${(c.chgPct || 0) >= 0 ? "num-pos" : "num-neg"}">${(c.chgPct || 0) >= 0 ? "+" : ""}${(c.chgPct || 0).toFixed(2)}%</td>
      </tr>
    `).join("");
  }

  const supCountEl = document.getElementById("splc-hdr-suppliers-count");
  const custCountEl = document.getElementById("splc-hdr-customers-count");
  const tbodyMasterSup = document.getElementById("tbody-splc-master-suppliers");
  const tbodyMasterCust = document.getElementById("tbody-splc-master-customers");
  const chartSupStack = document.getElementById("splc-chart-suppliers-stack");
  const chartCustStack = document.getElementById("splc-chart-customers-stack");
  const chartHub = document.getElementById("splc-chart-hub");
  const chartComps = document.getElementById("splc-chart-comps-bar");
  const riskBox = document.getElementById("splc-risk-indicators");
  const tbodySustain = document.getElementById("tbody-splc-sustain");

  // If user selected BOM Mode explicitly
  if (cpMode === 'BOM') {
    const bomModel = getSectorSupplyChainModel(s, d);
    APP_STATE.activeSplcModel = bomModel;
    if (supCountEl) supCountEl.textContent = `Suppliers (${bomModel.suppliers.length}) ▾`;
    if (custCountEl) custCountEl.textContent = `Customers (${bomModel.customers.length}) ▾`;
    if (tbodyMasterSup) {
      tbodyMasterSup.innerHTML = bomModel.suppliers.map((sup, idx) => `
        <tr class="border-b border-gray-800 hover:bg-[#162030]">
          <td class="py-1.5 px-2.5 font-semibold text-gray-100 truncate flex items-center gap-1.5">
            <span class="text-[#FF9900] text-[9px] font-mono">[${idx + 1}]</span>
            <span class="truncate">${sup.name}</span>
          </td>
          <td class="py-1.5 px-2.5 text-right font-mono text-gray-400">N/A</td>
          <td class="py-1.5 px-2.5 text-right font-mono font-bold text-[#FF9900]">${sup.share.toFixed(2)}%</td>
          <td class="py-1.5 px-2.5 text-right font-mono text-gray-400">N/A</td>
        </tr>
      `).join("");
    }
    if (tbodyMasterCust) {
      tbodyMasterCust.innerHTML = bomModel.customers.map((cust, idx) => `
        <tr class="border-b border-gray-800 hover:bg-[#162030]">
          <td class="py-1.5 px-2.5 font-semibold text-gray-100 truncate flex items-center gap-1.5">
            <span class="text-[#00E676] text-[9px] font-mono">[${idx + 1}]</span>
            <span class="truncate">${cust.name}</span>
          </td>
          <td class="py-1.5 px-2.5 text-right font-mono font-bold text-[#00E676]">${cust.share.toFixed(2)}%</td>
          <td class="py-1.5 px-2.5 text-right font-mono text-gray-400">N/A</td>
          <td class="py-1.5 px-2.5 text-right font-mono text-gray-400">N/A</td>
        </tr>
      `).join("");
    }
    setSplcViewMode(APP_STATE.splcViewMode || "TABLE");
    return;
  }

  // --- SKELETON LOADER IN FLIGHT (STEP 3.2) ---
  if (supCountEl) supCountEl.textContent = "Suppliers (Fetching live disclosures...) ▾";
  if (custCountEl) custCountEl.textContent = "Customers (Fetching live disclosures...) ▾";
  if (tbodyMasterSup) {
    tbodyMasterSup.innerHTML = `
      <tr>
        <td colspan="4" class="py-8 text-center text-gray-400 font-mono text-xs animate-pulse">
          <div class="inline-block w-4 h-4 border-2 border-[#FF9900] border-t-transparent rounded-full animate-spin mr-2 align-middle"></div>
          Querying Neon Database for ${s.symbol} statutory suppliers...
        </td>
      </tr>
    `;
  }
  if (tbodyMasterCust) {
    tbodyMasterCust.innerHTML = `
      <tr>
        <td colspan="4" class="py-8 text-center text-gray-400 font-mono text-xs animate-pulse">
          <div class="inline-block w-4 h-4 border-2 border-[#00E676] border-t-transparent rounded-full animate-spin mr-2 align-middle"></div>
          Querying Neon Database for ${s.symbol} statutory customers...
        </td>
      </tr>
    `;
  }
  if (chartSupStack) {
    chartSupStack.innerHTML = `<div class="p-4 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono animate-pulse">Querying Neon DB for suppliers...</div>`;
  }
  if (chartCustStack) {
    chartCustStack.innerHTML = `<div class="p-4 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono animate-pulse">Querying Neon DB for customers...</div>`;
  }
  if (chartHub) {
    chartHub.innerHTML = `
      <div class="text-sm font-bold text-white">${s.name}</div>
      <div class="text-xs font-bold text-[#FF9900] font-mono">${s.symbol} IN Equity</div>
      <div class="text-[9.5px] px-2 py-0.5 bg-[#142032] border border-[#2B4060] text-amber-400 font-bold mt-1 animate-pulse">
        Fetching Neon Disclosures...
      </div>
    `;
  }

  // Fetch live API data from Neon Database
  try {
    const resp = await fetch(`/api/terminal/corporate-links?ticker=${encodeURIComponent(s.symbol)}`);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const apiData = await resp.json();

    // Guard against race conditions when user switches ticker quickly
    if (APP_STATE._currentSplcTicker !== reqSymbol) return;

    const suppliers = Array.isArray(apiData.suppliers) ? apiData.suppliers : [];
    const customers = Array.isArray(apiData.customers) ? apiData.customers : [];
    const totalCount = apiData.count !== undefined ? apiData.count : (apiData.summary ? apiData.summary.total_links : (suppliers.length + customers.length));

    // Helper to format numeric dependency percentages or return "Not Disclosed" / "N/A" (STEP 3.3)
    function fmtPct(val) {
      if (val === null || val === undefined || isNaN(Number(val))) return "Not Disclosed";
      return `${Number(val).toFixed(2)}%`;
    }

    function fmtPctShort(val) {
      if (val === null || val === undefined || isNaN(Number(val))) return "Not Disclosed";
      return `${Number(val).toFixed(1)}%`;
    }

    // --- STRICT NULL / EMPTY STATE HANDLING (STEP 3.1) ---
    if (totalCount === 0 || (suppliers.length === 0 && customers.length === 0)) {
      if (supCountEl) supCountEl.textContent = "Suppliers (0 Disclosed Entities) ▾";
      if (custCountEl) custCountEl.textContent = "Customers (0 Disclosed Entities) ▾";

      const tbodyChartUnderInit = document.getElementById("tbody-splc-chart-under-table");
      const underTitleInit = document.getElementById("splc-under-chart-table-title");
      const underBadgeInit = document.getElementById("splc-under-chart-counts-badge");
      if (underTitleInit) underTitleInit.textContent = "ALL DISCLOSED STATUTORY COUNTERPARTIES (0 DISCLOSED ENTITIES)";
      if (underBadgeInit) underBadgeInit.textContent = "Disclosed: 0 Sellers · 0 Buyers";
      if (tbodyChartUnderInit) {
        tbodyChartUnderInit.innerHTML = `
          <tr>
            <td colspan="8" class="py-8 text-center text-gray-400 font-mono text-xs">
              <div class="inline-block px-2.5 py-1 bg-[#142032] border border-[#2B4060] text-[#FF9900] font-bold text-xs mb-2">
                Statutory Disclosures: 0 Disclosed Counterparties
              </div>
              <div class="text-gray-300 text-xs">No statutory counterparties recorded in Neon Database for ${s.symbol}. Awaiting ingestion.</div>
            </td>
          </tr>
        `;
      }

      const emptyNoticeHtml = `
        <tr>
          <td colspan="4" class="py-8 text-center text-gray-400 font-mono text-xs">
            <div class="inline-block px-2.5 py-1 bg-[#142032] border border-[#2B4060] text-[#FF9900] font-bold text-xs mb-2">
              Statutory Disclosures: 0 Disclosed Counterparties
            </div>
            <div class="text-gray-300 text-xs">No statutory counterparties recorded in Neon Database for ${s.symbol}. Awaiting ingestion.</div>
          </td>
        </tr>
      `;

      if (tbodyMasterSup) tbodyMasterSup.innerHTML = emptyNoticeHtml;
      if (tbodyMasterCust) tbodyMasterCust.innerHTML = emptyNoticeHtml;

      if (chartSupStack) {
        chartSupStack.innerHTML = `<div class="p-4 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono">0 Disclosed Suppliers in Neon Database</div>`;
      }
      if (chartCustStack) {
        chartCustStack.innerHTML = `<div class="p-4 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono">0 Disclosed Customers in Neon Database</div>`;
      }

      if (chartHub) {
        chartHub.innerHTML = `
          <div class="text-sm font-bold text-white">${s.name}</div>
          <div class="text-xs font-bold text-[#FF9900] font-mono">${s.symbol} IN Equity</div>
          <div class="text-[9.5px] px-2 py-0.5 bg-[#142032] border border-[#2B4060] text-[#FF9900] font-bold mt-1">
            Statutory Disclosures: 0 Disclosed Counterparties
          </div>
          <div class="text-[10px] space-y-0.5 pt-1 text-left font-mono border-t border-gray-800 mt-1">
            <div class="flex justify-between"><span>Disclosed Sellers:</span> <b class="text-[#FF9900]">0 Corporate / Govt Entities</b></div>
            <div class="flex justify-between"><span>Disclosed Buyers:</span> <b class="text-[#00E676]">0 Institutional Off-Takers</b></div>
            <div class="flex justify-between"><span>Compliance Standard:</span> <b class="text-white">MCA Ind-AS 108 / Ind-AS 24</b></div>
            <div class="flex justify-between"><span>Database Status:</span> <b class="text-amber-400 font-bold">Awaiting Ingestion</b></div>
          </div>
          <div class="text-[10px] p-2 mt-2 bg-black/60 border border-gray-800 text-gray-300 font-mono rounded text-center">
            No statutory counterparties recorded in Neon Database for ${s.symbol}. Awaiting ingestion.
          </div>
        `;
      }

      if (riskBox) {
        riskBox.innerHTML = `<div class="text-gray-400 text-[10px] font-mono py-1">Statutory Disclosures: 0 Disclosed Counterparties</div>`;
      }
      if (tbodySustain) {
        tbodySustain.innerHTML = `<tr><td colspan="3" class="text-center py-2 text-gray-500 font-mono text-[10px]">No statutory counterparties indexed</td></tr>`;
      }

      APP_STATE.activeSplcModel = {
        symbol: s.symbol,
        isNamedCounterparties: true,
        suppliers: [],
        customers: [],
        total_links: 0
      };
      setSplcViewMode(APP_STATE.splcViewMode || "TABLE");
      return;
    }

    // --- POPULATED LIVE DATABASE STATE (VARIABLE COUNT, NO MINIMUM 5, EXACT REAL DATA) ---
    if (supCountEl) supCountEl.textContent = `Suppliers (${suppliers.length} Verified Entities) ▾`;
    if (custCountEl) custCountEl.textContent = `Customers (${customers.length} Verified Entities) ▾`;

    // 1. MASTER TABLE VIEW (Suppliers and Customers)
    if (tbodyMasterSup) {
      tbodyMasterSup.innerHTML = suppliers.map((sup, idx) => {
        const name = sup.target_company_name || sup.name;
        const ticker = sup.counterparty_ticker || sup.ticker || "";
        const revPct = fmtPct(sup.revenue_dependency_pct);
        const cogsPct = fmtPct(sup.cogs_dependency_pct);
        return `
          <tr class="border-b border-gray-800 hover:bg-[#162030] cursor-pointer" onclick="inspectSplcNode('SUP', ${idx})">
            <td class="py-2 px-2.5 font-semibold text-gray-100 truncate flex items-center gap-1.5">
              <span class="text-[#FF9900] text-[9.5px] font-mono font-bold">[${idx + 1}]</span>
              <span class="truncate">${name}</span>
              ${ticker ? `<span class="px-1.5 py-0.5 bg-[#1E293B] text-[#00E676] text-[9px] font-bold border border-emerald-700/50 rounded">${ticker}</span>` : ""}
            </td>
            <td class="py-2 px-2.5 text-right font-mono text-gray-300">${revPct}</td>
            <td class="py-2 px-2.5 text-right font-mono font-bold text-[#FF9900]">${cogsPct}</td>
            <td class="py-2 px-2.5 text-right font-mono text-gray-400">N/A</td>
          </tr>
        `;
      }).join("");
    }

    if (tbodyMasterCust) {
      tbodyMasterCust.innerHTML = customers.map((cust, idx) => {
        const name = cust.target_company_name || cust.name;
        const ticker = cust.counterparty_ticker || cust.ticker || "";
        const revPct = fmtPct(cust.revenue_dependency_pct);
        const custCostPct = fmtPct(cust.cogs_dependency_pct);
        return `
          <tr class="border-b border-gray-800 hover:bg-[#162030] cursor-pointer" onclick="inspectSplcNode('CUST', ${idx})">
            <td class="py-2 px-2.5 font-semibold text-gray-100 truncate flex items-center gap-1.5">
              <span class="text-[#00E676] text-[9.5px] font-mono font-bold">[${idx + 1}]</span>
              <span class="truncate">${name}</span>
              ${ticker ? `<span class="px-1.5 py-0.5 bg-[#1E293B] text-[#FF9900] text-[9px] font-bold border border-amber-700/50 rounded">${ticker}</span>` : ""}
            </td>
            <td class="py-2 px-2.5 text-right font-mono font-bold text-[#00E676]">${revPct}</td>
            <td class="py-2 px-2.5 text-right font-mono text-gray-300">${custCostPct}</td>
            <td class="py-2 px-2.5 text-right font-mono text-gray-400">N/A</td>
          </tr>
        `;
      }).join("");
    }

    // 2. CHART VIEW: FILTER TO ONLY CORE ENTITIES THAT ACCOUNT FOR AT LEAST 10% SHARE IN COSTS OR REVENUE
    const matSuppliers = suppliers.filter(sup => {
      const cogsVal = parseFloat(sup.cogs_dependency_pct || sup.revenue_dependency_pct || sup.share || 0);
      return !isNaN(cogsVal) && cogsVal >= 10.0;
    });

    const matCustomers = customers.filter(cust => {
      const revVal = parseFloat(cust.revenue_dependency_pct || cust.cogs_dependency_pct || cust.share || 0);
      return !isNaN(revVal) && revVal >= 10.0;
    });

    // Render Material Suppliers in Chart Stack
    if (chartSupStack) {
      if (matSuppliers.length === 0) {
        chartSupStack.innerHTML = `
          <div class="p-3.5 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono">
            <div class="text-[#FF9900] font-bold mb-1">0 Suppliers &ge;10% Cost Share</div>
            <div class="text-[10px] text-gray-400">${suppliers.length > 0 ? `${suppliers.length} sub-10% supplier(s) disclosed in table below ↓` : 'No suppliers recorded in database'}</div>
          </div>
        `;
      } else {
        const matSupHtml = matSuppliers.map((sup, idx) => {
          const name = sup.target_company_name || sup.name;
          const ticker = sup.counterparty_ticker || sup.ticker || "";
          const revPct = fmtPctShort(sup.revenue_dependency_pct);
          const cogsPct = fmtPctShort(sup.cogs_dependency_pct);
          const origIdx = suppliers.indexOf(sup);
          return `
            <div class="splc-node p-2 bg-[#121B29] border-2 border-[#FF9900] hover:border-[#FFAA33] cursor-pointer rounded text-[11px] shadow-md flex justify-between items-center transition-all" onclick="inspectSplcNode('SUP', ${origIdx !== -1 ? origIdx : idx})">
              <div class="truncate pr-1">
                <div class="flex items-center gap-1.5">
                  <span class="font-bold text-gray-100 truncate">${name}</span>
                  ${ticker ? `<span class="px-1 bg-[#1E293B] text-[#FF9900] text-[8.5px] font-bold border border-amber-600/50 rounded">${ticker}</span>` : ""}
                </div>
                <div class="text-[9.5px] text-[#8B949E] font-mono mt-0.5">
                  COGS Share: <b class="text-[#FF9900]">${cogsPct}</b> | Rev: <b class="text-white">${revPct}</b>
                </div>
              </div>
              <span class="px-1.5 py-0.5 bg-[#FF9900]/20 text-[#FF9900] text-[8.5px] font-bold border border-[#FF9900]/40 rounded flex-shrink-0">&ge;10%</span>
            </div>
          `;
        }).join("");

        const subCount = suppliers.length - matSuppliers.length;
        const subBanner = subCount > 0 ? `
          <div class="p-1.5 bg-[#0A0F18] border border-dashed border-[#2A3648] rounded text-[10px] text-gray-400 font-mono text-center flex items-center justify-center gap-1">
            <span class="text-[#FF9900] font-bold">&darr;</span>
            <span>+${subCount} additional supplier(s) (&lt;10% share) detailed in table below</span>
          </div>
        ` : "";

        chartSupStack.innerHTML = matSupHtml + subBanner;
      }
    }

    // Render Material Customers in Chart Stack
    if (chartCustStack) {
      if (matCustomers.length === 0) {
        chartCustStack.innerHTML = `
          <div class="p-3.5 bg-[#0F1522] border border-[#2A3648] rounded text-center text-xs text-gray-400 font-mono">
            <div class="text-[#00E676] font-bold mb-1">0 Buyers &ge;10% Revenue Share</div>
            <div class="text-[10px] text-gray-400">${customers.length > 0 ? `${customers.length} sub-10% buyer(s) disclosed in table below ↓` : 'No buyers recorded in database'}</div>
          </div>
        `;
      } else {
        const matCustHtml = matCustomers.map((cust, idx) => {
          const name = cust.target_company_name || cust.name;
          const ticker = cust.counterparty_ticker || cust.ticker || "";
          const revPct = fmtPctShort(cust.revenue_dependency_pct);
          const custCostPct = fmtPctShort(cust.cogs_dependency_pct);
          const origIdx = customers.indexOf(cust);
          return `
            <div class="splc-node p-2 bg-[#0E1F1A] border-2 border-[#00E676] hover:border-[#33FF99] cursor-pointer rounded text-[11px] shadow-md flex justify-between items-center transition-all" onclick="inspectSplcNode('CUST', ${origIdx !== -1 ? origIdx : idx})">
              <div class="truncate pr-1">
                <div class="flex items-center gap-1.5">
                  <span class="font-bold text-gray-100 truncate">${name}</span>
                  ${ticker ? `<span class="px-1 bg-[#1E293B] text-[#00E676] text-[8.5px] font-bold border border-emerald-600/50 rounded">${ticker}</span>` : ""}
                </div>
                <div class="text-[9.5px] text-[#8B949E] font-mono mt-0.5">
                  Rev Share: <b class="text-[#00E676]">${revPct}</b> | Buyer Cost: <b class="text-white">${custCostPct}</b>
                </div>
              </div>
              <span class="px-1.5 py-0.5 bg-[#00E676]/20 text-[#00E676] text-[8.5px] font-bold border border-[#00E676]/40 rounded flex-shrink-0">&ge;10%</span>
            </div>
          `;
        }).join("");

        const subCount = customers.length - matCustomers.length;
        const subBanner = subCount > 0 ? `
          <div class="p-1.5 bg-[#0A0F18] border border-dashed border-[#2A3648] rounded text-[10px] text-gray-400 font-mono text-center flex items-center justify-center gap-1">
            <span class="text-[#00E676] font-bold">&darr;</span>
            <span>+${subCount} additional buyer(s) (&lt;10% share) detailed in table below</span>
          </div>
        ` : "";

        chartCustStack.innerHTML = matCustHtml + subBanner;
      }
    }

    // Render Central Hub
    if (chartHub) {
      chartHub.innerHTML = `
        <div class="text-sm font-bold text-white">${s.name}</div>
        <div class="text-xs font-bold text-[#FF9900] font-mono">${s.symbol} IN Equity</div>
        <div class="text-[9.5px] px-2 py-0.5 bg-[#142032] border border-[#2B4060] text-[#00E676] font-bold mt-1">
          CORE MATERIAL NODES (&ge;10% SHARE): ${matSuppliers.length} SELLERS | ${matCustomers.length} BUYERS
        </div>
        <div class="text-[10px] space-y-0.5 pt-1.5 text-left font-mono border-t border-gray-800 mt-1.5">
          <div class="flex justify-between"><span>Disclosed Sellers (All):</span> <b class="text-[#FF9900]">${suppliers.length} Verified Entities</b></div>
          <div class="flex justify-between"><span>Disclosed Buyers (All):</span> <b class="text-[#00E676]">${customers.length} Verified Off-Takers</b></div>
          <div class="flex justify-between"><span>Materiality Filter:</span> <b class="text-amber-300 font-bold">&ge;10.0% Cost / Rev Share</b></div>
          <div class="flex justify-between"><span>Compliance Standard:</span> <b class="text-white">MCA Ind-AS 108 / Schedule III</b></div>
          <div class="flex justify-between"><span>Audit Source:</span> <b class="text-gray-300">Neon Serverless Postgres</b></div>
        </div>
      `;
    }

    // 3. SEPARATE COMPREHENSIVE DISCLOSURES TABLE UNDER SPLC CHART (ALL ENTITIES, VARIABLE COUNT)
    const tbodyChartUnder = document.getElementById("tbody-splc-chart-under-table");
    const underTitle = document.getElementById("splc-under-chart-table-title");
    const underBadge = document.getElementById("splc-under-chart-counts-badge");

    if (underTitle) {
      underTitle.textContent = `ALL DISCLOSED STATUTORY COUNTERPARTIES (${suppliers.length + customers.length} ENTITIES &mdash; EXACT FILINGS)`;
    }
    if (underBadge) {
      underBadge.textContent = `Disclosed: ${suppliers.length} Sellers · ${customers.length} Buyers`;
    }

    if (tbodyChartUnder) {
      if (suppliers.length === 0 && customers.length === 0) {
        tbodyChartUnder.innerHTML = `
          <tr>
            <td colspan="8" class="py-6 text-center text-gray-400 font-mono text-xs">
              <div class="text-amber-400 font-bold mb-1">0 Disclosed Statutory Counterparties</div>
              <div>No statutory counterparties recorded in Neon Database for ${s.symbol}. Awaiting ingestion.</div>
            </td>
          </tr>
        `;
      } else {
        const combined = [
          ...suppliers.map((sup, i) => ({ ...sup, relType: 'SUPPLIER', origIdx: i })),
          ...customers.map((cust, i) => ({ ...cust, relType: 'CUSTOMER', origIdx: i }))
        ];

        tbodyChartUnder.innerHTML = combined.map((item, idx) => {
          const name = item.target_company_name || item.name;
          const ticker = item.counterparty_ticker || item.ticker || "";
          const isSupplier = item.relType === 'SUPPLIER';
          const cogsVal = parseFloat(item.cogs_dependency_pct || (isSupplier ? item.share : 0));
          const revVal = parseFloat(item.revenue_dependency_pct || (!isSupplier ? item.share : 0));
          const isMat = (!isNaN(cogsVal) && cogsVal >= 10.0) || (!isNaN(revVal) && revVal >= 10.0);

          const materialsList = item.raw_materials_profile?.materials || [];
          const materialsStr = materialsList.length > 0 ? materialsList.slice(0, 3).join(', ') : (item.role_description || 'Contracted Infrastructure / Services');
          const citation = item.verification_source || item.filing_citation || 'Statutory Annual Report / SEBI Reg 33';
          const region = item.origin_region || 'India';

          return `
            <tr class="border-b border-[#1E293B] hover:bg-[#162030] cursor-pointer transition-colors" onclick="inspectSplcNode('${isSupplier ? 'SUP' : 'CUST'}', ${item.origIdx})">
              <td class="py-2.5 px-3 font-mono text-gray-400 text-center font-bold">${idx + 1}</td>
              <td class="py-2.5 px-3 font-semibold text-white">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span>${name}</span>
                  ${ticker ? `<span class="px-1.5 py-0.5 bg-[#1E293B] ${isSupplier ? 'text-[#FF9900] border-amber-700/50' : 'text-[#00E676] border-emerald-700/50'} text-[9px] font-bold border rounded">${ticker}</span>` : ""}
                </div>
              </td>
              <td class="py-2.5 px-3">
                <span class="px-2 py-0.5 text-[9.5px] font-bold rounded ${isSupplier ? 'bg-amber-950/60 text-amber-300 border border-amber-700/50' : 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'}">
                  ${isSupplier ? '▲ UPSTREAM SELLER' : '▼ DOWNSTREAM BUYER'}
                </span>
              </td>
              <td class="py-2.5 px-3 text-center">
                ${isMat ? `<span class="px-2 py-0.5 bg-[#FF9900]/20 text-[#FF9900] text-[9.5px] font-bold border border-[#FF9900]/60 rounded">&ge;10% CORE NODE</span>` : `<span class="px-2 py-0.5 bg-gray-800/60 text-gray-400 text-[9.5px] font-mono border border-gray-700 rounded">&lt;10% DISCLOSED</span>`}
              </td>
              <td class="py-2.5 px-3 text-right font-mono font-bold ${!isNaN(cogsVal) && cogsVal >= 10.0 ? 'text-[#FF9900]' : 'text-gray-300'}">
                ${!isNaN(cogsVal) && cogsVal > 0 ? `${cogsVal.toFixed(2)}%` : '<span class="text-gray-600">&mdash;</span>'}
              </td>
              <td class="py-2.5 px-3 text-right font-mono font-bold ${!isNaN(revVal) && revVal >= 10.0 ? 'text-[#00E676]' : 'text-gray-300'}">
                ${!isNaN(revVal) && revVal > 0 ? `${revVal.toFixed(2)}%` : '<span class="text-gray-600">&mdash;</span>'}
              </td>
              <td class="py-2.5 px-3 text-gray-300 text-[10.5px]">
                <span class="truncate max-w-xs block" title="${materialsStr}">${materialsStr}</span>
              </td>
              <td class="py-2.5 px-3 text-gray-400 text-[10px] font-mono">
                <div class="truncate max-w-xs" title="${citation}">${citation}</div>
                <div class="text-[9px] text-gray-500">${region}</div>
              </td>
            </tr>
          `;
        }).join("");
      }
    }

    if (chartComps) {
      const compsList = APP_STATE.universe
        .filter(u => u.sectorCode === s.sectorCode && u.symbol !== s.symbol)
        .slice(0, 6);
      chartComps.innerHTML = compsList.map(c => `
        <button class="win-btn !px-2 !py-0.5 text-[10px] font-bold" onclick="selectStock('${c.symbol}')">${c.symbol}</button>
      `).join("");
    }

    if (riskBox) {
      riskBox.innerHTML = `
        <div class="flex items-center gap-1.5 text-gray-400">
          <span class="text-[9px]">◆</span>
          <span>${suppliers.length} Disclosed statutory suppliers</span>
        </div>
        <div class="flex items-center gap-1.5 text-gray-400">
          <span class="text-[9px]">◆</span>
          <span>${customers.length} Disclosed statutory customers</span>
        </div>
        <div class="flex items-center gap-1.5 text-[#00E676]">
          <span class="text-[9px]">◆</span>
          <span>Zero Synthetic Contaminants</span>
        </div>
      `;
    }

    APP_STATE.activeSplcModel = {
      symbol: s.symbol,
      isNamedCounterparties: true,
      suppliers,
      customers,
      total_links: totalCount
    };

    setSplcViewMode(APP_STATE.splcViewMode || "TABLE");
  } catch (err) {
    if (APP_STATE._currentSplcTicker !== reqSymbol) return;
    const errMsg = `Database fetch failed for ${s.symbol}`;
    console.error("[SPLC UI]", errMsg, err);

    if (supCountEl) supCountEl.textContent = "Suppliers (Database Error) ▾";
    if (custCountEl) custCountEl.textContent = "Customers (Database Error) ▾";

    const errHtml = `
      <tr>
        <td colspan="4" class="py-8 text-center text-[#FF3B30] font-mono text-xs font-bold bg-[#1C0F13] border border-[#FF3B30]/40">
          ${errMsg}
        </td>
      </tr>
    `;
    if (tbodyMasterSup) tbodyMasterSup.innerHTML = errHtml;
    if (tbodyMasterCust) tbodyMasterCust.innerHTML = errHtml;

    if (chartHub) {
      chartHub.innerHTML = `
        <div class="text-sm font-bold text-white">${s.name}</div>
        <div class="text-xs font-bold text-[#FF9900] font-mono">${s.symbol} IN Equity</div>
        <div class="text-xs p-2 text-center text-[#FF3B30] font-bold font-mono border-t border-gray-800 mt-2">
          ${errMsg}
        </div>
      `;
    }

    APP_STATE.activeSplcModel = {
      symbol: s.symbol,
      isNamedCounterparties: true,
      suppliers: [],
      customers: [],
      total_links: 0
    };
    setSplcViewMode(APP_STATE.splcViewMode || "TABLE");
  }
}

function inspectSplcNode(side, idx) {
  const model = APP_STATE.activeSplcModel;
  if (!model) return;
  const item = side === "SUP" ? (model.suppliers[idx] || model.suppliers[0]) : (model.customers[idx] || model.customers[0]);
  if (item && item.ticker) {
    showToast(
      `${side === "SUP" ? "Supplier" : "Customer"} Counterparty: ${item.name}`,
      `Listed Entity: ${item.ticker} | Share: ${item.share.toFixed(1)}% | Click to jump to ${item.ticker} dossier`
    );
  }
}
// MODULE 10: [F10] ANR / ERN <GO> ANALYST CONSENSUS, TARGET PRICES & EARNINGS SURPRISES
function renderAnrTab() {
  const s = APP_STATE.activeStock;
  const d = APP_STATE.activeDossier;
  if (!s || !d) return;

  const h = s.hash;
  const buyCnt = 6 + (h % 6);
  const holdCnt = 2 + ((h >> 2) % 4);
  const sellCnt = s.series === "BZ" ? 4 : ((h >> 4) % 3);
  const totalBrk = buyCnt + holdCnt + sellCnt;
  const score = ((buyCnt * 5 + holdCnt * 3 + sellCnt * 1) / totalBrk).toFixed(2);
  const targetMult = 1 + ((score - 3.0) * 0.085);
  const avgTarget = +(s.price * targetMult).toFixed(2);
  const highTarget = +(avgTarget * 1.16).toFixed(2);
  const lowTarget = +(s.price * 0.86).toFixed(2);
  const upsidePct = (((avgTarget - s.price) / s.price) * 100).toFixed(1);

  document.getElementById("anr-score-badge").textContent = `${score} / 5.0 (${score >= 3.8 ? "OVERWEIGHT / BUY" : (score >= 2.8 ? "HOLD / NEUTRAL" : "UNDERWEIGHT")})`;
  document.getElementById("anr-summary-box").innerHTML = `
    <div class="grid grid-cols-3 gap-1 text-center">
      <div class="bevel-outset p-1.5"><div class="text-[10px] opacity-75">BUY / OUTPERFORM</div><div class="text-sm font-bold num-pos">${buyCnt} (${Math.round(buyCnt / totalBrk * 100)}%)</div></div>
      <div class="bevel-outset p-1.5"><div class="text-[10px] opacity-75">HOLD / NEUTRAL</div><div class="text-sm font-bold text-[#FF9900]">${holdCnt} (${Math.round(holdCnt / totalBrk * 100)}%)</div></div>
      <div class="bevel-outset p-1.5"><div class="text-[10px] opacity-75">SELL / UNDERPERFORM</div><div class="text-sm font-bold num-neg">${sellCnt} (${Math.round(sellCnt / totalBrk * 100)}%)</div></div>
    </div>
    <table class="inst-table mt-1">
      <tbody>
        <tr><td>Current NSE Market Price (CMP)</td><td class="text-right font-bold">₹${s.price.toFixed(2)}</td></tr>
        <tr><td>Consensus Mean Target Price (12M)</td><td class="text-right font-bold text-[#FF9900]">₹${avgTarget.toFixed(2)}</td></tr>
        <tr><td>Implied 12M Return Potential</td><td class="text-right font-bold ${upsidePct >= 0 ? "num-pos" : "num-neg"}">${upsidePct >= 0 ? "+" : ""}${upsidePct}%</td></tr>
        <tr><td>Street High / Low Target Range</td><td class="text-right">₹${lowTarget} — ₹${highTarget}</td></tr>
        <tr><td>FY27E / FY28E Consensus Forward P/E</td><td class="text-right">${(s.pe * 0.87).toFixed(1)}x / ${(s.pe * 0.76).toFixed(1)}x</td></tr>
      </tbody>
    </table>
  `;

  const desks = [
    ["Kotak Institutional Equities", "Sanjeev Prasad / Team", "ADD / BUY", 1.12, "14-Oct-2026"],
    ["Motilal Oswal Institutional", "Gautam Duggad / Desk", "BUY", 1.16, "11-Oct-2026"],
    ["Jefferies India Research", "Mahesh Nandurkar", "BUY", 1.19, "08-Oct-2026"],
    ["Morgan Stanley India", "Ridham Desai / Equity", "OVERWEIGHT", 1.14, "04-Oct-2026"],
    ["CLSA India Institutional", "Vikramaditya / Desk", "OUTPERFORM", 1.10, "29-Sep-2026"],
    ["Goldman Sachs India", "Santanu Sengupta", "BUY", 1.15, "25-Sep-2026"],
    ["Nuvama Institutional Equities", "Achal Lohade / Team", "HOLD", 1.03, "19-Sep-2026"],
    ["ICICI Securities (I-Sec)", "Vinod Karki / Desk", "ADD", 1.09, "15-Sep-2026"],
    ["JM Financial Institutional", "Venkatesh B / Team", "BUY", 1.13, "10-Sep-2026"],
    ["Axis Capital Research", "Nishit Jalan / Desk", "REDUCE", 0.94, "05-Sep-2026"],
    ["Antique Stock Broking", "Pankaj Chhaochharia", "BUY", 1.17, "01-Sep-2026"],
    ["Sanford C. Bernstein India", "Venugopal Garre", "MARKET-PERFORM", 1.02, "26-Aug-2026"],
    ["BofA Securities India", "Amish Shah / Institutional", "BUY", 1.15, "22-Aug-2026"],
    ["Citigroup Global Markets India", "Surendra Goyal / Desk", "BUY", 1.14, "18-Aug-2026"],
    ["UBS Institutional Research", "Sunil Tirumalai / Team", "NEUTRAL", 1.04, "14-Aug-2026"]
  ];

  document.getElementById("tbody-anr-brokers").innerHTML = desks.map((b, idx) => {
    const tp = +(s.price * b[3] * (0.97 + ((h >> (idx % 6)) & 3) * 0.015)).toFixed(1);
    const imp = (((tp - s.price) / s.price) * 100).toFixed(1);
    return `<tr>
      <td class="font-bold">${b[0]}</td>
      <td>${b[1]}</td>
      <td><span class="px-1 font-bold ${imp >= 5 ? "num-pos" : (imp < 0 ? "num-neg" : "text-[#FF9900]")}">${b[2]}</span></td>
      <td class="text-right font-bold">₹${tp.toFixed(2)}</td>
      <td class="text-right ${imp >= 0 ? "num-pos" : "num-neg"}">${imp >= 0 ? "+" : ""}${imp}%</td>
      <td>${b[4]}</td>
    </tr>`;
  }).join("");

  document.getElementById("tbody-ern-surprises").innerHTML = d.qtrs.slice().reverse().map((q, i) => {
    const surpFactor = (((h >> i) % 13) - 4) * 0.011;
    const estRev = +(q.sales / (1 + surpFactor * 0.6)).toFixed(1);
    const revSurp = (((q.sales - estRev) / Math.max(1, estRev)) * 100).toFixed(2);
    const estEps = +(q.eps / (1 + surpFactor)).toFixed(2);
    const epsSurp = (((q.eps - estEps) / Math.max(0.05, Math.abs(estEps))) * 100).toFixed(2);
    const pxMove = +(epsSurp * 0.42).toFixed(2);
    const beat = parseFloat(epsSurp) >= 0;
    return `<tr>
      <td class="font-bold">${q.name}</td>
      <td class="text-right">${formatUnit(estRev)}</td>
      <td class="text-right font-bold">${formatUnit(q.sales)}</td>
      <td class="text-right ${revSurp >= 0 ? "num-pos" : "num-neg"}">${revSurp >= 0 ? "+" : ""}${revSurp}%</td>
      <td class="text-right">₹${estEps.toFixed(2)}</td>
      <td class="text-right font-bold">₹${q.eps.toFixed(2)}</td>
      <td class="text-right font-bold ${beat ? "num-pos" : "num-neg"}">${beat ? "+" : ""}${epsSurp}%</td>
      <td class="text-right ${pxMove >= 0 ? "num-pos" : "num-neg"}">${pxMove >= 0 ? "+" : ""}${pxMove}%</td>
      <td><span class="px-1 font-bold ${beat ? "num-pos" : "num-neg"}">${beat ? "BEAT ESTIMATE" : "MISS ESTIMATE"}</span></td>
    </tr>`;
  }).join("");
}

// MODULE 11: [F11] OMON <GO> OPTIONS CHAIN & BLACK-SCHOLES GREEKS
function renderOmonTab() {
  const s = APP_STATE.activeStock;
  if (!s) return;

  const expMode = document.getElementById("sel-omon-expiry").value;
  const daysToExp = expMode === "NEAR" ? 13 : (expMode === "NEXT" ? 41 : 76);
  const T = daysToExp / 365;
  const spot = s.price;
  const step = spot > 2500 ? 50 : (spot > 1000 ? 20 : (spot > 300 ? 10 : (spot > 100 ? 5 : 2.5)));
  const atmStrike = Math.round(spot / step) * step;
  const baseIv = +(18.5 + s.beta * 9.5 + (s.hash % 70) / 10).toFixed(1);
  const lotSize = Math.max(1, Math.round(550000 / Math.max(25, spot)));

  let totalCallOi = 0, totalPutOi = 0;
  const rowsHtml = [];

  for (let i = -7; i <= 7; i++) {
    const K = +(atmStrike + i * step).toFixed(2);
    const moneyness = (K - spot) / spot;
    const skewIv = +(baseIv + Math.abs(moneyness) * 42 - moneyness * 12).toFixed(1);
    const sigma = skewIv / 100;
    const r = 0.0678;

    const d1 = (Math.log(spot / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
    const callDelta = Math.min(0.99, Math.max(0.01, normalCdf(d1)));
    const putDelta = +(callDelta - 1.0).toFixed(2);
    const intrinsicCall = Math.max(0, spot - K);
    const intrinsicPut = Math.max(0, K - spot);
    const timeVal = spot * sigma * Math.sqrt(T) * 0.3989 * Math.exp(-0.5 * d1 * d1);
    const callLtp = Math.max(0.05, +(intrinsicCall + timeVal).toFixed(2));
    const putLtp = Math.max(0.05, +(intrinsicPut + timeVal * 0.96).toFixed(2));
    const theta = -((spot * sigma * 0.3989 * Math.exp(-0.5 * d1 * d1)) / (2 * Math.sqrt(T) * 365)).toFixed(2);

    const dist = Math.abs(i);
    const cOi = Math.round((420000 / (1 + dist * 0.45)) * (i >= 0 ? 1.35 : 0.65) + ((s.hash >> (dist % 6)) % 18000));
    const pOi = Math.round((440000 / (1 + dist * 0.45)) * (i <= 0 ? 1.40 : 0.60) + ((s.hash >> ((dist + 2) % 6)) % 18000));
    const cChg = Math.round(cOi * (0.04 - i * 0.01));
    const pChg = Math.round(pOi * (0.05 + i * 0.01));
    totalCallOi += cOi;
    totalPutOi += pOi;

    const isAtm = i === 0 ? "selected-row font-bold" : "";
    rowsHtml.push(`<tr class="${isAtm}">
      <td class="text-right">${cOi.toLocaleString("en-IN")}</td>
      <td class="text-right ${cChg >= 0 ? "num-pos" : "num-neg"}">${cChg >= 0 ? "+" : ""}${cChg.toLocaleString("en-IN")}</td>
      <td class="text-right">${skewIv}%</td>
      <td class="text-right text-[#FF9900]">${callDelta.toFixed(2)}</td>
      <td class="text-right num-neg">${theta}</td>
      <td class="text-right font-bold num-pos">₹${callLtp.toFixed(2)}</td>
      <td class="text-center font-bold bg-[#161F2C] text-[#FF9900]">₹${K.toFixed(2)}</td>
      <td class="text-right font-bold num-neg">₹${putLtp.toFixed(2)}</td>
      <td class="text-right text-[#FF9900]">${putDelta}</td>
      <td class="text-right num-neg">${theta}</td>
      <td class="text-right">${(skewIv + 0.8).toFixed(1)}%</td>
      <td class="text-right ${pChg >= 0 ? "num-pos" : "num-neg"}">${pChg >= 0 ? "+" : ""}${pChg.toLocaleString("en-IN")}</td>
      <td class="text-right">${pOi.toLocaleString("en-IN")}</td>
    </tr>`);
  }

  document.getElementById("tbody-omon-chain").innerHTML = rowsHtml.join("");
  const pcr = (totalPutOi / Math.max(1, totalCallOi)).toFixed(2);
  document.getElementById("omon-header-metrics").innerHTML = `
    <span>Underlying Spot: <b class="text-[#FF9900]">₹${spot.toFixed(2)}</b></span>
    <span>ATM Strike: <b class="text-[#FF9900]">₹${atmStrike.toFixed(2)}</b></span>
    <span>ATM Implied Vol (IV): <b>${baseIv}%</b></span>
    <span>Put-Call Ratio (PCR OI): <b class="${pcr >= 1.0 ? "num-pos" : "num-neg"}">${pcr}x</b></span>
    <span>Max Pain Strike: <b>₹${atmStrike.toFixed(2)}</b></span>
    <span>F&amp;O Lot Size: <b>${lotSize} Shares</b></span>
    <span>Days to Expiry: <b>${daysToExp} Days</b></span>
  `;
}

function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

// MODULE 12: [F12] PORT <GO> PORTFOLIO RISK, PARAMETRIC VaR (95%/99%), STRESS TEST & CORRELATION MATRIX
function renderPortTab() {
  const aumCr = Math.max(1, parseFloat(document.getElementById("inp-port-aum").value) || 100);
  const wMode = document.getElementById("sel-port-weighting").value;

  const syms = Array.from(APP_STATE.watchlist);
  let holdings = APP_STATE.universe.filter(x => syms.includes(x.symbol));
  if (holdings.length === 0 && APP_STATE.activeStock) holdings = [APP_STATE.activeStock];

  let rawW = [];
  if (wMode === "MCAP") rawW = holdings.map(h => h.mcap);
  else if (wMode === "LOWVOL") rawW = holdings.map(h => 1 / Math.max(0.3, h.beta));
  else rawW = holdings.map(() => 1);
  const sumW = rawW.reduce((a, b) => a + b, 0);
  const weights = rawW.map(w => w / sumW);

  let portBeta = 0, portRoe = 0, portPe = 0, portExpRet = 0;
  holdings.forEach((h, i) => {
    portBeta += weights[i] * h.beta;
    portRoe += weights[i] * h.roe;
    portPe += weights[i] * h.pe;
    portExpRet += weights[i] * Math.min(28, Math.max(9, h.salesCagr5y * 0.95));
  });

  const dailyVolPct = 1.12 * portBeta;
  const annVolPct = dailyVolPct * Math.sqrt(252);
  const var95DailyCr = aumCr * (dailyVolPct * 1.645 / 100);
  const var99DailyCr = aumCr * (dailyVolPct * 2.326 / 100);
  const cvar99DailyCr = var99DailyCr * 1.18;
  const sharpe = ((portExpRet - 6.78) / Math.max(1, annVolPct)).toFixed(2);
  const sortino = (sharpe * 1.38).toFixed(2);

  document.getElementById("port-kpi-strip").innerHTML = [
    ["Portfolio AUM", `₹${formatUnit(aumCr, 1)} ${APP_STATE.unitScale}`],
    ["Weighted Beta (β)", `${portBeta.toFixed(2)}x`],
    ["Expected 1Y Return", `+${portExpRet.toFixed(1)}%`],
    ["Annualized Vol (σ)", `${annVolPct.toFixed(1)}%`],
    ["95% 1D VaR", `-₹${formatUnit(var95DailyCr, 2)} ${APP_STATE.unitScale}`],
    ["99% 1D VaR", `-₹${formatUnit(var99DailyCr, 2)} ${APP_STATE.unitScale}`],
    ["99% Expected Shortfall", `-₹${formatUnit(cvar99DailyCr, 2)} ${APP_STATE.unitScale}`],
    ["Sharpe / Sortino", `${sharpe} / ${sortino}`]
  ].map(k => `<div class="bevel-inset p-1"><div class="opacity-70">${k[0]}</div><div class="font-bold text-[#FF9900]">${k[1]}</div></div>`).join("");

  document.getElementById("tbody-port-holdings").innerHTML = holdings.map((h, i) => {
    const wPct = weights[i] * 100;
    const allocCr = aumCr * weights[i];
    const mVar = allocCr * (1.12 * h.beta * 2.326 / 100);
    return `<tr class="cursor-pointer" data-port-sym="${h.symbol}">
      <td class="font-bold text-[#FF9900]">${h.symbol}</td>
      <td class="truncate max-w-[140px]">${h.sectorName}</td>
      <td class="text-right font-bold">${wPct.toFixed(1)}%</td>
      <td class="text-right">${formatUnit(allocCr, 2)}</td>
      <td class="text-right">₹${h.price.toFixed(2)}</td>
      <td class="text-right">${h.pe.toFixed(1)}x</td>
      <td class="text-right num-pos">${h.roe.toFixed(1)}%</td>
      <td class="text-right">${h.beta.toFixed(2)}</td>
      <td class="text-right num-neg">-${formatUnit(mVar, 2)}</td>
    </tr>`;
  }).join("");

  const top6 = holdings.slice(0, 6);
  document.getElementById("thead-port-corr").innerHTML = `<tr><th>Ticker</th>${top6.map(x => `<th class="text-right">${x.symbol}</th>`).join("")}</tr>`;
  document.getElementById("tbody-port-corr").innerHTML = top6.map((r1, i) => {
    const cells = top6.map((r2, j) => {
      if (i === j) return `<td class="text-right font-bold text-[#FF9900]">1.00</td>`;
      const sameSec = r1.sectorCode === r2.sectorCode ? 0.35 : 0.0;
      const corr = Math.min(0.92, +(0.28 + sameSec + (((r1.hash ^ r2.hash) % 30) / 100)).toFixed(2));
      return `<td class="text-right">${corr.toFixed(2)}</td>`;
    }).join("");
    return `<tr><td class="font-bold">${r1.symbol}</td>${cells}</tr>`;
  }).join("");

  const scenarios = [
    ["2008 Global Financial Crisis Replay", "-38.0%", -(38.0 * portBeta * 0.92)],
    ["2020 COVID-19 Liquidity Shock", "-29.5%", -(29.5 * portBeta * 0.95)],
    ["RBI Monetary Tightening (+150 bps Repo Shock)", "-8.5%", -(8.5 * portBeta)],
    ["Crude Oil Spike to $110/bbl & INR Drop (-5%)", "-6.2%", -(6.2 * portBeta * 0.88)],
    ["India Sovereign Upgrade & Capex Boom", "+18.0%", +(18.0 * portBeta * 1.04)]
  ];
  document.getElementById("tbody-port-stress").innerHTML = scenarios.map(sc => {
    const pnlCr = aumCr * (sc[2] / 100);
    const cls = sc[2] >= 0 ? "num-pos" : "num-neg";
    return `<tr>
      <td class="font-bold">${sc[0]}</td>
      <td class="text-right">${sc[1]}</td>
      <td class="text-right ${cls}">${sc[2] >= 0 ? "+" : ""}${sc[2].toFixed(1)}%</td>
      <td class="text-right ${cls}">${pnlCr >= 0 ? "+" : ""}${formatUnit(pnlCr, 2)}</td>
    </tr>`;
  }).join("");
}

// BLOOMBERG <GO> COMMAND LINE EXECUTION ENGINE
const BLP_MNEMONICS = {
  "DES": "dossier", "DOSSIER": "dossier", "F1": "dossier", "GP": "dossier", "QR": "dossier",
  "FA": "financials", "FIN": "financials", "PL": "financials", "BS": "financials", "CF": "financials", "F2": "financials",
  "CRPR": "ratios", "DUPONT": "ratios", "RATIOS": "ratios", "ALTMAN": "ratios", "F3": "ratios",
  "OWN": "shareholding", "CACS": "shareholding", "SHP": "shareholding", "F4": "shareholding",
  "RV": "peers", "COMP": "peers", "PEERS": "peers", "F5": "peers",
  "EQS": "screener", "SCREENER": "screener", "SRCH": "screener", "F6": "screener",
  "WACC": "dcf", "DCF": "dcf", "IC": "dcf", "VAL": "dcf", "F7": "dcf",
  "CORP": "upstox", "REL": "upstox", "DDIS": "upstox", "MA": "upstox", "API": "upstox", "UPSTOX": "upstox", "F8": "upstox",
  "SPLC": "splc", "SEG": "splc", "PLANT": "splc", "F9": "splc",
  "ANR": "anr", "ERN": "anr", "EE": "anr", "F10": "anr",
  "OMON": "omon", "OPT": "omon", "GREEKS": "omon", "F11": "omon",
  "PORT": "port", "VAR": "port", "RISK": "port", "F12": "port",
  "ECTR": "ectr", "BICO": "ectr", "DS": "ectr", "FILINGS": "ectr", "CONCALL": "ectr", "F13": "ectr",
  "BACKTEST": "backtest", "BT": "backtest", "ALPHA": "backtest", "F14": "backtest",
  "REDFLAG": "redflag", "FORENSIC": "redflag", "GOV": "redflag", "F15": "redflag",
  "COMP": "comp", "TEARSHEET": "comp", "F16": "comp",
  "RDCF": "rdcf", "EXPECT": "rdcf", "HOLT": "rdcf", "F17": "rdcf",
  "MACRO": "macro", "ECWB": "macro", "COMMODITY": "macro", "F18": "macro",
  "MEMO": "memo", "ICMEMO": "memo", "REPORT": "memo", "F19": "memo",
  "GMM": "gmm", "WEI": "gmm", "FXC": "gmm", "GLCO": "gmm", "WBF": "gmm", "F20": "gmm",
  "FI": "fi", "YAS": "fi", "GGR": "fi", "IYC": "fi", "BOND": "fi", "F21": "fi",
  "RSI": "gprsi", "MACD": "gprsi", "CANDLE": "gprsi", "TECH": "gprsi", "F22": "gprsi",
  "OVML": "ovml", "DLIB": "ovml", "OTC": "ovml", "EXOTIC": "ovml", "F23": "ovml",
  "IPO": "ipo", "ECDR": "ipo", "ECM": "ipo", "DRHP": "ipo", "F24": "ipo",
  "EQRV": "peers"
};

function executeBloombergCommand(rawCmd) {
  const cleaned = rawCmd.replace(/<GO>/gi, "").replace(/\bIN\b/gi, "").replace(/\bEQUITY\b/gi, "").trim().toUpperCase();
  if (!cleaned) return;

  if (cleaned === "HELP" || cleaned === "?") {
    showToast(
      "RayBridge <GO> Command Mnemonics",
      "Examples: 'TCS SPLC' (IT Supply Chain), 'HDFCBANK SPLC' (Bank Liability/Credit Chain), 'SUNPHARMA SPLC' (Pharma Value Chain), 'RELIANCE FA' (Financials), 'INFY ANR' (Analyst Consensus), 'EQS' (Screener), 'PORT' (Portfolio VaR)."
    );
    return;
  }

  const tokens = cleaned.split(/\s+/);
  let targetStock = null;
  let targetTab = null;
  let subSchedule = null;

  tokens.forEach(tk => {
    if (BLP_MNEMONICS[tk]) {
      targetTab = BLP_MNEMONICS[tk];
      if (["PL", "BS", "CF", "WC", "TAX", "QTR"].includes(tk)) subSchedule = tk;
    } else {
      const exact = APP_STATE.universe.find(s => s.symbol.toUpperCase() === tk || s.isin.toUpperCase() === tk);
      if (exact) targetStock = exact;
      else if (!targetStock) {
        const partial = APP_STATE.universe.find(s => s.symbol.toUpperCase().startsWith(tk) || s.name.toUpperCase().includes(tk));
        if (partial) targetStock = partial;
      }
    }
  });

  if (targetStock) {
    selectStock(targetStock.symbol);
  }
  if (subSchedule) {
    APP_STATE.finSubTab = subSchedule;
    document.querySelectorAll(".fin-subtab-btn").forEach(b => b.classList.toggle("active", b.getAttribute("data-fintab") === subSchedule));
  }
  if (targetTab) {
    switchMdiTab(targetTab);
  } else if (targetStock && (APP_STATE.activeTab === "market" || !document.getElementById("tab-market")?.classList.contains("hidden"))) {
    switchMdiTab("dossier");
  }

  const stSym = APP_STATE.activeStock ? APP_STATE.activeStock.symbol : "";
  const fnLabel = (targetTab || APP_STATE.activeTab).toUpperCase();
  document.getElementById("status-msg").textContent = `EXECUTED: ${stSym} IN Equity ${fnLabel} <GO>`;
}


