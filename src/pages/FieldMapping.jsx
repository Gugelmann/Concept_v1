import { useState } from "react";

/* ───────── FIELD MAPPING DATA ───────── */
const fieldData = {
  po: {
    label: "Purchase Order",
    icon: "\uD83D\uDCCB",
    fields: [
      { erp: "PO Number", tms: "Reference / Order Number", lender: "PO Reference (collateral link)", shared: true, lenderUse: "Links financing to underlying trade", lenderFlag: "core" },
      { erp: "Vendor / Shipper ID", tms: "Shipper / Consignor ID", lender: "Seller / Client ID", shared: true, lenderUse: "KYC & credit scoring of shipper", lenderFlag: "core" },
      { erp: "Ship-To Address", tms: "Delivery Location / Consignee", lender: "Buyer / Debtor Location", shared: true, lenderUse: "Buyer creditworthiness & jurisdiction", lenderFlag: "risk" },
      { erp: "Ship-From Address", tms: "Origin / Pickup Location", lender: "\u2014", shared: true, lenderUse: "", lenderFlag: "none" },
      { erp: "Requested Delivery Date", tms: "Required Delivery Date (RDD)", lender: "Expected Settlement Timeline", shared: true, lenderUse: "Predicts when invoice becomes payable", lenderFlag: "risk" },
      { erp: "Line Items (SKU, Qty, UoM)", tms: "Commodity Details (Wt, Vol, Dims)", lender: "Goods Description & Value", shared: false, lenderUse: "Collateral valuation; perishability risk", lenderFlag: "risk" },
      { erp: "Incoterms", tms: "Freight Terms / Payment Resp.", lender: "Risk Transfer Point", shared: true, lenderUse: "Determines when title/risk passes \u2014 critical for advance timing", lenderFlag: "core" },
      { erp: "PO Value / Amount", tms: "\u2014", lender: "Facility / Advance Amount Basis", shared: false, lenderUse: "Maximum advance = discount \u00D7 PO value", lenderFlag: "core" },
      { erp: "Payment Terms (Net 30/60/90)", tms: "\u2014", lender: "Tenor / Maturity Date", shared: false, lenderUse: "Drives discount rate and repayment schedule", lenderFlag: "core" },
      { erp: "Buyer / Purchasing Group", tms: "\u2014", lender: "Debtor / Obligor (credit risk)", shared: false, lenderUse: "Primary credit exposure is on the BUYER", lenderFlag: "core" },
      { erp: "\u2014", tms: "Mode of Transport", lender: "Transit Risk Factor", shared: false, lenderUse: "Ocean = longer tenor; air = faster settlement", lenderFlag: "risk" },
    ],
  },
  invoice: {
    label: "Invoice",
    icon: "\uD83D\uDCB0",
    fields: [
      { erp: "Invoice Number", tms: "Freight Invoice Number", lender: "Factored Invoice ID", shared: false, lenderUse: "The asset being purchased/financed", lenderFlag: "core" },
      { erp: "PO Number (Ref)", tms: "Shipment / Load ID (Ref)", lender: "Underlying Trade Reference", shared: true, lenderUse: "Verifies invoice is backed by real trade", lenderFlag: "core" },
      { erp: "Invoice Amount (Goods)", tms: "Freight Cost / Rated Amount", lender: "Face Value / Advance Amount", shared: false, lenderUse: "Advance = 80\u201395% of face value; freight cost affects net margin", lenderFlag: "core" },
      { erp: "Invoice Date / Due Date", tms: "Invoice Date / Audit Date", lender: "Funding Date / Maturity Date", shared: true, lenderUse: "Days outstanding = funding cost", lenderFlag: "core" },
      { erp: "Payment Terms (Net 30, etc.)", tms: "Carrier Payment Terms", lender: "Discount Rate / Fee Calculation", shared: true, lenderUse: "Longer terms = higher discount fee", lenderFlag: "core" },
      { erp: "3-Way Match Status", tms: "Freight Audit Status", lender: "Invoice Validation Signal", shared: false, lenderUse: "Matched invoice = dramatically lower risk of dispute", lenderFlag: "risk" },
      { erp: "GL Account / Cost Center", tms: "Freight GL Code", lender: "Repayment Account / Escrow", shared: true, lenderUse: "Where buyer payment is directed (to lender, not shipper)", lenderFlag: "core" },
      { erp: "Currency", tms: "Currency", lender: "Currency / FX Exposure", shared: true, lenderUse: "Cross-border = FX risk on the advance", lenderFlag: "risk" },
      { erp: "Credit / Debit Notes", tms: "Rate Disputes / Adjustments", lender: "Dilution Risk", shared: false, lenderUse: "Returns, disputes, or adjustments reduce collectible amount", lenderFlag: "risk" },
      { erp: "\u2014", tms: "\u2014", lender: "Assignment Notice / NOA", shared: false, lenderUse: "Legal notice to buyer that receivable is assigned to lender", lenderFlag: "core" },
      { erp: "\u2014", tms: "\u2014", lender: "Recourse / Non-Recourse Flag", shared: false, lenderUse: "If buyer defaults: does shipper or lender bear the loss?", lenderFlag: "core" },
    ],
  },
  shipping: {
    label: "Shipping / Delivery",
    icon: "\uD83D\uDE9A",
    fields: [
      { erp: "Delivery Number", tms: "Shipment / Load ID", lender: "Shipment Verification ID", shared: true, lenderUse: "Confirms physical movement of goods", lenderFlag: "risk" },
      { erp: "Ship-To / Sold-To Party", tms: "Consignee / Receiver", lender: "Debtor Delivery Confirmation", shared: true, lenderUse: "Proves goods reached the buyer", lenderFlag: "risk" },
      { erp: "Goods Issue Date", tms: "Pickup Date / Ship Date", lender: "Shipment Trigger \u2192 Early Funding", shared: true, lenderUse: "With TMS data, lender can fund AT SHIPMENT not after delivery", lenderFlag: "core" },
      { erp: "Quantity / Weight", tms: "Total Weight / Volume / Pieces", lender: "Quantity Verification", shared: true, lenderUse: "Cross-checks invoice qty vs. actual shipped qty", lenderFlag: "risk" },
      { erp: "POD Status", tms: "Delivery Confirmation / ePOD", lender: "Delivery Proof \u2192 Risk Release", shared: true, lenderUse: "POD = strongest signal that invoice will be paid", lenderFlag: "core" },
      { erp: "\u2014", tms: "Carrier / SCAC Code", lender: "Carrier Reliability Score", shared: false, lenderUse: "Trusted carrier = lower transit risk", lenderFlag: "risk" },
      { erp: "\u2014", tms: "Tracking / PRO Number", lender: "Real-Time Collateral Monitoring", shared: false, lenderUse: "Live GPS = lender knows WHERE the goods are at all times", lenderFlag: "core" },
      { erp: "\u2014", tms: "BOL Number", lender: "Document of Title / Evidence", shared: false, lenderUse: "BOL can serve as quasi-collateral (esp. ocean freight)", lenderFlag: "core" },
      { erp: "\u2014", tms: "ETA / Actual Transit Time", lender: "Settlement Timeline Prediction", shared: false, lenderUse: "Delays = extended tenor = lender exposure increases", lenderFlag: "risk" },
      { erp: "\u2014", tms: "Exception / Delay Alerts", lender: "Early Warning Triggers", shared: false, lenderUse: "Missed pickup, delays, reroutes \u2192 lender risk flags", lenderFlag: "risk" },
      { erp: "\u2014", tms: "Temperature / Condition Logs", lender: "Cargo Integrity Verification", shared: false, lenderUse: "Spoilage/damage = invoice dispute risk = dilution", lenderFlag: "risk" },
    ],
  },
};

