import { useState } from "react";
import { useLending } from "../context/LendingContext";
import { formatCurrency, formatCurrencyCompact } from "../utils/formatCurrency";
import { calculateFinancingDetails } from "../utils/feeCalculations";
import InvoiceDetail from "../components/InvoiceDetail";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#e11d48", "#8b5cf6"];

export default function FunderDashboard() {
  const {
    invoices, buyers, lenderSettings, auditTrail,
    totalAdvanced, totalSettled, headroomUsed, headroomAvailable,
    updateLenderSettings, approveFinancing, declineFinancing, supplier,
  } = useLending();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [localSettings, setLocalSettings] = useState({ ...lenderSettings });
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Pool analytics
  const financedInvoices = invoices.filter((i) => i.status === "financed");
  const settledInvoices = invoices.filter((i) => i.status === "settled");
  const feesEarned = settledInvoices.reduce((s, i) => s + (i.discountFee || 0), 0);
  const projectedFees = financedInvoices.reduce((s, i) => s + (i.discountFee || 0), 0);
  const totalFees = feesEarned + projectedFees;
  const invoiceAmountsExpected = financedInvoices.reduce((s, i) => s + i.totalValue, 0);
  const fundsAdvanced = financedInvoices.reduce((s, i) => s + (i.advanceAmount || 0), 0);

  // Risk concentration by buyer (active exposure only)
  const concentrationData = buyers.map((b) => {
    const buyerFinanced = invoices.filter((i) => i.buyerId === b.id && i.status === "financed");
    const exposure = buyerFinanced.reduce((s, i) => s + (i.advanceAmount || 0), 0);
    return { name: b.name, value: exposure, rating: b.creditRating };
  }).filter((d) => d.value > 0);

  // Invoices awaiting funder approval
  const pendingApproval = invoices.filter((i) => i.status === "pending_approval");

  // Status breakdown for bar chart
  const awaitingBuyer = invoices.filter((i) => i.status === "awaiting_buyer");
  const statusBreakdown = [
    { name: "Pending", count: invoices.filter((i) => i.status === "pending").length, value: invoices.filter((i) => i.status === "pending").reduce((s, i) => s + i.totalValue, 0) },
    { name: "Awaiting Buyer", count: awaitingBuyer.length, value: awaitingBuyer.reduce((s, i) => s + i.totalValue, 0) },
    { name: "Awaiting Funder", count: pendingApproval.length, value: pendingApproval.reduce((s, i) => s + i.totalValue, 0) },
    { name: "Financed", count: financedInvoices.length, value: financedInvoices.reduce((s, i) => s + (i.advanceAmount || 0), 0) },
    { name: "Settled", count: settledInvoices.length, value: settledInvoices.reduce((s, i) => s + i.totalValue, 0) },
  ];

  // Shipment risk
  const shipmentRisk = [
    { name: "At Warehouse", count: invoices.filter((i) => i.shipmentStatus === "at_warehouse" && i.status === "financed").length },
    { name: "In Transit", count: invoices.filter((i) => i.shipmentStatus === "in_transit" && i.status === "financed").length },
    { name: "Delivered", count: invoices.filter((i) => i.shipmentStatus === "delivered" && i.status === "financed").length },
  ];

  const handleSaveSettings = () => {
    updateLenderSettings(localSettings);
    setSettingsOpen(false);
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#1e293b" }}>Funder Dashboard</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: 14 }}>
          Investment pool health, risk analytics, and lending guidelines
        </p>
      </div>

      {/* Approval Queue */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Approval Queue</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              {pendingApproval.length > 0
                ? `${pendingApproval.length} invoice${pendingApproval.length > 1 ? "s" : ""} awaiting your review`
                : "No pending requests"}
            </p>
          </div>
          {pendingApproval.length > 0 && (
            <span style={{ padding: "4px 12px", borderRadius: 99, background: "#fff7ed", color: "#c2410c", fontWeight: 700, fontSize: 13 }}>
              {pendingApproval.length} pending
            </span>
          )}
        </div>

        {pendingApproval.length === 0 ? (
          <div style={{ padding: 32, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>&#9989;</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>Queue is clear</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>Financing requests from suppliers will appear here for your approval.</div>
          </div>
        ) : (
          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#fff7ed" }}>
                  <th style={qTh}>Invoice</th>
                  <th style={qTh}>Buyer</th>
                  <th style={qTh}>Invoice Value</th>
                  <th style={qTh}>Advance ({(lenderSettings.advanceRate * 100).toFixed(0)}%)</th>
                  <th style={qTh}>Fee ({(lenderSettings.discountFee * 100).toFixed(2)}%)</th>
                  <th style={qTh}>Shipment</th>
                  <th style={qTh}>NOA</th>
                  <th style={qTh}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingApproval.map((inv) => {
                  const fd = calculateFinancingDetails(inv, lenderSettings);
                  const advAmt = fd.advanceAmount;
                  const feeAmt = fd.discountFee;
                  const shipLabel = inv.shipmentStatus === "in_transit" ? "In Transit" : inv.shipmentStatus === "delivered" ? "Delivered" : inv.shipmentStatus === "at_warehouse" ? "At Warehouse" : inv.shipmentStatus;
                  const shipColor = inv.shipmentStatus === "delivered" ? "#065f46" : inv.shipmentStatus === "in_transit" ? "#92400e" : "#475569";
                  const shipBg = inv.shipmentStatus === "delivered" ? "#d1fae5" : inv.shipmentStatus === "in_transit" ? "#fef3c7" : "#f1f5f9";
                  return (
                    <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer" }} onClick={() => setSelectedInvoice(inv.id)}>
                      <td style={qTd}><span style={{ fontWeight: 600, color: "#3b82f6" }}>{inv.id}</span></td>
                      <td style={qTd}>{inv.buyerName}</td>
                      <td style={qTd}><span style={{ fontWeight: 600 }}>{formatCurrency(inv.totalValue)}</span></td>
                      <td style={qTd}><span style={{ fontWeight: 600, color: "#1e40af" }}>{formatCurrency(advAmt)}</span></td>
                      <td style={qTd}><span style={{ color: "#e11d48" }}>{formatCurrency(feeAmt, 2)}</span></td>
                      <td style={qTd}>
                        <span style={{ padding: "3px 10px", borderRadius: 99, background: shipBg, color: shipColor, fontWeight: 600, fontSize: 11 }}>{shipLabel}</span>
                      </td>
                      <td style={qTd}>
                        {inv.noaStatus === "acknowledged" ? (
                          <span style={{ padding: "3px 10px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 600, fontSize: 11 }}>Acknowledged</span>
                        ) : (
                          <span style={{ padding: "3px 10px", borderRadius: 99, background: "#fef3c7", color: "#92400e", fontWeight: 600, fontSize: 11 }}>Pending</span>
                        )}
                      </td>
                      <td style={qTd}>
                        <div style={{ display: "flex", gap: 8 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => approveFinancing(inv.id)}
                            disabled={inv.noaStatus !== "acknowledged"}
                            title={inv.noaStatus !== "acknowledged" ? "Buyer must acknowledge NOA first" : ""}
                            style={{ padding: "6px 14px", borderRadius: 8, background: inv.noaStatus === "acknowledged" ? "#10b981" : "#e2e8f0", color: inv.noaStatus === "acknowledged" ? "#fff" : "#94a3b8", border: "none", fontWeight: 600, fontSize: 12, cursor: inv.noaStatus === "acknowledged" ? "pointer" : "not-allowed", whiteSpace: "nowrap" }}
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => declineFinancing(inv.id)}
                            style={{ padding: "6px 14px", borderRadius: 8, background: "#fff", color: "#ef4444", border: "1px solid #fecaca", fontWeight: 600, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}
                          >
                            Decline
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Detail Panel */}
      {selectedInvoice && (
        <InvoiceDetail invoiceId={selectedInvoice} onClose={() => setSelectedInvoice(null)} showActions="funder" />
      )}

      {/* Pool Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 16 }}>
        <MetricCard label="Funds Advanced" value={formatCurrency(fundsAdvanced, 2)} sub={`${financedInvoices.length} active advances`} color="#e11d48" bg="#fff1f2" />
        <MetricCard label="Invoice Amounts Expected" value={formatCurrency(invoiceAmountsExpected, 2)} sub="Face value of outstanding invoices" color="#3b82f6" bg="#eff6ff" />
        <MetricCard label="Fees Earned" value={formatCurrency(feesEarned, 2)} sub="From settled invoices only" color="#10b981" bg="#ecfdf5" />
        <MetricCard label="Projected Fees (In-Flight)" value={formatCurrency(projectedFees, 2)} sub="Fees from active advances — recognized upon settlement only" color="#f59e0b" bg="#fffbeb" />
        <MetricCard label="Pool Available" value={formatCurrency(headroomAvailable, 2)} sub={`of ${formatCurrency(supplier.totalHeadroom, 2)} facility`} color="#8b5cf6" bg="#f5f3ff" />
      </div>

      {/* Financial Summary */}
      <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", marginBottom: 28, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Financial Summary</h3>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1e40af" }}>Assets — Funds Advanced</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Principal outstanding</div>
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#1e40af" }}>{formatCurrency(fundsAdvanced, 2)}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#92400e" }}>Projected Assets — Invoice Amounts Expected</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Gross receivables from active funding</div>
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#92400e" }}>{formatCurrency(invoiceAmountsExpected, 2)}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#065f46" }}>Revenue — Fees Earned</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Recognized revenue from completed transactions</div>
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#065f46" }}>{formatCurrency(feesEarned, 2)}</div>
        </div>
      </div>

      {/* Financed Portfolio */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Financed Portfolio</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              {financedInvoices.length + settledInvoices.length > 0
                ? `${financedInvoices.length + settledInvoices.length} invoice${financedInvoices.length + settledInvoices.length > 1 ? "s" : ""} — ${financedInvoices.length} outstanding, ${settledInvoices.length} settled`
                : "No financed invoices yet"}
            </p>
          </div>
        </div>

        {financedInvoices.length + settledInvoices.length === 0 ? (
          <div style={{ padding: 32, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>&#128203;</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>No financed invoices</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>Approved invoices will appear here with their payment status.</div>
          </div>
        ) : (
          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#eff6ff" }}>
                  <th style={pTh}>Invoice</th>
                  <th style={pTh}>Buyer</th>
                  <th style={pTh}>Face Value</th>
                  <th style={pTh}>Advanced</th>
                  <th style={pTh}>Fee</th>
                  <th style={pTh}>Due Date</th>
                  <th style={pTh}>Shipment</th>
                  <th style={pTh}>Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {[...financedInvoices, ...settledInvoices].map((inv) => {
                  const isSettled = inv.status === "settled";
                  const today = new Date();
                  const due = new Date(inv.dueDate);
                  const daysLeft = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
                  const overdue = !isSettled && daysLeft < 0;
                  const shipLabel = inv.shipmentStatus === "in_transit" ? "In Transit" : inv.shipmentStatus === "delivered" ? "Delivered" : inv.shipmentStatus === "at_warehouse" ? "At Warehouse" : inv.shipmentStatus;
                  const shipColor = inv.shipmentStatus === "delivered" ? "#065f46" : inv.shipmentStatus === "in_transit" ? "#92400e" : "#475569";
                  const shipBg = inv.shipmentStatus === "delivered" ? "#d1fae5" : inv.shipmentStatus === "in_transit" ? "#fef3c7" : "#f1f5f9";
                  return (
                    <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer", background: isSettled ? "#f8fdf9" : undefined }} onClick={() => setSelectedInvoice(inv.id)}>
                      <td style={pTd}><span style={{ fontWeight: 600, color: "#3b82f6" }}>{inv.id}</span></td>
                      <td style={pTd}>{inv.buyerName}</td>
                      <td style={pTd}><span style={{ fontWeight: 600 }}>{formatCurrency(inv.totalValue)}</span></td>
                      <td style={pTd}><span style={{ fontWeight: 600, color: "#1e40af" }}>{formatCurrency(inv.advanceAmount || 0, 2)}</span></td>
                      <td style={pTd}><span style={{ color: "#e11d48" }}>{formatCurrency(inv.discountFee || 0, 2)}</span></td>
                      <td style={pTd}>
                        <span style={{ color: overdue ? "#ef4444" : "#1e293b", fontWeight: overdue ? 700 : 400 }}>
                          {inv.dueDate}
                          {!isSettled && <span style={{ fontSize: 11, color: overdue ? "#ef4444" : "#94a3b8", marginLeft: 4 }}>({overdue ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d`})</span>}
                        </span>
                      </td>
                      <td style={pTd}>
                        <span style={{ padding: "3px 10px", borderRadius: 99, background: shipBg, color: shipColor, fontWeight: 600, fontSize: 11 }}>{shipLabel}</span>
                      </td>
                      <td style={pTd}>
                        {isSettled ? (
                          <span style={{ padding: "3px 10px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 600, fontSize: 11 }}>
                            Paid {inv.settledDate && `· ${inv.settledDate}`}
                          </span>
                        ) : overdue ? (
                          <span style={{ padding: "3px 10px", borderRadius: 99, background: "#fef2f2", color: "#dc2626", fontWeight: 600, fontSize: 11 }}>
                            Overdue
                          </span>
                        ) : (
                          <span style={{ padding: "3px 10px", borderRadius: 99, background: "#fff7ed", color: "#c2410c", fontWeight: 600, fontSize: 11 }}>
                            Outstanding
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {/* Totals row */}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", background: "#f8fafc", borderTop: "2px solid #e2e8f0", fontSize: 13 }}>
              <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                <span style={{ color: "#64748b" }}>Total Face Value: <strong style={{ color: "#1e293b" }}>{formatCurrency([...financedInvoices, ...settledInvoices].reduce((s, i) => s + i.totalValue, 0), 2)}</strong></span>
                <span style={{ color: "#64748b" }}>Total Advanced: <strong style={{ color: "#1e40af" }}>{formatCurrency([...financedInvoices, ...settledInvoices].reduce((s, i) => s + (i.advanceAmount || 0), 0), 2)}</strong></span>
                <span style={{ color: "#64748b" }}>Fees Earned: <strong style={{ color: "#065f46" }}>{formatCurrency(feesEarned, 2)}</strong></span>
                <span style={{ color: "#64748b" }}>Projected Fees: <strong style={{ color: "#f59e0b" }}>{formatCurrency(projectedFees, 2)}</strong></span>
              </div>
              <div>
                <span style={{ color: "#065f46", fontWeight: 600 }}>{settledInvoices.length} paid</span>
                <span style={{ margin: "0 8px", color: "#cbd5e1" }}>|</span>
                <span style={{ color: "#c2410c", fontWeight: 600 }}>{financedInvoices.length} outstanding</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>
        {/* Concentration Pie */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Risk Concentration by Buyer</h3>
          {concentrationData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={concentrationData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {concentrationData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrencyCompact(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 250, display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
              No active exposure — finance invoices to see data
            </div>
          )}
          {/* Concentration warnings */}
          {concentrationData.map((d) => {
            const pct = fundsAdvanced > 0 ? d.value / fundsAdvanced : 0;
            const overLimit = pct > lenderSettings.concentrationLimit;
            return (
              <div key={d.name} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", borderBottom: "1px solid #f1f5f9" }}>
                <span>{d.name} ({d.rating})</span>
                <span style={{ fontWeight: 600, color: overLimit ? "#ef4444" : "#1e293b" }}>
                  {(pct * 100).toFixed(0)}% {overLimit && " — OVER LIMIT"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Status Bar Chart */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Portfolio Breakdown</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={statusBreakdown}>
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => formatCurrencyCompact(v)} />
              <Tooltip formatter={(v) => formatCurrencyCompact(v)} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {statusBreakdown.map((_, idx) => (
                  <Cell key={idx} fill={["#f59e0b", "#8b5cf6", "#ea580c", "#3b82f6", "#10b981"][idx]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Shipment risk of financed items */}
          <h4 style={{ margin: "16px 0 8px", fontSize: 13, fontWeight: 600, color: "#475569" }}>Financed Invoice Shipment Status</h4>
          <div style={{ display: "flex", gap: 12 }}>
            {shipmentRisk.map((sr) => (
              <div key={sr.name} style={{ flex: 1, padding: "8px 12px", borderRadius: 8, background: "#f8fafc", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#1e293b" }}>{sr.count}</div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>{sr.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collateral Overview */}
      {(() => {
        const collateralPool = invoices.filter((i) => i.status === "financed" || i.status === "pending_approval");
        const fullyVerified = collateralPool.filter((i) =>
          i.bolStatus === "clean" &&
          i.thirdPartyControl?.holdConfirmation &&
          i.customsCleared && i.dutiesPaid &&
          (i.demurrageRisk === "low" || i.demurrageRisk === "none")
        ).length;
        const avgProximity = collateralPool.length > 0
          ? Math.round(collateralPool.reduce((s, i) => s + (i.proximityScore ?? 0), 0) / collateralPool.length)
          : 0;
        const clausedCount = collateralPool.filter((i) => i.bolStatus === "claused").length;

        return (
          <div style={{ marginBottom: 28 }}>
            <div style={{ marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Collateral Overview</h3>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
                {collateralPool.length > 0
                  ? `${collateralPool.length} invoice${collateralPool.length > 1 ? "s" : ""} under collateral monitoring`
                  : "No invoices under collateral monitoring"}
              </p>
            </div>

            {collateralPool.length === 0 ? (
              <div style={{ padding: 32, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>{"\uD83D\uDEE1\uFE0F"}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>No active collateral positions</div>
                <div style={{ fontSize: 13, color: "#94a3b8" }}>Financed invoices will appear here with their collateral status.</div>
              </div>
            ) : (
              <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      <th style={cTh}>Invoice</th>
                      <th style={cTh}>Buyer</th>
                      <th style={cTh}>Value</th>
                      <th style={cTh}>Match Type</th>
                      <th style={cTh}>Collateral Status</th>
                      <th style={cTh}>BOL</th>
                      <th style={cTh}>3PL Control</th>
                      <th style={cTh}>Demurrage</th>
                      <th style={cTh}>Proximity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collateralPool.map((inv) => {
                      const prox = inv.proximityScore ?? 0;
                      return (
                        <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer" }} onClick={() => setSelectedInvoice(inv.id)}>
                          <td style={cTd}><span style={{ fontWeight: 600, color: "#3b82f6" }}>{inv.id}</span></td>
                          <td style={cTd}>{inv.buyerName}</td>
                          <td style={cTd}><span style={{ fontWeight: 600 }}>{formatCurrency(inv.totalValue)}</span></td>
                          <td style={cTd}>
                            <span style={{
                              padding: "3px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: inv.matchType?.startsWith("3-Way") ? "#ede9fe" : "#fff7ed",
                              color: inv.matchType?.startsWith("3-Way") ? "#7c3aed" : "#c2410c",
                            }}>{inv.matchType?.startsWith("3-Way") ? "3-Way" : "2-Way"}</span>
                          </td>
                          <td style={cTd}>
                            <span style={{
                              padding: "3px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: inv.collateralStatus === "3PL Controlled / Lien Active" ? "#d1fae5"
                                : inv.collateralStatus === "In Transit / 3PL Custody" ? "#fef3c7" : "#f1f5f9",
                              color: inv.collateralStatus === "3PL Controlled / Lien Active" ? "#065f46"
                                : inv.collateralStatus === "In Transit / 3PL Custody" ? "#92400e" : "#475569",
                            }}>{inv.collateralStatus === "3PL Controlled / Lien Active" ? "Lien Active"
                              : inv.collateralStatus === "In Transit / 3PL Custody" ? "3PL Custody" : "Released"}</span>
                          </td>
                          <td style={cTd}>
                            <span style={{
                              padding: "3px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: inv.bolStatus === "clean" ? "#d1fae5" : "#fef3c7",
                              color: inv.bolStatus === "clean" ? "#065f46" : "#92400e",
                            }}>{inv.bolStatus === "clean" ? "Clean" : "Claused"}</span>
                          </td>
                          <td style={cTd}>
                            <span style={{
                              padding: "3px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: inv.thirdPartyControl?.holdConfirmation ? "#d1fae5" : "#fee2e2",
                              color: inv.thirdPartyControl?.holdConfirmation ? "#065f46" : "#dc2626",
                            }}>{inv.thirdPartyControl?.holdConfirmation ? "Holding" : "Released"}</span>
                          </td>
                          <td style={cTd}>
                            <span style={{
                              padding: "3px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                              background: inv.demurrageRisk === "none" ? "#f1f5f9"
                                : inv.demurrageRisk === "low" ? "#d1fae5" : "#fef3c7",
                              color: inv.demurrageRisk === "none" ? "#475569"
                                : inv.demurrageRisk === "low" ? "#065f46" : "#92400e",
                            }}>{inv.demurrageRisk === "none" ? "None" : inv.demurrageRisk === "low" ? "Low" : "Medium"}</span>
                          </td>
                          <td style={cTd}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <div style={{ width: 40, height: 6, borderRadius: 3, background: "#f1f5f9", overflow: "hidden" }}>
                                <div style={{ width: `${prox}%`, height: "100%", borderRadius: 3, background: prox >= 60 ? "#10b981" : prox >= 25 ? "#f59e0b" : "#ef4444" }} />
                              </div>
                              <span style={{ fontSize: 11, fontWeight: 600, color: prox >= 60 ? "#065f46" : prox >= 25 ? "#92400e" : "#dc2626" }}>{prox}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Aggregate stats */}
                <div style={{ padding: "14px 14px 10px", background: "#f8fafc", borderTop: "2px solid #e2e8f0" }}>
                  <div style={{ display: "flex", gap: 24, flexWrap: "wrap", fontSize: 13, marginBottom: 8 }}>
                    <span style={{ color: "#065f46", fontWeight: 600 }}>
                      {"\u2705"} {fullyVerified} of {collateralPool.length} invoices fully collateral-verified
                    </span>
                    <span style={{ color: "#64748b" }}>
                      Average proximity to destination: <strong style={{ color: "#1e293b" }}>{avgProximity}%</strong>
                    </span>
                    {clausedCount > 0 && (
                      <span style={{ color: "#dc2626", fontWeight: 600 }}>
                        {"\u26A0\uFE0F"} Invoices with claused BOL: {clausedCount}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8", fontStyle: "italic", lineHeight: 1.5 }}>
                    This facility operates on a 2-Way Match + Evidence of Control model. Traditional 3-Way Match is not applicable as cargo release is contingent on buyer payment.
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Guidelines Settings */}
      <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: settingsOpen ? 16 : 0 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Lending Guidelines</h3>
          <button onClick={() => setSettingsOpen(!settingsOpen)} style={{ padding: "6px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 600, fontSize: 13, color: "#64748b" }}>
            {settingsOpen ? "Cancel" : "Edit Settings"}
          </button>
        </div>

        {!settingsOpen ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginTop: 12 }}>
            <SettingDisplay label="Advance Rate" value={`${(lenderSettings.advanceRate * 100).toFixed(0)}%`} />
            <SettingDisplay label="Discount Fee" value={`${(lenderSettings.discountFee * 100).toFixed(1)}% per 30d`} />
            <SettingDisplay label="Max Exposure" value={formatCurrencyCompact(lenderSettings.maxExposure)} />
            <SettingDisplay label="Concentration Limit" value={`${(lenderSettings.concentrationLimit * 100).toFixed(0)}% per buyer`} />
          </div>
        ) : (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
              <SettingInput label="Advance Rate (%)" value={localSettings.advanceRate * 100} onChange={(v) => setLocalSettings({ ...localSettings, advanceRate: v / 100 })} min={50} max={100} step={1} />
              <SettingInput label="Discount Fee (% per 30d)" value={localSettings.discountFee * 100} onChange={(v) => setLocalSettings({ ...localSettings, discountFee: v / 100 })} min={0.5} max={10} step={0.1} />
              <SettingInput label="Max Exposure ($M)" value={localSettings.maxExposure / 1e6} onChange={(v) => setLocalSettings({ ...localSettings, maxExposure: v * 1e6 })} min={1} max={50} step={0.5} />
              <SettingInput label="Concentration Limit (%)" value={localSettings.concentrationLimit * 100} onChange={(v) => setLocalSettings({ ...localSettings, concentrationLimit: v / 100 })} min={10} max={100} step={5} />
            </div>
            <button onClick={handleSaveSettings} style={{ marginTop: 16, padding: "10px 24px", borderRadius: 8, background: "#3b82f6", color: "#fff", border: "none", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
              Save Guidelines
            </button>
          </div>
        )}
      </div>

      {/* Audit Trail */}
      <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Audit Trail</h3>
        <div style={{ maxHeight: 400, overflow: "auto" }}>
          {auditTrail.map((entry, idx) => (
            <div key={idx} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
              <div style={{ minWidth: 8, height: 8, borderRadius: "50%", background: getAuditColor(entry.action), marginTop: 6, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 2 }}>
                  <span style={{ fontSize: 11, padding: "1px 8px", borderRadius: 99, background: "#f1f5f9", color: "#64748b", fontWeight: 600 }}>{entry.action}</span>
                  <span style={{ fontSize: 11, color: "#94a3b8" }}>{new Date(entry.timestamp).toLocaleString()}</span>
                </div>
                <div style={{ fontSize: 13, color: "#1e293b" }}>{entry.detail}</div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>by {entry.actor}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub, color, bg }) {
  return (
    <div style={{ padding: 20, borderRadius: 12, background: bg, border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{sub}</div>
    </div>
  );
}

function SettingDisplay({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#1e293b" }}>{value}</div>
    </div>
  );
}

function SettingInput({ label, value, onChange, min, max, step }) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 600, color: "#475569", display: "block", marginBottom: 6 }}>{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%" }}
      />
      <div style={{ textAlign: "center", fontSize: 16, fontWeight: 700, color: "#1e293b" }}>{value.toFixed(step < 1 ? 1 : 0)}</div>
    </div>
  );
}

const qTh = { padding: "10px 14px", textAlign: "left", fontWeight: 700, color: "#c2410c", borderBottom: "2px solid #fed7aa", whiteSpace: "nowrap" };
const qTd = { padding: "10px 14px", color: "#1e293b" };
const pTh = { padding: "10px 14px", textAlign: "left", fontWeight: 700, color: "#1e40af", borderBottom: "2px solid #bfdbfe", whiteSpace: "nowrap" };
const pTd = { padding: "10px 14px", color: "#1e293b" };
const cTh = { padding: "10px 12px", textAlign: "left", fontWeight: 700, color: "#475569", borderBottom: "2px solid #e2e8f0", whiteSpace: "nowrap", fontSize: 12 };
const cTd = { padding: "10px 12px", color: "#1e293b" };

function getAuditColor(action) {
  if (action.includes("APPROVED")) return "#10b981";
  if (action.includes("DECLINED")) return "#ef4444";
  if (action.includes("REQUESTED")) return "#ea580c";
  if (action.includes("FINANCE")) return "#3b82f6";
  if (action.includes("SETTLE") || action.includes("EARLY")) return "#10b981";
  if (action.includes("KYC") || action.includes("APPROVE")) return "#8b5cf6";
  if (action.includes("BUYER")) return "#f59e0b";
  return "#94a3b8";
}
