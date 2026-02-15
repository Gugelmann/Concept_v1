/**
 * Simulated data for the embedded lending demo.
 * All data fields derived from TMS + ERP field mappings.
 */
import { calculateFinancingDetails } from "../utils/feeCalculations";

/* ───────── BUYERS (Debtors) ───────── */
import walmartLogo from "../assets/walmart_logo.jpg";
import amazonLogo from "../assets/amazon_logo.jpg";
import targetLogo from "../assets/target_logo.jpg";
import costcoLogo from "../assets/Costco.jpg";

export const buyers = [
  { id: "BUY-001", name: "Walmart", creditRating: "AA", creditLimit: 2000000, logo: "W", logoUrl: walmartLogo },
  { id: "BUY-002", name: "Amazon", creditRating: "AA+", creditLimit: 1500000, logo: "A", logoUrl: amazonLogo },
  { id: "BUY-003", name: "Target", creditRating: "A", creditLimit: 800000, logo: "T", logoUrl: targetLogo },
  { id: "BUY-004", name: "Costco", creditRating: "A-", creditLimit: 700000, logo: "C", logoUrl: costcoLogo },
];

/* ───────── CARRIERS ───────── */
export const carriers = [
  { id: "CAR-01", name: "XPO Logistics", scac: "XPOL", onTimeRate: 0.94, mode: "LTL" },
  { id: "CAR-02", name: "J.B. Hunt", scac: "JBHT", onTimeRate: 0.91, mode: "FTL" },
  { id: "CAR-03", name: "FedEx Freight", scac: "FXFE", onTimeRate: 0.96, mode: "LTL" },
  { id: "CAR-04", name: "Maersk Line", scac: "MAEU", onTimeRate: 0.88, mode: "Ocean" },
];

/* ───────── SUPPLIER (the user's 3PL company) ───────── */
export const supplier = {
  id: "SUP-3PL-001",
  name: "Atlas Freight Solutions",
  kycStatus: "verified",      // verified | pending | flagged
  sanctionStatus: "cleared",   // cleared | review | blocked
  totalHeadroom: 2000000,
};

/* ───────── LENDER SETTINGS ───────── */
export const defaultLenderSettings = {
  advanceRate: 0.90,       // 90% of invoice value
  discountFee: 0.0125,     // 1.25% per 30 days
  maxExposure: 2000000,
  concentrationLimit: 0.40, // max 40% per buyer
};

/* ───────── LINE ITEMS CATALOG ───────── */
const lineItems = [
  { sku: "ELEC-TV-55", description: '55" 4K Smart TV', unitPrice: 499.99, uom: "EA" },
  { sku: "ELEC-LAP-14", description: '14" Laptop Pro', unitPrice: 1299.99, uom: "EA" },
  { sku: "AUTO-BAT-LI", description: "Lithium Battery Pack", unitPrice: 8500.00, uom: "EA" },
  { sku: "IND-SOL-PNL", description: "Solar Panel Module", unitPrice: 320.00, uom: "EA" },
  { sku: "FOOD-ORG-GR", description: "Organic Grain (25kg)", unitPrice: 42.50, uom: "BAG" },
  { sku: "PHAR-VAC-01", description: "Cold-Chain Vaccine Kit", unitPrice: 175.00, uom: "KIT" },
  { sku: "TEXT-COT-BL", description: "Cotton Fabric Roll", unitPrice: 89.00, uom: "ROLL" },
  { sku: "MACH-CNC-PT", description: "CNC Machine Parts", unitPrice: 2450.00, uom: "SET" },
];

/* ───────── GPS ROUTE COORDS (simplified) ───────── */
const routes = {
  "LA-CHI": { origin: "Los Angeles, CA", destination: "Chicago, IL", points: [
    { lat: 34.05, lng: -118.24 }, { lat: 35.37, lng: -114.63 }, { lat: 36.17, lng: -111.58 },
    { lat: 38.58, lng: -109.55 }, { lat: 39.74, lng: -104.99 }, { lat: 41.88, lng: -87.63 },
  ]},
  "HOU-ATL": { origin: "Houston, TX", destination: "Atlanta, GA", points: [
    { lat: 29.76, lng: -95.37 }, { lat: 30.46, lng: -91.19 }, { lat: 31.31, lng: -89.29 },
    { lat: 32.30, lng: -86.90 }, { lat: 33.75, lng: -84.39 },
  ]},
  "SEA-DEN": { origin: "Seattle, WA", destination: "Denver, CO", points: [
    { lat: 47.61, lng: -122.33 }, { lat: 46.60, lng: -120.51 }, { lat: 45.52, lng: -117.83 },
    { lat: 43.61, lng: -112.45 }, { lat: 39.74, lng: -104.99 },
  ]},
  "NY-MIA": { origin: "New York, NY", destination: "Miami, FL", points: [
    { lat: 40.71, lng: -74.01 }, { lat: 39.29, lng: -76.61 }, { lat: 36.85, lng: -75.98 },
    { lat: 33.84, lng: -78.78 }, { lat: 28.54, lng: -81.38 }, { lat: 25.76, lng: -80.19 },
  ]},
};