/* ───────── PROCESS FLOW DATA ───────── */
const flowSteps = [
  {
    phase: "1 \u00B7 PROCUREMENT",
    color: "#3b82f6", bg: "#eff6ff", border: "#93c5fd",
    steps: [
      { num: 1, sys: "ERP", title: "Buyer Creates PO", desc: "Buyer issues PO to shipper with items, quantities, price, delivery date, Incoterms, and payment terms.", lender: null },
      { num: 2, sys: "ERP", title: "Shipper Acknowledges PO", desc: "Shipper confirms the PO. ERP records confirmation with agreed delivery schedule.", lender: "Lender receives PO data \u2192 pre-approves a financing facility based on buyer\u2019s creditworthiness and PO value. Shipper can now see available financing." },
    ],
  },
  {
    phase: "2 \u00B7 PRODUCTION",
    color: "#8b5cf6", bg: "#f5f3ff", border: "#c4b5fd",
    steps: [
      { num: 3, sys: "SHIPPER", title: "Shipper Produces Goods", desc: "Shipper manufactures or sources the ordered goods. No logistics involved yet.", lender: "Lender monitors PO status. Some lenders offer pre-shipment finance at this stage (higher risk, lower advance rate)." },
      { num: 4, sys: "ERP", title: "Goods Ready \u2014 ASN Sent", desc: "Shipper marks goods ready. ASN sent with packing details, weights, and expected ship date.", lender: "ASN confirmation + inventory data increase lender confidence. Advance rate can step up." },
    ],
  },
  {
    phase: "3 \u00B7 LOGISTICS",
    color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d",
    steps: [
      { num: 5, sys: "TMS", title: "Shipment Planning & Carrier Booking", desc: "TMS receives order details, plans route, selects mode, tenders to carrier. Carrier accepts and provides pickup appointment.", lender: "Lender sees carrier assignment, planned route, and ETA from TMS. Risk model updates with transit parameters (mode, carrier reliability, lane history)." },
      { num: 6, sys: "TMS", title: "Pickup Confirmed \u2014 In Transit", desc: "Carrier picks up goods. TMS tracks in real time via GPS/EDI, providing tracking number and live ETA updates.", lender: "\uD83D\uDD11 KEY MOMENT: Goods are physically in transit with tracking proof. Many embedded lenders can now fund the advance \u2014 BEFORE delivery. TMS tracking = real-time collateral monitoring." },
      { num: 7, sys: "BOTH", title: "Delivery & POD Captured", desc: "Goods delivered to buyer. Carrier captures ePOD. TMS sends delivery confirmation to ERP.", lender: "\uD83D\uDD11 POD confirmation = strongest trigger for funding (if not already advanced at pickup). Risk of non-delivery eliminated. Lender\u2019s exposure is now purely buyer credit risk." },
    ],
  },
  {
    phase: "4 \u00B7 INVOICING & FACTORING",
    color: "#10b981", bg: "#ecfdf5", border: "#6ee7b7",
    steps: [
      { num: 8, sys: "ERP", title: "Goods Receipt by Buyer", desc: "Buyer inspects and confirms receipt. ERP records GR, updating inventory and PO status.", lender: "GR confirmation in ERP = buyer has accepted the goods. Invoice dispute risk drops significantly." },
      { num: 9, sys: "ERP", title: "Shipper Issues Invoice", desc: "Shipper sends commercial invoice referencing the PO. Payment terms (Net 30/60/90) begin from invoice date.", lender: null },
      { num: 10, sys: "LENDER", title: "Shipper Submits Invoice for Factoring", desc: "Shipper uploads or auto-submits the invoice to the embedded lending platform, requesting early payment.", lender: "Lender cross-references invoice against: PO data (ERP), shipment & delivery data (TMS), GR status (ERP). Auto-validates the invoice is legitimate, delivered, and undisputed." },
      { num: 11, sys: "LENDER", title: "Lender Advances Funds to Shipper", desc: "Lender purchases the receivable at a discount (e.g., 2\u20134% for Net 60). Shipper receives 80\u201395% of invoice face value within 24\u201348 hours instead of waiting 30\u201390 days.", lender: "Advance rate and discount fee are directly influenced by TMS data quality: confirmed delivery + clean POD + no exceptions = best pricing. The shipper gets paid fast; the lender holds the receivable." },
      { num: 12, sys: "ERP", title: "3-Way Match & AP Approval", desc: "Buyer\u2019s ERP performs 3-way match (PO \u2194 GR \u2194 Invoice). Invoice approved for payment on the original terms.", lender: "Lender monitors match status. A successful match = near-certain repayment. Disputes or holds trigger lender alerts." },
    ],
  },
  {
    phase: "5 \u00B7 SETTLEMENT",
    color: "#ef4444", bg: "#fef2f2", border: "#fca5a5",
    steps: [
      { num: 13, sys: "LENDER", title: "Buyer Pays Lender (Not Shipper)", desc: "On the original due date (e.g., Net 60), the buyer remits payment \u2014 but to the lender\u2019s designated account, per the Notice of Assignment.", lender: "Lender collects face value from buyer. The difference between face value collected and advance paid = lender\u2019s revenue (the discount fee). Shipper has already been paid." },
      { num: 14, sys: "LENDER", title: "Lender Remits Balance to Shipper", desc: "If the advance was less than 100%, the lender releases the remaining balance (reserve) to the shipper, minus fees.", lender: "Example: Invoice = $100K. Advance = $90K (90%). Buyer pays lender $100K. Lender keeps $2K fee, sends $8K reserve to shipper. Shipper total = $98K." },
      { num: 15, sys: "BOTH", title: "Freight Invoice Settled Separately", desc: "Carrier\u2019s freight invoice is audited in TMS and posted to ERP GL \u2014 this is a separate cost stream from the goods invoice.", lender: "Some lenders also offer carrier quick-pay programs using the same TMS data, ensuring carriers are paid promptly and maintain service levels." },
    ],
  },
];

