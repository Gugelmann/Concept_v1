import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLending } from "../context/LendingContext";
import { calculateRiskScore } from "../data/simulatedData";
import InvoiceDetail from "../components/InvoiceDetail";
import { formatCurrency, formatCurrencyCompact } from "../utils/formatCurrency";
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

export default function SupplierDashboard() {
  const {
    invoices, buyers, supplier, lenderSettings,
    headroomUsed, headroomAvailable, totalAdvanced,
    requestFinancing, batchFinance, onboardingComplete, setOnboarding,
  } = useLending();

  const navigate = useNavigate();

  useEffect(() => {
    if (!onboardingComplete) navigate("/onboarding");
  }, [onboardingComplete, navigate]);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [filter, setFilter] = useState("all");
  const [confirmInvoice, setConfirmInvoice] = useState(null);
  const [showBatchConfirm, setShowBatchConfirm] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showMultiConfirm, setShowMultiConfirm] = useState(false);
  const [selectedBuyerFilter, setSelectedBuyerFilter] = useState(null);

  // Apply buyer filter first, then status filter on top
  const byBuyer = (list) => selectedBuyerFilter ? list.filter((i) => i.buyerId === selectedBuyerFilter) : list;

  // Fundable = pending AND in_transit only (in-transit financing model)
  const fundable = byBuyer(invoices.filter(
    (i) => i.status === "pending" && i.shipmentStatus === "in_transit"
  ));

  const filtered = byBuyer(
    filter === "all" ? invoices
      : filter === "fundable" ? invoices.filter((i) => i.status === "pending" && i.shipmentStatus === "in_transit")
      : invoices.filter((i) => i.status === filter)
  );

  const headroomPct = (headroomUsed / supplier.totalHeadroom) * 100;

  // Multi-select helpers
  const fundableIds = new Set(fundable.map((i) => i.id));
  const filteredFundable = filtered.filter((i) => fundableIds.has(i.id));
  const allFilteredSelected = filteredFundable.length > 0 && filteredFundable.every((i) => selectedIds.has(i.id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredFundable.forEach((i) => next.delete(i.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredFundable.forEach((i) => next.add(i.id));
        return next;
      });
    }
  };

  const selectedInvoices = invoices.filter((i) => selectedIds.has(i.id));
  const selectedTotal = selectedInvoices.reduce((s, i) => s + i.totalValue, 0);
  const selectedAdvance = selectedInvoices.reduce((s, i) => s + calculateFinancingDetails(i, lenderSettings).advanceAmount, 0);

  return (
    <div style={{ paddingBottom: selectedIds.size > 0 ? 80 : 0 }}>
      {/* Landing Banner */}
      {!bannerDismissed && (
        <div style={{
          background: "linear-gradient(135deg, #1e40af 0%, #3b82f6 60%, #60a5fa 100%)",
          borderRadius: 14, padding: "22px 28px", marginBottom: 24,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          color: "#fff", position: "relative",
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, letterSpacing: -0.3 }}>
              Welcome to Rhofin
            </div>
            <div style={{ fontSize: 14, color: "#dbeafe", lineHeight: 1.5 }}>
              You arrived from <strong style={{ color: "#fff" }}>{supplier.name}</strong>. Select invoices below to get paid now.
            </div>
          </div>
          <div style={{
            padding: "5px 14px", borderRadius: 99, background: "rgba(255,255,255,0.15)",
            border: "1px solid rgba(255,255,255,0.25)", fontSize: 11, fontWeight: 600,
            color: "#e0e7ff", whiteSpace: "nowrap", marginRight: 16,
          }}>
            Powered by Rhofin
          </div>
          <button
            onClick={() => setBannerDismissed(true)}
            style={{
              background: "none", border: "none", color: "rgba(255,255,255,0.7)",
              fontSize: 20, cursor: "pointer", padding: "0 4px", lineHeight: 1,
            }}
            aria-label="Dismiss banner"
          >
            &times;
          </button>
        </div>
      )}

      {/* Page Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#1e293b" }}>Shipper Dashboard</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: 14 }}>
          {supplier.name} | Manage invoices and request early payment
        </p>
      </div>

      {/* Financial Overview Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 28 }}>
        {/* Headroom */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>Total Headroom</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#1e293b" }}>{formatCurrencyCompact(supplier.totalHeadroom)}</div>
          <div style={{ marginTop: 10, height: 8, borderRadius: 4, background: "#f1f5f9" }}>
            <div style={{ width: `${Math.min(headroomPct, 100)}%`, height: "100%", borderRadius: 4, background: headroomPct > 80 ? "#ef4444" : headroomPct > 50 ? "#f59e0b" : "#22c55e", transition: "width 0.5s" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8", marginTop: 6 }}>
            <span>Used: {formatCurrencyCompact(headroomUsed)}</span>
            <span>Available: {formatCurrencyCompact(headroomAvailable)}</span>
          </div>
        </div>

        {/* Active Advances */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>Active Advances</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{formatCurrencyCompact(totalAdvanced)}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 6 }}>
            {invoices.filter((i) => i.status === "financed").length} invoices financed
          </div>
        </div>

        {/* Fundable */}
        <div style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>Fundable Invoices</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#f59e0b" }}>{fundable.length}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 6 }}>
            {formatCurrencyCompact(fundable.reduce((s, i) => s + i.totalValue, 0))} available to finance
          </div>
        </div>

        {/* Onboarding Status */}
        <div
          onClick={() => { setOnboarding(false); navigate("/onboarding"); }}
          style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", cursor: "pointer", transition: "all 0.15s" }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(59,130,246,0.15)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.06)"; }}
        >
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>Onboarding Status</div>
          {onboardingComplete ? (
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#065f46", marginBottom: 8 }}>&#9989; Onboarding Complete</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {["KYB Verified", "Documents Uploaded", "Credit Insurance Confirmed", "Bank Account Verified"].map((item) => (
                  <div key={item} style={{ fontSize: 12, color: "#065f46", display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ color: "#22c55e" }}>&#10003;</span> {item}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 8, height: 6, borderRadius: 3, background: "#fef3c7", overflow: "hidden" }}>
                <div style={{ width: "50%", height: "100%", borderRadius: 3, background: "#f59e0b" }} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 8 }}>50% complete</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontSize: 12, color: "#065f46", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "#22c55e" }}>&#10003;</span> KYB Verified
                </div>
                <div style={{ fontSize: 12, color: "#065f46", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "#22c55e" }}>&#10003;</span> Documents Uploaded
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: "50%", border: "1.5px solid #cbd5e1", display: "inline-block", flexShrink: 0 }} /> Credit Insurance
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: "50%", border: "1.5px solid #cbd5e1", display: "inline-block", flexShrink: 0 }} /> Verify Bank Account
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Get Paid Now */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Get Paid Now</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              {fundable.length > 0
                ? `${fundable.length} invoice${fundable.length > 1 ? "s" : ""} eligible for early payment`
                : "No invoices eligible right now"}
            </p>
          </div>
          {fundable.length > 1 && (
            <button
              onClick={() => setShowBatchConfirm(true)}
              style={{ padding: "10px 22px", borderRadius: 10, background: "#1e40af", color: "#fff", border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
            >
              Finance All ({fundable.length})
            </button>
          )}
        </div>

        {fundable.length === 0 ? (
          <div style={{ padding: 40, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>&#128203;</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#475569", marginBottom: 4 }}>All caught up!</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>
              When invoices are in transit, they'll appear here for early payment.
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {fundable.map((inv) => {
              const fd = calculateFinancingDetails(inv, lenderSettings);
              return (
                <div key={inv.id} style={{ padding: 20, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{inv.id}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{inv.buyerName}</div>
                    </div>
                    <span style={{
                      padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                      background: shipmentColors[inv.shipmentStatus].bg,
                      color: shipmentColors[inv.shipmentStatus].color,
                    }}>
                      {shipmentColors[inv.shipmentStatus].label}
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, borderBottom: "1px solid #f1f5f9" }}>
                    <span style={{ color: "#64748b" }}>Invoice Value</span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(fd.faceValue, 2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, borderBottom: "1px solid #f1f5f9" }}>
                    <span style={{ color: "#64748b" }}>Advance ({(fd.advanceRate * 100).toFixed(0)}%)</span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(fd.advanceAmount, 2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, borderBottom: "1px solid #f1f5f9" }}>
                    <span style={{ color: "#64748b" }}>Fee ({(fd.discountRate * 100).toFixed(2)}% × {fd.financingDays}d)</span>
                    <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(fd.discountFee, 2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0 12px", fontSize: 14 }}>
                    <span style={{ fontWeight: 700, color: "#1e293b" }}>You Receive</span>
                    <span style={{ fontWeight: 700, color: "#065f46" }}>{formatCurrency(fd.netAmount, 2)}</span>
                  </div>

                  <button
                    onClick={() => setConfirmInvoice(inv)}
                    style={{ width: "100%", padding: "10px 0", borderRadius: 10, background: "#3b82f6", color: "#fff", border: "none", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
                    onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
                    onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
                  >
                    Get Paid Now
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Approved Buyers */}
      <div style={{ marginBottom: 28 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, color: "#1e293b" }}>Approved Buyers</h3>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {buyers.map((b) => {
            const buyerInvoices = invoices.filter((i) => i.buyerId === b.id && i.status === "financed");
            const buyerExposure = buyerInvoices.reduce((s, i) => s + (i.advanceAmount || 0), 0);
            const isSelected = selectedBuyerFilter === b.id;
            return (
              <div
                key={b.id}
                onClick={() => setSelectedBuyerFilter(isSelected ? null : b.id)}
                style={{
                  padding: "14px 18px", borderRadius: 12, minWidth: 180, position: "relative",
                  background: isSelected ? "#eff6ff" : "#fff",
                  border: isSelected ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                  boxShadow: isSelected ? "0 0 0 3px rgba(59,130,246,0.1)" : "0 1px 3px rgba(0,0,0,0.04)",
                  cursor: "pointer", transition: "all 0.15s",
                }}
              >
                {isSelected && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedBuyerFilter(null); }}
                    style={{
                      position: "absolute", top: 6, right: 8,
                      background: "none", border: "none", cursor: "pointer",
                      fontSize: 11, fontWeight: 600, color: "#64748b",
                      display: "flex", alignItems: "center", gap: 2, padding: "2px 4px",
                    }}
                  >
                    &#10005; Clear
                  </button>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  {b.logoUrl ? (
                    <img
                      src={b.logoUrl}
                      alt={b.name}
                      style={{ width: 40, height: 40, borderRadius: 10, objectFit: "contain", background: "#fff", border: "1px solid #e2e8f0", padding: 4, flexShrink: 0 }}
                      onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
                    />
                  ) : null}
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: "#eff6ff", display: b.logoUrl ? "none" : "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16, color: "#3b82f6", flexShrink: 0 }}>
                    {b.logo}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{b.name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>Rating: {b.creditRating}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Limit: {formatCurrencyCompact(b.creditLimit)} | Used: {formatCurrencyCompact(buyerExposure)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[
          { key: "all", label: "All Invoices" },
          { key: "fundable", label: `Fundable (${fundable.length})` },
          { key: "pending", label: "Pending" },
          { key: "awaiting_buyer", label: "Awaiting Buyer" },
          { key: "financed", label: "Financed" },
          { key: "settled", label: "Settled" },
        ].map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)} style={{
            padding: "8px 16px", borderRadius: 8, border: "1px solid",
            borderColor: filter === f.key ? "#3b82f6" : "#e2e8f0",
            background: filter === f.key ? "#eff6ff" : "#fff",
            color: filter === f.key ? "#1e40af" : "#64748b",
            fontWeight: 600, fontSize: 13, cursor: "pointer",
          }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Buyer filter label */}
      {selectedBuyerFilter && (() => {
        const buyerName = buyers.find((b) => b.id === selectedBuyerFilter)?.name;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 13 }}>
            <span style={{ color: "#64748b" }}>Showing invoices for:</span>
            <span style={{ fontWeight: 700, color: "#1e293b" }}>{buyerName}</span>
            <button
              onClick={() => setSelectedBuyerFilter(null)}
              style={{ background: "none", border: "none", color: "#3b82f6", cursor: "pointer", fontWeight: 600, fontSize: 13, padding: 0 }}
            >
              Show All
            </button>
          </div>
        );
      })()}

      {/* Invoice Table */}
      <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                <th style={{ ...th, width: 40, textAlign: "center" }}>
                  {filteredFundable.length > 0 && (
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      style={{ width: 16, height: 16, cursor: "pointer", accentColor: "#3b82f6" }}
                    />
                  )}
                </th>
                <th style={th}>Invoice</th>
                <th style={th}>PO</th>
                <th style={th}>Buyer</th>
                <th style={th}>Value</th>
                <th style={th}>Terms</th>
                <th style={th}>Shipment</th>
                <th style={th}>
                  <TooltipHeader label="Outright Risk" tooltip="Baseline credit risk of the obligor without any risk mitigation" />
                </th>
                <th style={th}>
                  <TooltipHeader label="With NPI" tooltip="Allianz Trade Credit Insured — covers approximately 90% of net principal investment in case of buyer default" />
                </th>
                <th style={th}>
                  <TooltipHeader label="Collateralized" tooltip="Secured by 3PL cargo control with payment-triggered release. Risk assessment based on: BOL status, 3PL hold confirmation, customs clearance, and demurrage exposure." />
                </th>
                <th style={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => {
                const st = statusColors[inv.status];
                const sh = shipmentColors[inv.shipmentStatus];
                const isFundable = inv.status === "pending" && inv.shipmentStatus === "in_transit";
                const invBuyer = buyers.find((b) => b.id === inv.buyerId);
                const riskResult = calculateRiskScore(inv, invBuyer);
                const { outrightRisk, withNPI, collateralizedRisk } = riskResult;
                return (
                  <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer", background: selectedIds.has(inv.id) ? "#eff6ff" : undefined }} onClick={() => setSelectedInvoice(inv.id)}>
                    <td style={{ ...td, textAlign: "center" }}>
                      {isFundable && (
                        <input
                          type="checkbox"
                          checked={selectedIds.has(inv.id)}
                          onChange={(e) => { e.stopPropagation(); toggleSelect(inv.id); }}
                          onClick={(e) => e.stopPropagation()}
                          style={{ width: 16, height: 16, cursor: "pointer", accentColor: "#3b82f6" }}
                        />
                      )}
                    </td>
                    <td style={td}><span style={{ fontWeight: 600 }}>{inv.id}</span></td>
                    <td style={td}>{inv.poNumber}</td>
                    <td style={td}>{inv.buyerName}</td>
                    <td style={td}><span style={{ fontWeight: 600 }}>{formatCurrency(inv.totalValue)}</span></td>
                    <td style={td}>{inv.paymentTerms}</td>
                    <td style={td}>
                      <span style={{ padding: "3px 10px", borderRadius: 99, background: sh.bg, color: sh.color, fontWeight: 600, fontSize: 11 }}>{sh.label}</span>
                    </td>
                    <td style={td}><RiskBadge score={outrightRisk} /></td>
                    <td style={td}><RiskBadge score={withNPI} /></td>
                    <td style={td}><RiskBadge score={collateralizedRisk} /></td>
                    <td style={td}>
                      <span style={{ padding: "3px 10px", borderRadius: 99, background: st.bg, color: st.color, fontWeight: 600, fontSize: 11 }}>{st.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedInvoice && (
        <InvoiceDetail invoiceId={selectedInvoice} onClose={() => setSelectedInvoice(null)} showActions="supplier" />
      )}

      {/* Financing Confirmation Modal */}
      {confirmInvoice && (() => {
        const fd = calculateFinancingDetails(confirmInvoice, lenderSettings);
        const dailyRate = fd.discountRate / 30;
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100 }}>
            <div style={{ background: "#fff", borderRadius: 16, maxWidth: 480, width: "92%", padding: 32, fontFamily: "Inter, sans-serif" }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700, color: "#1e293b" }}>Confirm Early Payment</h3>
              <p style={{ margin: "0 0 20px", fontSize: 13, color: "#64748b" }}>Review the details below before proceeding.</p>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, marginBottom: 20, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Invoice ID</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{confirmInvoice.id}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Invoice Value</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(fd.faceValue, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Advance Amount ({(fd.advanceRate * 100).toFixed(2)}%)</span>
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
                <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 2px", fontSize: 14 }}>
                  <span style={{ fontWeight: 700, color: "#1e293b" }}>Net Amount You Receive</span>
                  <span style={{ fontWeight: 700, color: "#065f46", fontSize: 16 }}>{formatCurrency(fd.netAmount, 2)}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  onClick={() => setConfirmInvoice(null)}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { requestFinancing(confirmInvoice.id); setConfirmInvoice(null); }}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: "#3b82f6", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                  onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
                  onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Multi-Select Sticky Bottom Bar */}
      {selectedIds.size > 0 && (
        <div style={{
          position: "fixed", bottom: 0, left: 220, right: 0, zIndex: 1000,
          background: "#fff", borderTop: "2px solid #3b82f6",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.1)", padding: "14px 32px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div>
              <span style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{selectedIds.size}</span>
              <span style={{ fontSize: 13, color: "#64748b", marginLeft: 6 }}>invoice{selectedIds.size !== 1 ? "s" : ""} selected</span>
            </div>
            <div style={{ height: 24, width: 1, background: "#e2e8f0" }} />
            <div style={{ fontSize: 13, color: "#64748b" }}>
              Value: <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(selectedTotal)}</span>
            </div>
            <div style={{ fontSize: 13, color: "#64748b" }}>
              Est. Advance: <span style={{ fontWeight: 600, color: "#065f46" }}>{formatCurrency(selectedAdvance)}</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={() => setSelectedIds(new Set())}
              style={{ padding: "9px 18px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
            >
              Clear
            </button>
            <button
              onClick={() => setShowMultiConfirm(true)}
              style={{ padding: "9px 22px", borderRadius: 8, border: "none", background: "#3b82f6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
              onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
              onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
            >
              Request Financing for Selected
            </button>
          </div>
        </div>
      )}

      {/* Multi-Select Confirmation Modal */}
      {showMultiConfirm && (() => {
        const details = selectedInvoices.map((i) => calculateFinancingDetails(i, lenderSettings));
        const totalVal = details.reduce((s, d) => s + d.faceValue, 0);
        const totalAdv = details.reduce((s, d) => s + d.advanceAmount, 0);
        const totalFee = details.reduce((s, d) => s + d.discountFee, 0);
        const totalNet = details.reduce((s, d) => s + d.netAmount, 0);
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100 }}>
            <div style={{ background: "#fff", borderRadius: 16, maxWidth: 560, width: "92%", padding: 32, fontFamily: "Inter, sans-serif" }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700, color: "#1e293b" }}>Confirm Financing Request</h3>
              <p style={{ margin: "0 0 20px", fontSize: 13, color: "#64748b" }}>
                You are requesting early payment for {selectedInvoices.length} invoice{selectedInvoices.length !== 1 ? "s" : ""}.
              </p>

              <div style={{ maxHeight: 220, overflowY: "auto", marginBottom: 16, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      <th style={{ padding: "8px 14px", textAlign: "left", fontWeight: 700, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Invoice</th>
                      <th style={{ padding: "8px 14px", textAlign: "left", fontWeight: 700, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Buyer</th>
                      <th style={{ padding: "8px 14px", textAlign: "right", fontWeight: 700, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Value</th>
                      <th style={{ padding: "8px 14px", textAlign: "right", fontWeight: 700, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Advance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoices.map((inv, idx) => (
                      <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px 14px", fontWeight: 600, color: "#1e293b" }}>{inv.id}</td>
                        <td style={{ padding: "8px 14px", color: "#64748b" }}>{inv.buyerName}</td>
                        <td style={{ padding: "8px 14px", textAlign: "right", color: "#1e293b" }}>{formatCurrency(details[idx].faceValue, 2)}</td>
                        <td style={{ padding: "8px 14px", textAlign: "right", fontWeight: 600, color: "#065f46" }}>{formatCurrency(details[idx].advanceAmount, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, marginBottom: 20, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Invoice Value</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(totalVal, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Advance ({(lenderSettings.advanceRate * 100).toFixed(0)}%)</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(totalAdv, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Estimated Fees</span>
                  <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(totalFee, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 2px", fontSize: 14 }}>
                  <span style={{ fontWeight: 700, color: "#1e293b" }}>Total You Receive</span>
                  <span style={{ fontWeight: 700, color: "#065f46", fontSize: 16 }}>{formatCurrency(totalNet, 2)}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  onClick={() => setShowMultiConfirm(false)}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { selectedInvoices.forEach((inv) => requestFinancing(inv.id)); setSelectedIds(new Set()); setShowMultiConfirm(false); }}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: "#3b82f6", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                  onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
                  onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
                >
                  Confirm ({selectedInvoices.length})
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Batch Finance Confirmation Modal */}
      {showBatchConfirm && (() => {
        const batchDetails = fundable.map((i) => calculateFinancingDetails(i, lenderSettings));
        const totalVal = batchDetails.reduce((s, d) => s + d.faceValue, 0);
        const totalAdv = batchDetails.reduce((s, d) => s + d.advanceAmount, 0);
        const totalFee = batchDetails.reduce((s, d) => s + d.discountFee, 0);
        const totalNet = batchDetails.reduce((s, d) => s + d.netAmount, 0);
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100 }}>
            <div style={{ background: "#fff", borderRadius: 16, maxWidth: 520, width: "92%", padding: 32, fontFamily: "Inter, sans-serif" }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700, color: "#1e293b" }}>Finance All Eligible Invoices</h3>
              <p style={{ margin: "0 0 20px", fontSize: 13, color: "#64748b" }}>
                This will finance {fundable.length} invoice{fundable.length > 1 ? "s" : ""} in a single batch.
              </p>

              <div style={{ maxHeight: 180, overflowY: "auto", marginBottom: 16 }}>
                {fundable.map((inv) => (
                  <div key={inv.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #f1f5f9" }}>
                    <span style={{ color: "#1e293b", fontWeight: 600 }}>{inv.id}</span>
                    <span style={{ color: "#64748b" }}>{inv.buyerName}</span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(inv.totalValue, 2)}</span>
                  </div>
                ))}
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, marginBottom: 20, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Invoice Value</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(totalVal, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Advance ({(lenderSettings.advanceRate * 100).toFixed(0)}%)</span>
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>{formatCurrency(totalAdv, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ color: "#64748b" }}>Total Estimated Fees</span>
                  <span style={{ fontWeight: 600, color: "#e11d48" }}>-{formatCurrency(totalFee, 2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 2px", fontSize: 14 }}>
                  <span style={{ fontWeight: 700, color: "#1e293b" }}>Total You Receive</span>
                  <span style={{ fontWeight: 700, color: "#065f46", fontSize: 16 }}>{formatCurrency(totalNet, 2)}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  onClick={() => setShowBatchConfirm(false)}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { batchFinance(); setShowBatchConfirm(false); }}
                  style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: "#1e40af", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                >
                  Finance All ({fundable.length})
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const th = { padding: "10px 14px", textAlign: "left", fontWeight: 700, color: "#64748b", borderBottom: "2px solid #e2e8f0", whiteSpace: "nowrap" };
const td = { padding: "10px 14px", color: "#1e293b" };

function TooltipHeader({ label, tooltip }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, position: "relative" }}>
      {label}
      <span
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 16, height: 16, borderRadius: "50%", background: "#e2e8f0",
          color: "#64748b", fontSize: 10, fontWeight: 700, cursor: "help", flexShrink: 0,
        }}
      >
        i
      </span>
      {show && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)",
          zIndex: 10, background: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          padding: "8px 12px", borderRadius: 8, maxWidth: 220, fontSize: 12,
          color: "#475569", lineHeight: 1.5, whiteSpace: "normal", fontWeight: 400,
          border: "1px solid #e2e8f0",
        }}>
          {tooltip}
        </div>
      )}
    </span>
  );
}

function RiskBadge({ score }) {
  const bg = score >= 70 ? "#d1fae5" : score >= 40 ? "#fef3c7" : "#fee2e2";
  const color = score >= 70 ? "#065f46" : score >= 40 ? "#92400e" : "#991b1b";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      minWidth: 34, height: 26, borderRadius: 8, padding: "0 8px",
      background: bg, fontWeight: 700, fontSize: 12, color,
    }}>
      {score}
    </span>
  );
}
