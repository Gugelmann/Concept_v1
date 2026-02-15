import { useState } from "react";
import { useLending } from "../context/LendingContext";
import InvoiceDetail from "../components/InvoiceDetail";
import { formatCurrency, formatCurrencyCompact } from "../utils/formatCurrency";

const shipmentColors = {
  at_warehouse: { bg: "#f1f5f9", color: "#475569", label: "At Warehouse" },
  in_transit: { bg: "#fef3c7", color: "#92400e", label: "In Transit" },
  delivered: { bg: "#d1fae5", color: "#065f46", label: "Delivered" },
};

export default function BuyerDashboard() {
  const { invoices, approveInvoice, simulatePayment } = useLending();
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedBuyer, setSelectedBuyer] = useState("all");
  const [noaChecked, setNoaChecked] = useState({});

  const buyerNames = [...new Set(invoices.map((i) => i.buyerName))];

  const filtered = selectedBuyer === "all"
    ? invoices
    : invoices.filter((i) => i.buyerName === selectedBuyer);

  // Awaiting buyer confirmation (shipper has requested, buyer must confirm + acknowledge NOA)
  const awaitingBuyer = filtered.filter((i) => i.status === "awaiting_buyer");
  // Confirmed by buyer (pending_approval, financed, settled)
  const confirmed = filtered.filter(
    (i) => i.status === "pending_approval" || i.status === "financed" || i.status === "settled"
  );

  // Summary counts
  const totalPending = awaitingBuyer.length;
  const totalConfirmed = confirmed.length;
  const totalValue = awaitingBuyer.reduce((s, i) => s + i.totalValue, 0);
  const confirmedValue = confirmed.reduce((s, i) => s + i.totalValue, 0);

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#1e293b" }}>Buyer Dashboard</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: 14 }}>
          Review and approve supplier invoices to enable financing
        </p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <SummaryCard label="Awaiting Your Confirmation" value={totalPending} sub={`${formatCurrencyCompact(totalValue)} total value`} color="#7c3aed" bg="#f5f3ff" />
        <SummaryCard label="Confirmed" value={totalConfirmed} sub={`${formatCurrencyCompact(confirmedValue)} total value`} color="#065f46" bg="#ecfdf5" />
        <SummaryCard label="Financed" value={filtered.filter((i) => i.status === "financed").length} sub="Active advances" color="#1e40af" bg="#eff6ff" />
        <SummaryCard label="Settled" value={filtered.filter((i) => i.status === "settled").length} sub="Completed" color="#475569" bg="#f8fafc" />
      </div>

      {/* Buyer filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        <button onClick={() => setSelectedBuyer("all")} style={filterBtn(selectedBuyer === "all")}>All Buyers</button>
        {buyerNames.map((name) => (
          <button key={name} onClick={() => setSelectedBuyer(name)} style={filterBtn(selectedBuyer === name)}>{name}</button>
        ))}
      </div>

      {/* Shipper Requested — Awaiting Your Confirmation */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Shipper Requested — Awaiting Your Confirmation</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              {totalPending > 0
                ? `${totalPending} invoice${totalPending !== 1 ? "s" : ""} selected by the shipper for financing — confirm and acknowledge the NOA`
                : "No invoices awaiting your confirmation"}
            </p>
          </div>
          {totalPending > 0 && (
            <span style={{ padding: "4px 12px", borderRadius: 99, background: "#f5f3ff", color: "#7c3aed", fontWeight: 700, fontSize: 13 }}>
              {totalPending} awaiting
            </span>
          )}
        </div>

        {totalPending === 0 ? (
          <div style={{ padding: 36, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>&#9989;</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>No pending confirmations</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>When the shipper selects invoices for financing, they will appear here for your confirmation.</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {awaitingBuyer.map((inv) => {
              const ba = inv.assignedBankAccount;
              const isChecked = noaChecked[inv.id] || false;
              return (
                <div key={inv.id} style={{ borderRadius: 14, border: "2px solid #7c3aed", background: "#fff", overflow: "hidden", boxShadow: "0 2px 8px rgba(124,58,237,0.1)" }}>
                  {/* NOA Header */}
                  <div style={{ background: "linear-gradient(135deg, #7c3aed, #6d28d9)", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ color: "#fff", fontWeight: 700, fontSize: 14 }}>
                      Notice of Assignment — {inv.noaReference}
                    </div>
                    <span style={{ padding: "3px 10px", borderRadius: 99, background: "rgba(255,255,255,0.2)", color: "#fff", fontSize: 11, fontWeight: 600 }}>
                      Shipper Requested
                    </span>
                  </div>

                  <div style={{ padding: "20px 20px 18px" }}>
                    {/* Invoice & Amount Row */}
                    <div style={{ display: "flex", gap: 24, marginBottom: 16, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 2 }}>INVOICE</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>{inv.id}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 2 }}>SHIPPER</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>{inv.supplierName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 2 }}>FULL AMOUNT</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>{formatCurrency(inv.totalValue)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 2 }}>DUE DATE</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>{inv.dueDate}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 2 }}>TERMS</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>{inv.paymentTerms}</div>
                      </div>
                    </div>

                    {/* Bank Account Card */}
                    <div style={{ background: "#f5f3ff", borderRadius: 10, padding: 16, border: "1px solid #e9d5ff", marginBottom: 12 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#7c3aed", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Pay To — Assigned Account
                      </div>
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
                    </div>

                    {/* Warning */}
                    <div style={{ background: "#fef2f2", borderRadius: 8, padding: "8px 14px", marginBottom: 14, border: "1px solid #fecaca", fontSize: 12, color: "#dc2626", fontWeight: 600 }}>
                      Do NOT pay to the shipper&apos;s original account. All payments must go to the assigned account above.
                    </div>

                    {/* Checkbox + Button */}
                    {/* Cash Against Documents info */}
                    <div style={{ background: "#eff6ff", borderRadius: 8, padding: "8px 14px", marginBottom: 14, border: "1px solid #bfdbfe", fontSize: 12, color: "#1e40af", lineHeight: 1.5 }}>
                      <strong>Cash Against Documents / Cargo:</strong> Upon your payment confirmation, a release code will be issued to the carrier to release the cargo. Goods remain held until payment is verified.
                    </div>

                    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", fontSize: 13, color: "#475569", marginBottom: 14, lineHeight: 1.5 }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => setNoaChecked((prev) => ({ ...prev, [inv.id]: !prev[inv.id] }))}
                        style={{ marginTop: 3, width: 16, height: 16, accentColor: "#7c3aed", flexShrink: 0 }}
                      />
                      <span>
                        I confirm I will pay <strong>{formatCurrency(inv.totalValue)}</strong> to the assigned account on or before <strong>{inv.dueDate}</strong>. I understand that cargo will be held until payment is received and verified.
                      </span>
                    </label>

                    <button
                      onClick={() => { approveInvoice(inv.id); setNoaChecked((prev) => ({ ...prev, [inv.id]: false })); }}
                      disabled={!isChecked}
                      style={{
                        padding: "10px 24px", borderRadius: 10, border: "none",
                        background: isChecked ? "#7c3aed" : "#e2e8f0",
                        color: isChecked ? "#fff" : "#94a3b8",
                        fontWeight: 700, fontSize: 14, cursor: isChecked ? "pointer" : "not-allowed",
                        transition: "all 0.15s",
                      }}
                    >
                      Confirm &amp; Authorize Cargo Release
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmed Invoices */}
      <div style={{ marginBottom: 28 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 14px", color: "#1e293b" }}>Confirmed Invoices</h3>

        {confirmed.length === 0 ? (
          <div style={{ padding: 36, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>No confirmed invoices yet. Confirm shipper requests above to see them here.</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {confirmed.map((inv) => {
              const sh = shipmentColors[inv.shipmentStatus];
              const isFinanced = inv.status === "financed" || inv.status === "pending_approval";
              const isSettled = inv.status === "settled";

              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInvoice(inv.id)}
                  style={{
                    borderRadius: 12, background: "#fff",
                    border: isSettled ? "2px solid #6ee7b7" : "1px solid #e2e8f0",
                    cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    overflow: "hidden",
                  }}
                >
                  {/* Cargo hold banner */}
                  {inv.paymentTrigger === "Payment Required for Cargo Release" && !isSettled && inv.thirdPartyControl && (
                    <div style={{ background: "#fff7ed", borderBottom: "1px solid #fed7aa", padding: "10px 20px", display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 14, flexShrink: 0 }}>{"\u26A0\uFE0F"}</span>
                      <div style={{ fontSize: 12, color: "#92400e", fontWeight: 600, lineHeight: 1.4 }}>
                        Cargo is held by <strong>{inv.thirdPartyControl.controllingParty}</strong> at <strong>{inv.thirdPartyControl.warehouseLocation}</strong>. Payment is required to trigger cargo release.
                      </div>
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 20px" }}>
                    {/* Status icon */}
                    <div style={{
                      width: 40, height: 40, borderRadius: "50%",
                      background: isSettled ? "#d1fae5" : isFinanced ? "#dbeafe" : "#ecfdf5",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 18, flexShrink: 0,
                    }}>
                      {isSettled ? "\u2705" : isFinanced ? "\uD83D\uDCB0" : "\u2714\uFE0F"}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{inv.id}</span>
                        <span style={{ padding: "2px 10px", borderRadius: 99, background: sh.bg, color: sh.color, fontWeight: 600, fontSize: 11 }}>{sh.label}</span>
                        {isFinanced && <span style={{ padding: "2px 10px", borderRadius: 99, background: "#dbeafe", color: "#1e40af", fontWeight: 600, fontSize: 11 }}>Financed</span>}
                        {isSettled && <span style={{ padding: "2px 10px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 600, fontSize: 11 }}>Settled</span>}
                        {inv.status === "pending_approval" && <span style={{ padding: "2px 10px", borderRadius: 99, background: "#fff7ed", color: "#c2410c", fontWeight: 600, fontSize: 11 }}>Awaiting Funder</span>}
                        {inv.noaStatus === "acknowledged" && <span style={{ padding: "2px 10px", borderRadius: 99, background: "#f5f3ff", color: "#7c3aed", fontWeight: 600, fontSize: 11 }}>NOA Acknowledged</span>}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        PO: {inv.poNumber} | {inv.buyerName} | {inv.origin} &rarr; {inv.destination}
                      </div>
                    </div>

                    {/* Value */}
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{formatCurrency(inv.totalValue)}</div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{inv.paymentTerms}</div>
                    </div>
                  </div>

                  {/* Payment Flow Stepper */}
                  {!isSettled && inv.paymentTrigger === "Payment Required for Cargo Release" && (
                    <div style={{ borderTop: "1px solid #f1f5f9", padding: "16px 20px" }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 }}>Payment Flow</div>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
                        {/* Step 1 */}
                        {(() => {
                          const done = inv.noaStatus === "acknowledged";
                          return (
                            <div style={{ flex: 1, textAlign: "center" }}>
                              <div style={{
                                width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px",
                                background: done ? "#d1fae5" : "#f1f5f9",
                                border: done ? "2px solid #10b981" : "2px solid #cbd5e1",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 14, color: done ? "#065f46" : "#94a3b8",
                              }}>
                                {done ? "\u2713" : "1"}
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 600, color: done ? "#065f46" : "#64748b" }}>Acknowledge Assignment</div>
                              {done && <div style={{ fontSize: 10, color: "#10b981", marginTop: 2 }}>{"\u2705"} Complete</div>}
                            </div>
                          );
                        })()}
                        {/* Connector 1→2 */}
                        <div style={{ width: 40, height: 2, background: inv.noaStatus === "acknowledged" ? "#10b981" : "#e2e8f0", marginTop: 16, flexShrink: 0 }} />
                        {/* Step 2 */}
                        {(() => {
                          const prev = inv.noaStatus === "acknowledged";
                          const active = prev && !isSettled;
                          return (
                            <div style={{ flex: 1, textAlign: "center" }}>
                              <div style={{
                                width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px",
                                background: active ? "#eff6ff" : "#f1f5f9",
                                border: active ? "2px solid #3b82f6" : "2px solid #cbd5e1",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 14, color: active ? "#1e40af" : "#94a3b8",
                              }}>
                                2
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 600, color: active ? "#1e40af" : "#64748b" }}>Pay to Rhofin Trust Account</div>
                              {active && inv.assignedBankAccount && (
                                <div style={{ marginTop: 6, padding: "6px 10px", borderRadius: 6, background: "#eff6ff", border: "1px solid #93c5fd", fontSize: 10, color: "#1e40af", textAlign: "left", lineHeight: 1.5 }}>
                                  <div>{inv.assignedBankAccount.bankName}</div>
                                  <div style={{ fontFamily: "monospace" }}>Acct: {inv.assignedBankAccount.accountNumber}</div>
                                  <div style={{ fontFamily: "monospace" }}>Ref: {inv.assignedBankAccount.reference}</div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        {/* Connector 2→3 */}
                        <div style={{ width: 40, height: 2, background: "#e2e8f0", marginTop: 16, flexShrink: 0 }} />
                        {/* Step 3 */}
                        <div style={{ flex: 1, textAlign: "center" }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px",
                            background: "#f1f5f9", border: "2px solid #cbd5e1",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 14, color: "#94a3b8",
                          }}>
                            3
                          </div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8" }}>Receive Release Code & Cargo</div>
                          <div style={{ fontSize: 10, color: "#cbd5e1", marginTop: 2 }}>Pending payment</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Settled stepper (completed) */}
                  {isSettled && inv.paymentTrigger !== "Payment Required for Cargo Release" ? null : isSettled && (
                    <div style={{ borderTop: "1px solid #f1f5f9", padding: "16px 20px" }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 }}>Payment Flow — Complete</div>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
                        <div style={{ flex: 1, textAlign: "center" }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px", background: "#d1fae5", border: "2px solid #10b981", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#065f46" }}>{"\u2713"}</div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#065f46" }}>Assignment Acknowledged</div>
                        </div>
                        <div style={{ width: 40, height: 2, background: "#10b981", marginTop: 16, flexShrink: 0 }} />
                        <div style={{ flex: 1, textAlign: "center" }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px", background: "#d1fae5", border: "2px solid #10b981", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#065f46" }}>{"\u2713"}</div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#065f46" }}>Payment Made</div>
                        </div>
                        <div style={{ width: 40, height: 2, background: "#10b981", marginTop: 16, flexShrink: 0 }} />
                        <div style={{ flex: 1, textAlign: "center" }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", margin: "0 auto 8px", background: "#d1fae5", border: "2px solid #10b981", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#065f46" }}>{"\u2713"}</div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#065f46" }}>Cargo Released</div>
                          {inv.releaseCode && (
                            <div style={{ marginTop: 4, padding: "4px 8px", borderRadius: 6, background: "#ecfdf5", border: "1px solid #6ee7b7", fontSize: 10, fontFamily: "monospace", fontWeight: 700, color: "#065f46" }}>
                              {inv.releaseCode}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Payment reminder banner for acknowledged NOA */}
                  {inv.noaStatus === "acknowledged" && inv.assignedBankAccount && !isSettled && !inv.paymentTrigger?.startsWith("Payment Required") && (
                    <div style={{ background: "#ecfdf5", borderTop: "1px solid #6ee7b7", padding: "10px 20px", display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 14, flexShrink: 0 }}>{"\u26A0\uFE0F"}</span>
                      <div style={{ fontSize: 12, color: "#065f46", lineHeight: 1.4 }}>
                        <strong>Payment for this invoice must be made to:</strong> {inv.assignedBankAccount.bankName} | Acct: <span style={{ fontFamily: "monospace" }}>{inv.assignedBankAccount.accountNumber}</span> | Routing: <span style={{ fontFamily: "monospace" }}>{inv.assignedBankAccount.routingNumber}</span> | Ref: <span style={{ fontFamily: "monospace" }}>{inv.assignedBankAccount.reference}</span> | Due: <strong>{inv.dueDate}</strong>.
                        <span style={{ color: "#dc2626", fontWeight: 700 }}> Do NOT pay to the shipper&apos;s original account.</span>
                      </div>
                    </div>
                  )}

                  {/* Simulate Payment button for financed invoices */}
                  {(inv.status === "financed" || (inv.noaStatus === "acknowledged" && inv.status === "pending_approval")) && (
                    <div style={{ borderTop: "1px solid #e2e8f0", padding: "12px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); simulatePayment(inv.id); }}
                          style={{
                            padding: "8px 20px", borderRadius: 8, border: "none",
                            background: "#10b981", color: "#fff", fontWeight: 700,
                            fontSize: 13, cursor: "pointer",
                          }}
                          onMouseEnter={(e) => { e.target.style.background = "#059669"; }}
                          onMouseLeave={(e) => { e.target.style.background = "#10b981"; }}
                        >
                          Simulate Payment
                        </button>
                        <span style={{ fontSize: 11, color: "#94a3b8" }}>(Demo)</span>
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 6, lineHeight: 1.4 }}>
                        Upon payment confirmation, a release code will be issued to <strong style={{ color: "#1e293b" }}>{inv.carrierName}</strong> authorizing immediate cargo release to your facility.
                      </div>
                    </div>
                  )}

                  {/* Settled: Paid badge + release code (fallback for non-cargo-hold invoices) */}
                  {isSettled && !(inv.paymentTrigger === "Payment Required for Cargo Release") && (
                    <div style={{ borderTop: "1px solid #6ee7b7", padding: "12px 20px", display: "flex", alignItems: "center", gap: 16 }}>
                      <span style={{ padding: "4px 14px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 700, fontSize: 13 }}>
                        Paid &#10003;
                      </span>
                      {inv.releaseCode && (
                        <div style={{
                          padding: "6px 16px", borderRadius: 8,
                          background: "#ecfdf5", border: "1px solid #6ee7b7",
                          display: "flex", alignItems: "center", gap: 8,
                        }}>
                          <span style={{ fontSize: 12, color: "#065f46", fontWeight: 600 }}>Release Code:</span>
                          <span style={{ fontFamily: "'Courier New', monospace", fontSize: 15, fontWeight: 800, color: "#065f46", letterSpacing: 1 }}>
                            {inv.releaseCode}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedInvoice && (
        <InvoiceDetail invoiceId={selectedInvoice} onClose={() => setSelectedInvoice(null)} showActions="buyer" />
      )}
    </div>
  );
}

function SummaryCard({ label, value, sub, color, bg }) {
  return (
    <div style={{ padding: 18, borderRadius: 12, background: bg, border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function filterBtn(active) {
  return {
    padding: "8px 16px", borderRadius: 8, border: "1px solid",
    borderColor: active ? "#3b82f6" : "#e2e8f0",
    background: active ? "#eff6ff" : "#fff",
    color: active ? "#1e40af" : "#64748b",
    fontWeight: 600, fontSize: 13, cursor: "pointer",
  };
}

const thStyle = { padding: "10px 14px", textAlign: "left", fontWeight: 700, color: "#c2410c", borderBottom: "2px solid #fed7aa", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 14px", color: "#1e293b" };