/* ───────── STYLING HELPERS ───────── */
const sysColors = {
  ERP: { color: "#1e40af", bg: "#dbeafe" },
  TMS: { color: "#92400e", bg: "#fef3c7" },
  BOTH: { color: "#065f46", bg: "#d1fae5" },
  SHIPPER: { color: "#7c3aed", bg: "#ede9fe" },
  LENDER: { color: "#be123c", bg: "#ffe4e6" },
};

function getRowStyle(field) {
  if (field.lenderFlag === "core") return { borderLeft: "4px solid #e11d48", background: "#fff5f7" };
  if (field.lenderFlag === "risk") return { borderLeft: "4px solid #f59e0b", background: "#fffef5" };
  if (field.shared) return { borderLeft: "4px solid #22c55e", background: "#f9fefb" };
  return { borderLeft: "4px solid #e2e8f0", background: "#fafafa" };
}

function LenderBadge({ flag }) {
  if (flag === "core") return <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 99, background: "#ffe4e6", color: "#be123c", fontWeight: 700 }}>CORE</span>;
  if (flag === "risk") return <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 99, background: "#fef3c7", color: "#92400e", fontWeight: 700 }}>RISK</span>;
  return <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 99, background: "#f1f5f9", color: "#94a3b8", fontWeight: 600 }}>\u2014</span>;
}

