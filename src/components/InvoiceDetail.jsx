import { useState } from "react";
import { useLending } from "../context/LendingContext";
import { calculateRiskScore } from "../data/simulatedData";
import { formatCurrency } from "../utils/formatCurrency";
import { calculateFinancingDetails } from "../utils/feeCalculations";

const statusColors = {
  pending: { bg: "#fef3c7", color: "#92400e", label: "Pending" },
  awaiting_buyer: { bg: "#f5f3ff", color: "#7c3aed", label: "Awaiting Buyer" },
  pending_approval: { bg: "#fff7ed", color: "#c2410c", label: "Awaiting Funder" },
  financed: { bg: "#dbeafe", color: "#1e40af", label: "Financed" },
  settled: { bg: "#d1fae5", color: "#065f46", label: "Settled" },
};

const shipmentColors = {
  at_warehouse: { bg: "#f1f5f9", color: "#475569", label: "At Warehouse" },
  in_transit: { bg: "#fef3c7", color: "#92400e", label: "In Transit" },
  delivered: { bg: "#d1fae5", color: "#065f46", label: "Delivered" },
};

export default function InvoiceDetail({ invoiceId, onClose, showActions = "supplier" }) {
  const { invoices, buyers, requestFinancing, approveInvoice, lenderSettings } = useLending();
  const inv = invoices.find((i) => i.id === invoiceId);
  if (!inv) return null;

  const buyer = buyers.find((b) => b.id === inv.buyerId);
  const risk = calculateRiskScore(inv, buyer);
  const { outrightRisk, withNPI, collateralizedRisk } = risk;

  const st = statusColors[inv.status];
  const sh = shipmentColors[inv.shipmentStatus];
  const canFinance = inv.status === "pending" && inv.shipmentStatus === "in_transit";
  const canBuyerApprove = inv.status === "awaiting_buyer";
  const [showFinanceConfirm, setShowFinanceConfirm] = useState(false);

  const fd = calculateFinancingDetails(inv, lenderSettings);
  const dailyRate = fd.discountRate / 30;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{ background: "#fff", borderRadius: 16, maxWidth: 900, width: "95%", maxHeight: "90vh", overflow: "auto", padding: 32 }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{inv.id}</h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>PO: {inv.poNumber} | Shipment: {inv.shipmentId}</p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#94a3b8" }}>x</button>
        </div>

        {/* Post-Payment Summary (settled invoices only) */}
        {inv.status === "settled" && inv.advanceAmount && (() => {
          const advDate = inv.advanceDate ? new Date(inv.advanceDate) : null;
          const setDate = inv.settledDate ? new Date(inv.settledDate) : null;
          const actualDays = advDate && setDate ? Math.max(1, Math.ceil((setDate - advDate) / (1000 * 60 * 60 * 24))) : null;
          const baseFee = inv.discountFee || 0;
          const dRate = fd.discountRate / 30;
          const extraDays = actualDays && actualDays > 30 ? actualDays - 30 : 0;
          const extraFee = extraDays > 0 ? Math.round(dRate * extraDays * inv.advanceAmount * 100) / 100 : 0;
          const totalFee = Math.round((baseFee + extraFee) * 100) / 100;
          const remaining = Math.round((inv.totalValue - inv.advanceAmount) * 100) / 100;
          const netReceived = Math.round((inv.totalValue - totalFee) * 100) / 100;
          const row = { display: "flex", justifyContent: "space-between", padding: "7px 0", fontSize: 13, borderBottom: "1px solid #d1fae5" };

          return (
            <div style={{ padding: 24, borderRadius: 14, background: "linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)", border: "2px solid #6ee7b7", marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 22 }}>&#9989;</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#065f46" }}>Payment Summary</h3>
                  <div style={{ fontSize: 12, color: "#047857" }}>This invoice has been fully settled</div>
                </div>
              </div>

              <div style={{ background: "#fff", borderRadius: 10, padding: 16, border: "1px solid #bbf7d0" }}>
                <div style={row}>
                  <span style={{ color: "#64748b" }}>Total Invoice Value</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(inv.totalValue, 2)}</span>
                </div>
                <div style={row}>
                  <span style={{ color: "#64748b" }}>Advance Received ({(fd.advanceRate * 100).toFixed(0)}%)</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(inv.advanceAmount, 2)}</span>
                </div>
                <div style={row}>
                  <span style={{ color: "#64748b" }}>Deferred Payment (balance)</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(remaining, 2)}</span>
                </div>
                {actualDays && (
                  <div style={row}>
                    <span style={{ color: "#64748b" }}>Financing Duration</span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>
                      {actualDays} days
                      <span style={{ fontWeight: 400, color: "#94a3b8", marginLeft: 6, fontSize: 12 }}>
                        ({inv.advanceDate} &rarr; {inv.settledDate})
                      </span>
                    </span>
                  </div>
                )}
                <div style={row}>
                  <span style={{ color: "#64748b" }}>Base Discount Fee ({(fd.discountRate * 100).toFixed(2)}% / 30d)</span>
                  <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(baseFee, 2)}</span>
                </div>
                {extraDays > 0 && (
                  <div style={row}>
                    <span style={{ color: "#64748b" }}>Additional Fee ({extraDays}d over 30d @ {(dRate * 100).toFixed(4)}%/day)</span>
                    <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(extraFee, 2)}</span>
                  </div>
                )}
                {extraDays > 0 && (
                  <div style={row}>
                    <span style={{ color: "#64748b" }}>Total Fees</span>
                    <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(totalFee, 2)}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 2px", fontSize: 15 }}>
                  <span style={{ fontWeight: 700, color: "#065f46" }}>Net Amount Received</span>
                  <span style={{ fontWeight: 800, color: "#065f46", fontSize: 18 }}>{formatCurrency(netReceived, 2)}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Status badges */}
        <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
          <span style={{ padding: "4px 14px", borderRadius: 99, background: st.bg, color: st.color, fontWeight: 700, fontSize: 13 }}>{st.label}</span>
          <span style={{ padding: "4px 14px", borderRadius: 99, background: sh.bg, color: sh.color, fontWeight: 700, fontSize: 13 }}>{sh.label}</span>
          {inv.buyerApproved && <span style={{ padding: "4px 14px", borderRadius: 99, background: "#ecfdf5", color: "#065f46", fontWeight: 700, fontSize: 13 }}>Buyer Approved</span>}
          {inv.podStatus && <span style={{ padding: "4px 14px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 700, fontSize: 13 }}>POD Confirmed</span>}
          {inv.matchType && <span style={{ padding: "4px 14px", borderRadius: 99, background: inv.matchType.startsWith("3-Way") ? "#ede9fe" : "#fff7ed", color: inv.matchType.startsWith("3-Way") ? "#7c3aed" : "#c2410c", fontWeight: 700, fontSize: 13 }}>{inv.matchType}</span>}
          {inv.noaIssued && <span style={{ padding: "4px 14px", borderRadius: 99, background: "#ffe4e6", color: "#be123c", fontWeight: 700, fontSize: 13 }}>NOA Issued</span>}
        </div>

        {/* Two column layout: ERP | TMS */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
          {/* ERP Data */}
          <div style={{ padding: 20, borderRadius: 12, background: "#eff6ff", border: "1px solid #93c5fd" }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: "#1e40af" }}>ERP Data</h3>
            <DataRow label="PO Number" value={inv.poNumber} />
            <DataRow label="Buyer" value={inv.buyerName} />
            <DataRow label="Invoice Date" value={inv.invoiceDate} />
            <DataRow label="Due Date" value={inv.dueDate} />
            <DataRow label="Payment Terms" value={inv.paymentTerms} />
            <DataRow label="Incoterms" value={inv.incoterms} />
            <DataRow label="Goods Value" value={formatCurrency(inv.goodsValue)} />
            <DataRow label="Currency" value={inv.currency} />
            <DataRow label="Match Type" value={inv.matchType || "Pending"} />

            <h4 style={{ margin: "14px 0 8px", fontSize: 13, fontWeight: 600, color: "#475569" }}>Line Items</h4>
            {inv.lineItems.map((item, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", borderBottom: "1px solid #dbeafe" }}>
                <span>{item.description} ({item.qty} {item.uom})</span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(item.total)}</span>
              </div>
            ))}
          </div>

          {/* TMS Data */}
          <div style={{ padding: 20, borderRadius: 12, background: "#fffbeb", border: "1px solid #fcd34d" }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: "#92400e" }}>TMS Data</h3>
            <DataRow label="Shipment ID" value={inv.shipmentId} />
            <DataRow label="BOL Number" value={inv.bolNumber} />
            <DataRow label="Tracking #" value={inv.trackingNumber} />
            <DataRow label="Carrier" value={`${inv.carrierName} (${inv.carrierScac})`} />
            <DataRow label="Mode" value={inv.mode} />
            <DataRow label="Origin" value={inv.origin} />
            <DataRow label="Destination" value={inv.destination} />
            <DataRow label="Ship Date" value={inv.shipDate} />
            <DataRow label="ETA" value={inv.eta} />
            <DataRow label="Status" value={sh.label} />
            <DataRow label="POD" value={inv.podStatus ? "Confirmed" : "Pending"} />
            <DataRow label="Freight Cost" value={formatCurrency(inv.freightCost)} />
            <DataRow label="Carrier On-Time" value={`${(inv.carrierOnTimeRate * 100).toFixed(0)}%`} />
            <DataRow label="Freight Audit" value={inv.freightAuditStatus} />
            {inv.temperatureSensitive && <DataRow label="Temp Sensitive" value="Yes - Cold Chain" />}
          </div>
        </div>

        {/* Lending Data */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff1f2", border: "1px solid #fecdd3", marginBottom: 24 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: "#be123c" }}>Lending Data</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <DataRow label="Total Invoice Value" value={formatCurrency(inv.totalValue, 2)} />
            <DataRow label="Advance Rate" value={`${(fd.advanceRate * 100).toFixed(0)}%`} />
            <DataRow label="Potential Advance" value={formatCurrency(fd.advanceAmount, 2)} />
            {inv.advanceAmount && <DataRow label="Advanced Amount" value={formatCurrency(inv.advanceAmount)} />}
            {inv.discountFee && <DataRow label="Discount Fee" value={formatCurrency(inv.discountFee, 2)} />}
            {inv.advanceDate && <DataRow label="Advance Date" value={inv.advanceDate} />}
            <DataRow label="Recourse" value={inv.recourse} />
            <DataRow label="NOA Issued" value={inv.noaIssued ? "Yes" : "No"} />
          </div>
        </div>

        {/* Collateral Verification */}
        {(() => {
          const checks = [];

          // (1) Match type
          const matchOk = inv.matchType && inv.matchType.includes("2-Way");
          checks.push({ ok: matchOk || (inv.matchType && inv.matchType.includes("3-Way")), label: "2-Way Match Confirmed (PO + Invoice)", detail: inv.matchType });

          // (2) Clean BOL
          const bolOk = inv.bolStatus === "clean";
          checks.push({
            ok: bolOk,
            label: "Clean Bill of Lading",
            detail: inv.bolNumber,
            warning: !bolOk ? "Claused BOL — review exceptions" : null,
            extra: inv.bolDigitalCopy ? "\uD83D\uDCC4 Digital Copy Available" : null,
          });

          // (3) 3PL Cargo Control
          const cargoOk = inv.thirdPartyControl?.holdConfirmation;
          checks.push({
            ok: cargoOk,
            label: "3PL Cargo Control Verified",
            detail: inv.thirdPartyControl?.controllingParty,
            holdStatement: cargoOk ? inv.thirdPartyControl?.holdStatement : null,
          });

          // (4) Customs & Duties
          const isDDP = inv.incoterms === "DDP" || inv.incoterms === "CIF";
          const customsOk = inv.customsCleared && inv.dutiesPaid;
          checks.push({
            ok: customsOk,
            label: "Customs & Duties Cleared",
            warning: !customsOk && isDDP ? "\u26A0\uFE0F Customs/duties pending — cost risk for DDP shipments" : !customsOk ? "\u26A0\uFE0F Customs/duties pending" : null,
          });

          // (5) Demurrage Risk
          const demOk = inv.demurrageRisk === "low" || inv.demurrageRisk === "none";
          checks.push({
            ok: demOk,
            label: "Demurrage Risk",
            badge: demOk ? "Low" : "Medium — monitor storage duration",
          });

          // (6) Payment Trigger
          const triggerActive = inv.paymentTrigger === "Payment Required for Cargo Release";
          checks.push({
            ok: triggerActive,
            label: "Payment Trigger Active",
            detail: triggerActive ? "Cargo held until buyer payment confirmed" : "Standard net terms",
            neutral: !triggerActive,
          });

          const amberCount = checks.filter((c) => !c.ok && !c.neutral).length;
          const allGreen = amberCount === 0;

          return (
            <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 20 }}>{"\uD83D\uDEE1\uFE0F"}</span>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Collateral Verification</h3>
              </div>

              <div>
                {checks.map((c, idx) => (
                  <div key={idx} style={{ padding: "12px 0", borderBottom: idx < checks.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 16, flexShrink: 0 }}>
                        {c.ok ? "\u2705" : c.neutral ? "\u2796" : "\u26A0\uFE0F"}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: c.ok ? "#065f46" : c.neutral ? "#64748b" : "#92400e" }}>{c.label}</span>
                          {c.detail && <span style={{ fontSize: 12, color: "#94a3b8" }}>{c.detail}</span>}
                          {c.badge && (
                            <span style={{
                              padding: "2px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: c.ok ? "#d1fae5" : "#fef3c7",
                              color: c.ok ? "#065f46" : "#92400e",
                            }}>{c.badge}</span>
                          )}
                          {c.extra && <span style={{ fontSize: 11, color: "#3b82f6" }}>{c.extra}</span>}
                        </div>
                        {c.warning && (
                          <div style={{ fontSize: 12, color: "#c2410c", marginTop: 4, fontWeight: 500 }}>{c.warning}</div>
                        )}
                        {c.holdStatement && (
                          <div style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic", marginTop: 4 }}>{c.holdStatement}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary line */}
              <div style={{
                marginTop: 14, padding: "10px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600,
                background: allGreen ? "#ecfdf5" : "#fff7ed",
                color: allGreen ? "#065f46" : "#c2410c",
                border: `1px solid ${allGreen ? "#bbf7d0" : "#fed7aa"}`,
              }}>
                {allGreen
                  ? "\u2705 Fully Verified — Ready for Funding"
                  : `\u26A0\uFE0F ${amberCount} item${amberCount > 1 ? "s" : ""} require${amberCount === 1 ? "s" : ""} review before funding`}
              </div>
            </div>
          );
        })()}

        {/* Shipment Risk Intelligence */}
        {(() => {
          const prox = inv.proximityScore ?? 0;
          const barColor = prox >= 60 ? "#10b981" : prox >= 25 ? "#f59e0b" : "#ef4444";
          const holdActive = inv.thirdPartyControl?.holdConfirmation;
          return (
            <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 20 }}>{"\uD83D\uDCE6"}</span>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Shipment Risk Intelligence</h3>
              </div>

              {/* Progress bar with origin/destination */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6 }}>
                  <span>{inv.origin}</span>
                  <span>{inv.destination}</span>
                </div>
                <div style={{ height: 10, borderRadius: 5, background: "#f1f5f9", overflow: "hidden", position: "relative" }}>
                  <div style={{ width: `${prox}%`, height: "100%", borderRadius: 5, background: barColor, transition: "width 0.3s" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                  <span>0%</span>
                  <span style={{ fontWeight: 600, color: barColor }}>{prox}%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Proximity & funding confidence */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                  Proximity to destination: {prox}%
                </div>
                {prox >= 75 ? (
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#065f46" }}>
                    {"\u2705"} High funding confidence — cargo near destination
                  </div>
                ) : prox >= 40 ? (
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#92400e" }}>
                    {"\u26A0\uFE0F"} Moderate — cargo in transit, monitor progress
                  </div>
                ) : (
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#dc2626" }}>
                    {"\u26D4"} Low — cargo far from destination, higher advance risk
                  </div>
                )}
              </div>

              {/* Current location */}
              {inv.currentLocation && (
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
                  Last known: <span style={{ fontWeight: 600, color: "#1e293b" }}>
                    {inv.currentLocation.lat.toFixed(2)}&deg;N, {Math.abs(inv.currentLocation.lng).toFixed(2)}&deg;W
                  </span>
                </div>
              )}

              {/* Verification status */}
              {holdActive && prox < 50 && (
                <div style={{ padding: "8px 14px", borderRadius: 8, background: "#fff7ed", border: "1px solid #fed7aa", fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 14 }}>
                  {"\u26A0\uFE0F"} 3PL confirms cargo custody, but shipment has not yet reached destination. Release-upon-payment trigger is not yet actionable.
                </div>
              )}
              {holdActive && prox >= 80 && (
                <div style={{ padding: "8px 14px", borderRadius: 8, background: "#ecfdf5", border: "1px solid #bbf7d0", fontSize: 12, fontWeight: 600, color: "#065f46", marginBottom: 14 }}>
                  {"\u2705"} Cargo at destination under 3PL control. Release-upon-payment trigger is ready.
                </div>
              )}

              {/* Explanatory note */}
              <div style={{ fontSize: 11, color: "#94a3b8", fontStyle: "italic", lineHeight: 1.5 }}>
                Proximity to destination correlates with buyer payment probability. Funders typically advance at higher rates when cargo is within final-mile delivery range.
              </div>
            </div>
          );
        })()}

        {/* Payment Instructions (NOA acknowledged or financed) */}
        {inv.assignedBankAccount && (inv.noaStatus === "acknowledged" || inv.status === "financed" || inv.status === "settled") && (() => {
          const ba = inv.assignedBankAccount;
          const isShipper = showActions === "supplier";
          const isBuyer = showActions === "buyer";
          const isFunder = showActions === "funder";

          const headerText = isShipper
            ? "Payment has been redirected to Rhofin Trust Account"
            : isBuyer
            ? "Pay to this account"
            : "Assigned Bank Account Details";
          const headerColor = isShipper ? "#1e40af" : isBuyer ? "#065f46" : "#7c3aed";
          const bgColor = isShipper ? "#eff6ff" : isBuyer ? "#ecfdf5" : "#f5f3ff";
          const borderColor = isShipper ? "#93c5fd" : isBuyer ? "#6ee7b7" : "#c4b5fd";

          return (
            <div style={{ padding: 20, borderRadius: 12, background: bgColor, border: `2px solid ${borderColor}`, marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 18 }}>&#127974;</span>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: headerColor }}>Payment Instructions</h3>
                {inv.noaReference && (
                  <span style={{ padding: "2px 10px", borderRadius: 99, background: "rgba(0,0,0,0.06)", fontSize: 11, fontWeight: 600, color: "#64748b" }}>{inv.noaReference}</span>
                )}
              </div>

              <div style={{ fontSize: 13, fontWeight: 600, color: headerColor, marginBottom: 12 }}>
                {headerText}
              </div>

              {isBuyer && !inv.status?.startsWith("settled") && (
                <div style={{ background: "#fef2f2", borderRadius: 8, padding: "8px 14px", marginBottom: 12, border: "1px solid #fecaca", fontSize: 12, color: "#dc2626", fontWeight: 600 }}>
                  Do NOT pay to the shipper&apos;s original account.
                </div>
              )}

              <div style={{ background: "#fff", borderRadius: 10, padding: 14, border: `1px solid ${borderColor}` }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px", fontSize: 13 }}>
                  <div>
                    <span style={{ color: "#94a3b8" }}>Bank Name: </span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>{ba.bankName}</span>
                  </div>
                  <div>
                    <span style={{ color: "#94a3b8" }}>Account: </span>
                    <span style={{ fontWeight: 600, color: "#1e293b", fontFamily: "monospace" }}>{ba.accountNumber}</span>
                  </div>
                  <div>
                    <span style={{ color: "#94a3b8" }}>Routing: </span>
                    <span style={{ fontWeight: 600, color: "#1e293b", fontFamily: "monospace" }}>{ba.routingNumber}</span>
                  </div>
                  <div>
                    <span style={{ color: "#94a3b8" }}>Reference: </span>
                    <span style={{ fontWeight: 600, color: "#1e293b", fontFamily: "monospace" }}>{ba.reference}</span>
                  </div>
                </div>
                {(isBuyer || isFunder) && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${borderColor}`, display: "flex", gap: 24, fontSize: 13 }}>
                    <div>
                      <span style={{ color: "#94a3b8" }}>Amount Due: </span>
                      <span style={{ fontWeight: 700, color: "#1e293b" }}>{formatCurrency(inv.totalValue)}</span>
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8" }}>Due Date: </span>
                      <span style={{ fontWeight: 700, color: "#1e293b" }}>{inv.dueDate}</span>
                    </div>
                  </div>
                )}
              </div>

              {inv.noaStatus === "acknowledged" && (
                <div style={{ marginTop: 10, fontSize: 12, color: "#065f46", display: "flex", alignItems: "center", gap: 6 }}>
                  <span>&#9989;</span> Buyer has acknowledged this assignment
                </div>
              )}
            </div>
          );
        })()}

        {/* KYC/Sanction Badge */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          <div style={{ padding: "10px 18px", borderRadius: 10, background: "#d1fae5", border: "1px solid #6ee7b7", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>&#9989;</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#065f46" }}>KYC Verified</div>
              <div style={{ fontSize: 11, color: "#047857" }}>Shipper identity confirmed</div>
            </div>
          </div>
          <div style={{ padding: "10px 18px", borderRadius: 10, background: "#d1fae5", border: "1px solid #6ee7b7", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>&#128737;</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#065f46" }}>Sanctions Cleared</div>
              <div style={{ fontSize: 11, color: "#047857" }}>No matches found</div>
            </div>
          </div>
        </div>

        {/* Risk Assessment — Three Tiers */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Risk Assessment</h3>

          {/* Three cards with arrow connectors */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", alignItems: "center", gap: 0, marginBottom: 16 }}>
            {/* Card 1 — Outright Risk */}
            {(() => {
              const bg = outrightRisk >= 70 ? "#d1fae5" : outrightRisk >= 40 ? "#fef3c7" : "#fee2e2";
              const color = outrightRisk >= 70 ? "#065f46" : outrightRisk >= 40 ? "#92400e" : "#991b1b";
              const border = outrightRisk >= 70 ? "#bbf7d0" : outrightRisk >= 40 ? "#fde68a" : "#fecaca";
              return (
                <div style={{ padding: 18, borderRadius: 12, background: "#fff", border: `1px solid ${border}`, textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>Outright Risk</div>
                  <div style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    width: 52, height: 52, borderRadius: 12, background: bg, marginBottom: 10,
                  }}>
                    <span style={{ fontSize: 22, fontWeight: 800, color }}>{outrightRisk}</span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 2 }}>Pure obligor credit risk</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>Buyer rated <strong style={{ color: "#1e293b" }}>{buyer.creditRating}</strong></div>
                </div>
              );
            })()}

            {/* Arrow connector 1→2 */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
              <div style={{ width: 28, height: 2, background: "linear-gradient(90deg, #cbd5e1, #94a3b8)", position: "relative" }}>
                <div style={{
                  position: "absolute", right: -4, top: -4,
                  width: 0, height: 0,
                  borderTop: "5px solid transparent", borderBottom: "5px solid transparent",
                  borderLeft: "6px solid #94a3b8",
                }} />
              </div>
            </div>

            {/* Card 2 — With NPI */}
            {(() => {
              const bg = withNPI >= 70 ? "#d1fae5" : withNPI >= 40 ? "#fef3c7" : "#fee2e2";
              const color = withNPI >= 70 ? "#065f46" : withNPI >= 40 ? "#92400e" : "#991b1b";
              const border = withNPI >= 70 ? "#bbf7d0" : withNPI >= 40 ? "#fde68a" : "#fecaca";
              return (
                <div style={{ padding: 18, borderRadius: 12, background: "#fff", border: `1px solid ${border}`, textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>With NPI (Insured)</div>
                  <div style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    width: 52, height: 52, borderRadius: 12, background: bg, marginBottom: 10,
                  }}>
                    <span style={{ fontSize: 22, fontWeight: 800, color }}>{withNPI}</span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 2 }}>
                    {"\uD83D\uDEE1\uFE0F"} Allianz Trade Credit Insured
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>~90% of net principal investment covered</div>
                </div>
              );
            })()}

            {/* Arrow connector 2→3 */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
              <div style={{ width: 28, height: 2, background: "linear-gradient(90deg, #94a3b8, #065f46)", position: "relative" }}>
                <div style={{
                  position: "absolute", right: -4, top: -4,
                  width: 0, height: 0,
                  borderTop: "5px solid transparent", borderBottom: "5px solid transparent",
                  borderLeft: "6px solid #065f46",
                }} />
              </div>
            </div>

            {/* Card 3 — Collateralized */}
            {(() => {
              const bg = collateralizedRisk >= 70 ? "#d1fae5" : collateralizedRisk >= 40 ? "#fef3c7" : "#fee2e2";
              const color = collateralizedRisk >= 70 ? "#065f46" : collateralizedRisk >= 40 ? "#92400e" : "#991b1b";
              const border = collateralizedRisk >= 70 ? "#bbf7d0" : collateralizedRisk >= 40 ? "#fde68a" : "#fecaca";
              return (
                <div style={{ padding: 18, borderRadius: 12, background: "#fff", border: `1px solid ${border}`, textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>Collateralized</div>
                  <div style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    width: 52, height: 52, borderRadius: 12, background: bg, marginBottom: 10,
                  }}>
                    <span style={{ fontSize: 22, fontWeight: 800, color }}>{collateralizedRisk}</span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 2 }}>
                    {"\uD83D\uDD12"} Cargo release upon buyer payment
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>Physical collateral retained until settlement</div>
                </div>
              );
            })()}
          </div>

          {/* Outright factor breakdown */}
          <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>Outright Risk Factors</div>
            {risk.factors.map((f, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0", fontSize: 13, borderBottom: idx < risk.factors.length - 1 ? "1px solid rgba(0,0,0,0.06)" : "none" }}>
                <span style={{ flex: 1, color: "#475569" }}>{f.label}</span>
                <span style={{
                  fontWeight: 700, fontSize: 12, minWidth: 40, textAlign: "right",
                  color: f.points > 0 ? "#065f46" : f.points < 0 ? "#dc2626" : "#94a3b8",
                }}>
                  {f.points > 0 ? `+${f.points}` : f.points}
                </span>
                {f.max > 0 && <span style={{ fontSize: 11, color: "#94a3b8", minWidth: 30 }}>/ {f.max}</span>}
                {f.max === 0 && <span style={{ fontSize: 11, color: "#94a3b8", minWidth: 30 }}>penalty</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        {showActions === "supplier" && canFinance && !showFinanceConfirm && (
          <button
            onClick={() => setShowFinanceConfirm(true)}
            style={{ padding: "12px 28px", borderRadius: 10, background: "#3b82f6", color: "#fff", border: "none", fontWeight: 700, fontSize: 15, cursor: "pointer" }}
            onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
            onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
          >
            Request Early Payment
          </button>
        )}
        {showActions === "supplier" && canFinance && showFinanceConfirm && (
          <div style={{ background: "#f8fafc", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0", fontFamily: "Inter, sans-serif" }}>
            <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Confirm Early Payment</h4>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b" }}>Review the details below before proceeding.</p>

            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Invoice ID</span>
              <span style={{ fontWeight: 600, color: "#1e293b" }}>{inv.id}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Total Invoice Value</span>
              <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(fd.faceValue, 2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Advance Amount ({(fd.advanceRate * 100).toFixed(0)}%)</span>
              <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(fd.advanceAmount, 2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Estimated Financing Period</span>
              <span style={{ fontWeight: 600, color: "#1e293b" }}>{fd.financingDays} days</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Daily Rate</span>
              <span style={{ fontWeight: 600, color: "#64748b" }}>{(dailyRate * 100).toFixed(4)}% / day</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b" }}>Estimated Fee ({(fd.discountRate * 100).toFixed(2)}% × {fd.financingDays}d)</span>
              <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(fd.discountFee, 2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 14px", fontSize: 14 }}>
              <span style={{ fontWeight: 700, color: "#1e293b" }}>Net Amount You Receive</span>
              <span style={{ fontWeight: 700, color: "#065f46", fontSize: 16 }}>{formatCurrency(fd.netAmount, 2)}</span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setShowFinanceConfirm(false)}
                style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={() => { requestFinancing(inv.id); onClose(); }}
                style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: "#3b82f6", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
                onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
              >
                Confirm
              </button>
            </div>
          </div>
        )}
        {showActions === "buyer" && canBuyerApprove && (
          <button
            onClick={() => { approveInvoice(inv.id); onClose(); }}
            style={{ padding: "12px 28px", borderRadius: 10, background: "#10b981", color: "#fff", border: "none", fontWeight: 700, fontSize: 15, cursor: "pointer" }}
          >
            Confirm &amp; Acknowledge
          </button>
        )}
      </div>
    </div>
  );
}

function DataRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 13, borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
      <span style={{ color: "#64748b" }}>{label}</span>
      <span style={{ fontWeight: 600, color: "#1e293b" }}>{value}</span>
    </div>
  );
}