const routeKeys = Object.keys(routes);

/* ───────── NORMAL DISTRIBUTION (Box-Muller) ───────── */
function randomNormal(mean, stdDev, min, max) {
  let u, v, s;
  do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
  const z = u * Math.sqrt(-2 * Math.log(s) / s);
  return Math.round(Math.max(min, Math.min(max, mean + z * stdDev)));
}

/* ───────── GENERATE INVOICES ───────── */
function generateInvoices() {
  const statuses = ["pending", "financed", "settled"];
  const shipmentStatuses = ["at_warehouse", "in_transit", "delivered"];
  const incoterms = ["FOB Origin", "CIF", "DAP", "DDP", "FCA"];
  const currencies = ["USD", "USD", "USD", "USD", "USD"];

  const invoices = [];
  const now = new Date();

  for (let i = 0; i < 20; i++) {
    const buyer = buyers[i % buyers.length];
    const carrier = carriers[i % carriers.length];
    const routeKey = routeKeys[i % routeKeys.length];
    const route = routes[routeKey];
    const items = [lineItems[i % lineItems.length], lineItems[(i + 3) % lineItems.length]];

    // Distribute statuses: mostly pending for demo
    let status, shipmentStatus, podStatus;
    if (i < 10) {
      status = "pending";
      shipmentStatus = i < 2 ? "at_warehouse" : (i < 8 ? "in_transit" : "delivered");
      podStatus = shipmentStatus === "delivered";
    } else if (i < 16) {
      status = "financed";
      shipmentStatus = i < 13 ? "in_transit" : "delivered";
      podStatus = shipmentStatus === "delivered";
    } else {
      status = "settled";
      shipmentStatus = "delivered";
      podStatus = true;
    }

    const qty1 = Math.floor(Math.random() * 60) + 10;
    const qty2 = Math.floor(Math.random() * 30) + 5;
    const goodsValue = items[0].unitPrice * qty1 + items[1].unitPrice * qty2;
    const freightCost = Math.round(goodsValue * (0.03 + Math.random() * 0.04) * 100) / 100;
    const totalValue = Math.round((goodsValue + freightCost) * 100) / 100;

    // Generate tenor from normal distribution, then derive all dates backwards
    // so that dueDate lands termDays in the future for pending/financed invoices
    const termDays = randomNormal(45, 6, 30, 60);
    const term = `Net ${termDays}`;

    let dueDate, shipDate, invoiceDate, poDate;
    if (status === "settled") {
      // Settled: due date was in the past, already paid
      dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() - (5 + Math.floor(Math.random() * 20)));
    } else if (status === "financed") {
      // Financed: due date still ahead but closer than pending
      dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + Math.floor(termDays * 0.5) + Math.floor(Math.random() * 10));
    } else {
      // Pending: due date = now + termDays (full tenor remaining)
      dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + termDays);
    }
    // Work backwards from dueDate
    shipDate = new Date(dueDate);
    shipDate.setDate(shipDate.getDate() - termDays);
    invoiceDate = new Date(shipDate);
    invoiceDate.setDate(invoiceDate.getDate() + 2);
    poDate = new Date(shipDate);
    poDate.setDate(poDate.getDate() - (5 + Math.floor(Math.random() * 5)));

    // GPS progress along route
    const routeProgress = shipmentStatus === "at_warehouse" ? 0
      : shipmentStatus === "in_transit" ? 0.3 + Math.random() * 0.5
      : 1.0;
    const pointIndex = Math.min(
      Math.floor(routeProgress * (route.points.length - 1)),
      route.points.length - 1
    );

    const eta = new Date(shipDate);
    eta.setDate(eta.getDate() + Math.floor(3 + Math.random() * 7));

    invoices.push({
      id: `INV-${String(1000 + i).padStart(4, "0")}`,
      poNumber: `PO-${String(5000 + i).padStart(4, "0")}`,
      shipmentId: `SHP-${String(8000 + i).padStart(4, "0")}`,
      bolNumber: `BOL-${String(3000 + i).padStart(4, "0")}`,
      trackingNumber: `TRK-${String(7000 + i).padStart(6, "0")}`,
      deliveryNumber: `DEL-${String(2000 + i).padStart(4, "0")}`,

      // Parties
      buyerId: buyer.id,
      buyerName: buyer.name,
      supplierId: supplier.id,
      supplierName: supplier.name,
      carrierId: carrier.id,
      carrierName: carrier.name,
      carrierScac: carrier.scac,

      // Financials
      lineItems: items.map((item, idx) => ({
        ...item,
        qty: idx === 0 ? qty1 : qty2,
        total: Math.round(item.unitPrice * (idx === 0 ? qty1 : qty2) * 100) / 100,
      })),
      goodsValue: Math.round(goodsValue * 100) / 100,
      freightCost,
      totalValue,
      currency: currencies[i % currencies.length],

      // Terms
      paymentTerms: term,
      termDays,
      incoterms: incoterms[i % incoterms.length],

      // Dates
      poDate: poDate.toISOString().split("T")[0],
      shipDate: shipDate.toISOString().split("T")[0],
      invoiceDate: invoiceDate.toISOString().split("T")[0],
      dueDate: dueDate.toISOString().split("T")[0],
      eta: eta.toISOString().split("T")[0],

      // Status
      status,             // pending | financed | settled
      shipmentStatus,     // at_warehouse | in_transit | delivered
      podStatus,          // true | false
      buyerApproved: status === "financed" || status === "settled",
      matchType: shipmentStatus === "delivered"
        ? "3-Way Match (PO + INV + GRN)"
        : "2-Way Match (PO + INV)",
      collateralStatus: shipmentStatus === "at_warehouse"
        ? "3PL Controlled / Lien Active"
        : shipmentStatus === "in_transit"
          ? "In Transit / 3PL Custody"
          : "Released to Buyer",
      paymentTrigger: shipmentStatus !== "delivered"
        ? "Payment Required for Cargo Release"
        : "Standard Net Terms",
      bolStatus: Math.random() < 0.8 ? "clean" : "claused",
      bolDigitalCopy: Math.random() < 0.9,
      thirdPartyControl: {
        controllingParty: carrier.name,
        warehouseLocation: route.destination,
        holdConfirmation: shipmentStatus === "at_warehouse" || shipmentStatus === "in_transit",
        holdStatement: `${carrier.name} confirms possession of cargo. Will release to ${buyer.name} upon confirmation of payment.`,
      },
      customsCleared: shipmentStatus === "in_transit" || shipmentStatus === "delivered",
      dutiesPaid: (incoterms[i % incoterms.length] === "DDP")
        ? (shipmentStatus === "in_transit" || shipmentStatus === "delivered")
        : shipmentStatus !== "at_warehouse",
      demurrageRisk: (() => {
        const r = Math.random();
        if (r < 0.15) return "none";
        if (r < 0.40) return "medium";
        return "low";
      })(),
      freightAuditStatus: shipmentStatus === "delivered" ? "clean" : "pending",
      disputeFlag: false,

      // Logistics
      mode: carrier.mode,
      route: routeKey,
      origin: route.origin,
      destination: route.destination,
      currentLocation: route.points[pointIndex],
      routePoints: route.points,
      routeProgress,
      proximityScore: Math.round(routeProgress * 100),

      // Lender fields
      advanceAmount: null,
      advanceDate: null,
      discountFee: null,
      recourse: i % 3 === 0 ? "non-recourse" : "recourse",
      noaIssued: status === "financed" || status === "settled",

      // Risk
      carrierOnTimeRate: carrier.onTimeRate,
      temperatureSensitive: items.some(it => it.sku.includes("VAC") || it.sku.includes("FOOD")),
      exceptionAlerts: [],
    });
  }

  // Add some financed advance amounts and settled dates
  invoices.forEach((inv) => {
    if (inv.status === "financed" || inv.status === "settled") {
      const fd = calculateFinancingDetails(inv, defaultLenderSettings);
      inv.advanceAmount = fd.advanceAmount;
      inv.discountFee = fd.discountFee;
      inv.advanceDate = inv.shipDate;
    }
    if (inv.status === "settled") {
      const adv = new Date(inv.advanceDate || inv.shipDate);
      adv.setDate(adv.getDate() + inv.termDays - Math.floor(Math.random() * 10));
      inv.settledDate = adv.toISOString().split("T")[0];
      inv.releaseCode = `REL-${inv.id}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    }
  });

  return invoices;
}

export const initialInvoices = generateInvoices();

/* ───────── THREE-TIER RISK SCORING ───────── */
// (1) outrightRisk    — baseline buyer credit risk (floor 42, cap 100)
// (2) withNPI         — after credit insurance from Allianz Trade (+20, cap 98)
// (3) collateralizedRisk — cargo hold-and-release protocol (95-99)

const outrightRatingScores = { "AA+": 75, "AA": 65, "A": 50, "A-": 40 };

export function calculateRiskScore(invoice, buyer) {
  const outrightFactors = [];
  let outrightRaw = 0;

  // — Outright Risk —
  const ratingPts = outrightRatingScores[buyer.creditRating] || 40;
  outrightFactors.push({ label: `Buyer Rating (${buyer.creditRating})`, points: ratingPts, max: 75 });
  outrightRaw += ratingPts;

  if (invoice.carrierOnTimeRate > 0.95) {
    outrightFactors.push({ label: `Carrier On-Time (${(invoice.carrierOnTimeRate * 100).toFixed(0)}%)`, points: 5, max: 5 });
    outrightRaw += 5;
  }

  if (!invoice.disputeFlag) {
    outrightFactors.push({ label: "No Disputes", points: 5, max: 5 });
    outrightRaw += 5;
  }

  if (invoice.temperatureSensitive && invoice.shipmentStatus !== "delivered") {
    outrightFactors.push({ label: "Temp-Sensitive (not delivered)", points: -5, max: 0 });
    outrightRaw -= 5;
  }

  const outrightRisk = Math.min(100, Math.max(42, outrightRaw));

  // — With NPI (Credit Insurance) —
  const npiBonus = 20;
  const withNPI = Math.min(98, outrightRisk + npiBonus);
  const npiFactors = [
    ...outrightFactors,
    { label: "Allianz Trade NPI (~90% coverage)", points: npiBonus, max: 20 },
  ];

  // — Collateralized Risk (Cargo Hold) —
  let collateralizedRaw = 80;
  const collFactors = [{ label: "Base — Physical Collateral Control", points: 80, max: 80 }];

  if (invoice.bolStatus === "clean") {
    collateralizedRaw += 5;
    collFactors.push({ label: "Clean Bill of Lading", points: 5, max: 5 });
  } else if (invoice.bolStatus === "claused") {
    collateralizedRaw -= 10;
    collFactors.push({ label: "Claused BOL", points: -10, max: 0 });
  }

  if (invoice.bolDigitalCopy) {
    collateralizedRaw += 3;
    collFactors.push({ label: "Digital BOL Copy Available", points: 3, max: 3 });
  }

  if (invoice.thirdPartyControl?.holdConfirmation) {
    collateralizedRaw += 5;
    collFactors.push({ label: "3PL Hold Confirmation Active", points: 5, max: 5 });
  }

  if (invoice.customsCleared && invoice.dutiesPaid) {
    collateralizedRaw += 3;
    collFactors.push({ label: "Customs & Duties Cleared", points: 3, max: 3 });
  }

  if (invoice.demurrageRisk === "low" || invoice.demurrageRisk === "none") {
    collateralizedRaw += 2;
    collFactors.push({ label: `Demurrage Risk (${invoice.demurrageRisk})`, points: 2, max: 2 });
  } else if (invoice.demurrageRisk === "medium") {
    collateralizedRaw -= 5;
    collFactors.push({ label: "Demurrage Risk (medium)", points: -5, max: 0 });
  }

  const collateralizedRisk = Math.min(99, Math.max(70, collateralizedRaw));

  return {
    // Primary score (used by existing consumers that read .score)
    score: outrightRisk,
    // Three-tier scores
    outrightRisk,
    withNPI,
    collateralizedRisk,
    // Factor breakdowns per tier
    factors: outrightFactors,
    npiFactors,
    collFactors,
  };
}

/* ───────── AUDIT TRAIL SEED ───────── */
export const initialAuditTrail = [
  { timestamp: "2025-01-15T09:23:00Z", action: "FACILITY_APPROVED", detail: "Atlas Freight Solutions approved for $2M facility", actor: "System" },
  { timestamp: "2025-01-16T11:05:00Z", action: "KYC_CLEARED", detail: "KYC/Sanction check passed for SUP-3PL-001", actor: "Compliance Engine" },
  { timestamp: "2025-01-18T14:30:00Z", action: "BUYER_ONBOARDED", detail: "Walmart (BUY-001) added as approved buyer with $2M limit", actor: "Credit Team" },
  { timestamp: "2025-01-18T14:35:00Z", action: "BUYER_ONBOARDED", detail: "Amazon (BUY-002) added as approved buyer with $1.5M limit", actor: "Credit Team" },
  { timestamp: "2025-01-19T08:10:00Z", action: "BUYER_ONBOARDED", detail: "Target (BUY-003) added as approved buyer with $800K limit", actor: "Credit Team" },
  { timestamp: "2025-01-19T08:15:00Z", action: "BUYER_ONBOARDED", detail: "Costco (BUY-004) added as approved buyer with $700K limit", actor: "Credit Team" },
];