/* ───────── MAIN COMPONENT ───────── */
export default function FieldMapping() {
  const [activeTab, setActiveTab] = useState("shipping");
  const [view, setView] = useState("flow");
  const [expandedStep, setExpandedStep] = useState(6);
  const [lenderFilter, setLenderFilter] = useState("all");

  const current = fieldData[activeTab];
  const filtered = current.fields.filter((f) => {
    if (lenderFilter === "all") return true;
    if (lenderFilter === "core") return f.lenderFlag === "core";
    if (lenderFilter === "risk") return f.lenderFlag === "risk";
    return true;
  });

  return (
    <div style={{ color: "#1e293b" }}>
      {/* Header */}
      <div style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>TMS ↔ ERP ↔ Embedded Lender</h1>
        <p style={{ color: "#64748b", marginTop: 6, fontSize: 14 }}>How invoice factoring plugs into trade and logistics data</p>
      </div>

      {/* Three-system legend */}
      <div style={{ display: "flex", gap: 12, justifyContent: "flex-start", flexWrap: "wrap", marginBottom: 24, marginTop: 16 }}>
        {[
          { label: "ERP", desc: "Procurement, Finance, Inventory", color: "#3b82f6", bg: "#dbeafe" },
          { label: "TMS", desc: "Logistics, Tracking, Delivery Proof", color: "#f59e0b", bg: "#fef3c7" },
          { label: "LENDER", desc: "Factoring, Advances, Risk Scoring", color: "#e11d48", bg: "#ffe4e6" },
        ].map((s) => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 8, background: s.bg, border: `1px solid ${s.color}33` }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: s.color }}>{s.label}</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>{s.desc}</span>
          </div>
        ))}
      </div>

      {/* View Toggle */}
      <div style={{ display: "flex", marginBottom: 24 }}>
        <div style={{ display: "inline-flex", borderRadius: 10, border: "2px solid #e2e8f0", overflow: "hidden" }}>
          {[
            { key: "flow", label: "Process Flow" },
            { key: "fields", label: "Field Mapping" },
            { key: "risk", label: "Lender Risk Model" },
          ].map((v) => (
            <button key={v.key} onClick={() => setView(v.key)} style={{
              padding: "10px 20px", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 14,
              background: view === v.key ? "#1e293b" : "#fff",
              color: view === v.key ? "#fff" : "#64748b",
            }}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ═══════ PROCESS FLOW VIEW ═══════ */}
      {view === "flow" && (
        <div>
          <div style={{ padding: "16px 20px", borderRadius: 10, background: "linear-gradient(135deg, #fff1f2 0%, #fef3c7 50%, #eff6ff 100%)", border: "1px solid #fecdd3", marginBottom: 24, fontSize: 14, color: "#1e293b", lineHeight: 1.7 }}>
            <strong>The Embedded Lender Advantage:</strong> Because the lender has real-time TMS data, they can advance funds <strong>at shipment</strong> (Step 6) \u2014 not after delivery or invoice approval. GPS tracking, carrier data, and ePOD act as <strong>digital collateral</strong>, replacing the traditional \u201Cwait and hope\u201D model with continuous, data-driven risk assessment.
          </div>

          {flowSteps.map((phase) => (
            <div key={phase.phase} style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ padding: "6px 14px", borderRadius: 8, background: phase.bg, border: `2px solid ${phase.border}`, fontWeight: 700, fontSize: 13, color: phase.color, letterSpacing: 0.5, whiteSpace: "nowrap" }}>
                  {phase.phase}
                </div>
                <div style={{ flex: 1, height: 2, background: phase.border }} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingLeft: 12 }}>
                {phase.steps.map((step) => {
                  const isExpanded = expandedStep === step.num;
                  const sc = sysColors[step.sys] || sysColors.ERP;

                  return (
                    <div key={step.num} onClick={() => setExpandedStep(isExpanded ? null : step.num)}
                      style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "14px 18px", borderRadius: 10, border: step.sys === "LENDER" ? "2px solid #fecdd3" : "1px solid #e2e8f0", background: step.sys === "LENDER" ? "#fff5f7" : "#fff", cursor: "pointer", boxShadow: isExpanded ? "0 2px 8px rgba(0,0,0,0.08)" : "none" }}>
                      <div style={{ minWidth: 36, height: 36, borderRadius: "50%", background: phase.bg, border: `2px solid ${phase.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15, color: phase.color, flexShrink: 0 }}>
                        {step.num}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: isExpanded ? 8 : 0, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, padding: "2px 10px", borderRadius: 99, background: sc.bg, color: sc.color, fontWeight: 700 }}>{step.sys}</span>
                          <span style={{ fontWeight: 600, fontSize: 15 }}>{step.title}</span>
                          <span style={{ marginLeft: "auto", color: "#94a3b8", fontSize: 18, flexShrink: 0 }}>{isExpanded ? "\u2212" : "+"}</span>
                        </div>
                        {isExpanded && (
                          <div>
                            <p style={{ margin: "0 0 8px", color: "#475569", fontSize: 14, lineHeight: 1.6 }}>{step.desc}</p>
                            {step.lender && (
                              <div style={{ padding: "10px 14px", borderRadius: 8, background: "#fff1f2", border: "1px solid #fecdd3", fontSize: 13, color: "#9f1239", lineHeight: 1.6 }}>
                                <strong>Lender:</strong> {step.lender}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Money Flow Diagram */}
          <div style={{ marginTop: 8, padding: 20, borderRadius: 12, background: "#fff", border: "2px solid #e11d48" }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 16px", color: "#1e293b" }}>Money Flow in Invoice Factoring</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { from: "BUYER", arrow: "PO + Payment Terms", to: "SHIPPER", color: "#3b82f6", note: "Promise to pay in 30\u201390 days" },
                { from: "SHIPPER", arrow: "Invoice + Assignment", to: "LENDER", color: "#8b5cf6", note: "Sells receivable at a discount" },
                { from: "LENDER", arrow: "Advance (80\u201395%)", to: "SHIPPER", color: "#e11d48", note: "Paid within 24\u201348 hours" },
                { from: "BUYER", arrow: "Full Payment on Due Date", to: "LENDER", color: "#10b981", note: "Pays lender (per Notice of Assignment)" },
                { from: "LENDER", arrow: "Reserve \u2212 Fees", to: "SHIPPER", color: "#f59e0b", note: "Remaining balance released" },
              ].map((row, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ minWidth: 90, padding: "6px 12px", borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0", fontWeight: 700, fontSize: 13, textAlign: "center" }}>{row.from}</div>
                  <div style={{ flex: 1, minWidth: 120, display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: row.color }}>{row.arrow}</span>
                    <div style={{ width: "100%", height: 2, background: row.color, position: "relative" }}>
                      <div style={{ position: "absolute", right: -4, top: -4, width: 0, height: 0, borderLeft: `8px solid ${row.color}`, borderTop: "5px solid transparent", borderBottom: "5px solid transparent" }} />
                    </div>
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>{row.note}</span>
                  </div>
                  <div style={{ minWidth: 90, padding: "6px 12px", borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0", fontWeight: 700, fontSize: 13, textAlign: "center" }}>{row.to}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════ FIELD MAPPING VIEW ═══════ */}
      {view === "fields" && (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {Object.entries(fieldData).map(([key, val]) => (
              <button key={key} onClick={() => setActiveTab(key)} style={{
                padding: "10px 22px", borderRadius: 10, border: "2px solid",
                borderColor: activeTab === key ? "#3b82f6" : "#e2e8f0",
                background: activeTab === key ? "#eff6ff" : "#fff",
                color: activeTab === key ? "#1e40af" : "#64748b",
                fontWeight: 600, fontSize: 15, cursor: "pointer",
              }}>
                {val.icon} {val.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[
              { key: "all", label: "All Fields" },
              { key: "core", label: "Lender Core" },
              { key: "risk", label: "Risk Signals" },
            ].map((f) => (
              <button key={f.key} onClick={() => setLenderFilter(f.key)} style={{
                padding: "5px 14px", borderRadius: 99, border: "1px solid",
                borderColor: lenderFilter === f.key ? "#e11d48" : "#e2e8f0",
                background: lenderFilter === f.key ? "#e11d48" : "#fff",
                color: lenderFilter === f.key ? "#fff" : "#64748b",
                fontSize: 13, fontWeight: 500, cursor: "pointer",
              }}>
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 800 }}>
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 700, color: "#3b82f6", borderBottom: "2px solid #e2e8f0", width: "20%" }}>ERP Field</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 700, color: "#f59e0b", borderBottom: "2px solid #e2e8f0", width: "20%" }}>TMS Field</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 700, color: "#e11d48", borderBottom: "2px solid #e2e8f0", width: "20%" }}>Lender Field</th>
                    <th style={{ padding: "10px 6px", textAlign: "center", fontWeight: 600, borderBottom: "2px solid #e2e8f0", width: "8%" }}>Use</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#64748b", borderBottom: "2px solid #e2e8f0", width: "32%" }}>Lender Intelligence</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((field, i) => (
                    <tr key={i} style={{ ...getRowStyle(field), borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px 12px", fontWeight: 500, color: field.erp === "\u2014" ? "#cbd5e1" : "#1e293b" }}>{field.erp}</td>
                      <td style={{ padding: "8px 12px", fontWeight: 500, color: field.tms === "\u2014" ? "#cbd5e1" : "#1e293b" }}>{field.tms}</td>
                      <td style={{ padding: "8px 12px", fontWeight: 500, color: field.lender === "\u2014" ? "#cbd5e1" : "#9f1239" }}>{field.lender}</td>
                      <td style={{ padding: "8px 6px", textAlign: "center" }}><LenderBadge flag={field.lenderFlag} /></td>
                      <td style={{ padding: "8px 12px", color: "#64748b", fontSize: 12 }}>{field.lenderUse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ═══════ RISK MODEL VIEW ═══════ */}
      {view === "risk" && (
        <div>
          <div style={{ padding: "16px 20px", borderRadius: 10, background: "#fff1f2", border: "1px solid #fecdd3", marginBottom: 24, fontSize: 14, color: "#9f1239", lineHeight: 1.7 }}>
            <strong>Why TMS Data Changes Everything:</strong> Traditional factoring relies on invoice + buyer credit score. With embedded TMS access, the lender gets <strong>continuous, real-time signals</strong> that dramatically reduce information asymmetry and enable earlier, cheaper funding.
          </div>

          {/* Risk waterfall */}
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Risk Waterfall: How TMS Data De-Risks Each Stage</h3>
          {[
            {
              stage: "PO Confirmed", risk: 85, advance: "0\u201350%", color: "#ef4444",
              traditional: "Lender has only PO doc and buyer credit score. High uncertainty \u2014 goods don\u2019t exist yet.",
              withTMS: "Same \u2014 TMS adds no value at this stage. Some lenders offer pre-shipment finance at premium rates.",
              signals: ["PO value (ERP)", "Buyer credit rating (external)", "Historical trade data (lender)"],
            },
            {
              stage: "Goods Ready / ASN", risk: 65, advance: "50\u201370%", color: "#f59e0b",
              traditional: "Lender trusts shipper\u2019s word that goods are ready. No independent verification.",
              withTMS: "TMS pickup scheduling confirms a carrier is booked. Independent validation that goods exist and are about to move.",
              signals: ["ASN with packing data (ERP)", "Carrier booking confirmation (TMS)", "Pickup appointment (TMS)"],
            },
            {
              stage: "In Transit (Picked Up)", risk: 40, advance: "70\u201385%", color: "#eab308",
              traditional: "Lender may have a BOL copy. No visibility on actual location or condition.",
              withTMS: "Real-time GPS tracking, carrier performance data, and ETA predictions. Lender can monitor the collateral continuously.",
              signals: ["GPS location (TMS)", "Carrier on-time history (TMS)", "ETA prediction (TMS)", "Exception alerts (TMS)"],
            },
            {
              stage: "Delivered + POD", risk: 15, advance: "85\u201395%", color: "#22c55e",
              traditional: "Lender waits for buyer to confirm. May take days for paper POD.",
              withTMS: "Electronic POD captured instantly. Lender knows within minutes that goods arrived. Can auto-trigger advance.",
              signals: ["ePOD with signature (TMS)", "Delivery timestamp (TMS)", "Quantity match vs. ASN (TMS + ERP)", "No exception flags (TMS)"],
            },
            {
              stage: "Invoice Matched (3-Way)", risk: 5, advance: "95\u2013100%", color: "#10b981",
              traditional: "Same \u2014 this is the traditional factoring trigger point.",
              withTMS: "By this point the lender has already funded. The 3-way match just confirms what TMS data already indicated. Full confidence.",
              signals: ["3-way match status (ERP)", "No credit/debit notes (ERP)", "Freight audit clean (TMS)", "No disputes filed (ERP)"],
            },
          ].map((stage, i) => (
            <div key={i} style={{ marginBottom: 16, borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
              {/* Stage Header */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 18px", background: "#f8fafc", flexWrap: "wrap" }}>
                <div style={{ fontWeight: 700, fontSize: 15, minWidth: 180 }}>{stage.stage}</div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: "#64748b", minWidth: 80 }}>Risk Level</span>
                    <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#f1f5f9" }}>
                      <div style={{ width: `${stage.risk}%`, height: "100%", borderRadius: 4, background: stage.color, transition: "width 0.5s" }} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: stage.color, minWidth: 36 }}>{stage.risk}%</span>
                  </div>
                </div>
                <div style={{ padding: "4px 12px", borderRadius: 8, background: stage.color + "20", border: `1px solid ${stage.color}`, fontWeight: 700, fontSize: 13, color: stage.color }}>
                  Advance: {stage.advance}
                </div>
              </div>

              {/* Comparison */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                <div style={{ padding: "12px 16px", borderRight: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", marginBottom: 6 }}>TRADITIONAL FACTORING</div>
                  <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>{stage.traditional}</div>
                </div>
                <div style={{ padding: "12px 16px", background: "#fff5f7" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#e11d48", marginBottom: 6 }}>WITH EMBEDDED TMS DATA</div>
                  <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>{stage.withTMS}</div>
                </div>
              </div>

              {/* Signals */}
              <div style={{ padding: "10px 16px", background: "#fafafa", borderTop: "1px solid #f1f5f9" }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8" }}>DATA SIGNALS: </span>
                {stage.signals.map((sig, j) => (
                  <span key={j} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: sig.includes("TMS") ? "#fef3c7" : sig.includes("ERP") ? "#dbeafe" : "#f1f5f9", color: sig.includes("TMS") ? "#92400e" : sig.includes("ERP") ? "#1e40af" : "#64748b", fontWeight: 500, marginRight: 6, display: "inline-block", marginBottom: 4 }}>
                    {sig}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {/* Bottom line */}
          <div style={{ marginTop: 20, padding: 20, borderRadius: 12, background: "linear-gradient(135deg, #ecfdf5 0%, #fff1f2 100%)", border: "2px solid #10b981" }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 10px" }}>The Bottom Line</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20 }}>
              <div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>Traditional Factoring</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#ef4444" }}>Fund at Day 45\u201360</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>After invoice approval + manual verification</div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>With Embedded TMS Data</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#10b981" }}>Fund at Day 3\u20135</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>At pickup/transit with live collateral tracking</div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>Shipper Cash Flow Improvement</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#3b82f6" }}>40\u201355 days faster</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>At lower discount rates due to reduced risk</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
