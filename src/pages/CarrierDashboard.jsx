import { useState } from "react";
import { useLending } from "../context/LendingContext";
import InvoiceDetail from "../components/InvoiceDetail";
import { formatCurrency } from "../utils/formatCurrency";

const shipmentColors = {
  at_warehouse: { bg: "#f1f5f9", color: "#475569", label: "At Warehouse" },
  in_transit: { bg: "#fef3c7", color: "#92400e", label: "In Transit" },
  delivered: { bg: "#d1fae5", color: "#065f46", label: "Delivered" },
};

export default function CarrierDashboard() {
  const { invoices, releaseCargo } = useLending();
  const [selectedCarrier, setSelectedCarrier] = useState("all");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [releaseModal, setReleaseModal] = useState(null);

  const carrierNames = [...new Set(invoices.map((i) => i.carrierName))];

  const filtered = selectedCarrier === "all"
    ? invoices
    : invoices.filter((i) => i.carrierName === selectedCarrier);

  // Three categories
  const cargoReleased = filtered.filter((i) => i.status === "settled" && i.cargoReleased);
  const readyToRelease = filtered.filter((i) => i.status === "settled" && !i.cargoReleased && i.releaseCode);
  const awaitingPayment = filtered.filter((i) => i.status !== "settled");

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#1e293b" }}>Carrier Dashboard</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: 14 }}>
          Track shipments, view release codes, and manage deliveries
        </p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <div style={{ padding: 18, borderRadius: 12, background: "#ecfdf5", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>Cargo Released</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#065f46" }}>{cargoReleased.length}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Transaction complete</div>
        </div>
        <div style={{ padding: 18, borderRadius: 12, background: "#eff6ff", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>Ready to Release</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#1e40af" }}>{readyToRelease.length}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Payment received — release pending</div>
        </div>
        <div style={{ padding: 18, borderRadius: 12, background: "#fffbeb", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>Awaiting Payment</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#92400e" }}>{awaitingPayment.length}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Release pending payment</div>
        </div>
        <div style={{ padding: 18, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>Total Shipments</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#475569" }}>{filtered.length}</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Across all statuses</div>
        </div>
      </div>

      {/* Carrier filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        <button onClick={() => setSelectedCarrier("all")} style={filterBtn(selectedCarrier === "all")}>All Carriers</button>
        {carrierNames.map((name) => (
          <button key={name} onClick={() => setSelectedCarrier(name)} style={filterBtn(selectedCarrier === name)}>{name}</button>
        ))}
      </div>

      {/* Ready to Release — Payment received, cargo not yet released */}
      {readyToRelease.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Ready to Release</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              Payment received — verify release code and release cargo
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {readyToRelease.map((inv) => (
              <div key={inv.id} style={{ borderRadius: 14, border: "2px solid #10b981", background: "#fff", overflow: "hidden", boxShadow: "0 2px 8px rgba(16,185,129,0.1)" }}>
                <div style={{ padding: "20px 24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 16, color: "#1e293b" }}>{inv.id}</span>
                        <span style={{ padding: "3px 10px", borderRadius: 99, background: "#dbeafe", color: "#1e40af", fontWeight: 600, fontSize: 11 }}>Payment Received</span>
                      </div>
                      <div style={{ fontSize: 13, color: "#64748b" }}>
                        {inv.carrierName} ({inv.carrierScac}) | {inv.trackingNumber} | {inv.origin} &rarr; {inv.destination}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700, fontSize: 16, color: "#1e293b" }}>{formatCurrency(inv.totalValue)}</div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{inv.paymentTerms}</div>
                    </div>
                  </div>

                  {/* Release Code Box */}
                  <div style={{
                    borderRadius: 12, border: "2px solid #10b981", background: "#ecfdf5",
                    padding: "20px 24px", textAlign: "center", marginBottom: 16,
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#047857", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 8 }}>
                      Release Code
                    </div>
                    <div style={{ fontFamily: "'Courier New', monospace", fontSize: 24, fontWeight: 800, color: "#065f46", letterSpacing: 2 }}>
                      {inv.releaseCode}
                    </div>
                  </div>

                  <button
                    onClick={() => setReleaseModal(inv)}
                    style={{
                      width: "100%", padding: "12px 0", borderRadius: 10,
                      background: "#3b82f6", color: "#fff", border: "none",
                      fontWeight: 700, fontSize: 14, cursor: "pointer",
                    }}
                    onMouseEnter={(e) => { e.target.style.background = "#2563eb"; }}
                    onMouseLeave={(e) => { e.target.style.background = "#3b82f6"; }}
                  >
                    Release Cargo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cargo Released — Transaction complete */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Released Shipments</h3>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
            {cargoReleased.length > 0
              ? `${cargoReleased.length} shipment${cargoReleased.length !== 1 ? "s" : ""} — transaction complete`
              : "No released shipments yet"}
          </p>
        </div>

        {cargoReleased.length === 0 ? (
          <div style={{ padding: 36, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>&#128230;</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>No releases yet</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>Released cargo will appear here once confirmed.</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {cargoReleased.map((inv) => (
              <div
                key={inv.id}
                onClick={() => setSelectedInvoice(inv.id)}
                style={{
                  borderRadius: 12, background: "#ecfdf5", border: "2px solid #6ee7b7",
                  cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px" }}>
                  {/* Success icon */}
                  <div style={{
                    width: 48, height: 48, borderRadius: "50%",
                    background: "#d1fae5", border: "2px solid #6ee7b7",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 22, flexShrink: 0,
                  }}>
                    &#10003;
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: "#065f46" }}>Cargo Released</span>
                      <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>— {inv.id}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#047857" }}>
                      {inv.carrierName} ({inv.carrierScac}) | {inv.trackingNumber}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      {inv.origin} &rarr; {inv.destination}
                      {inv.cargoReleasedDate && <span> | Released: {inv.cargoReleasedDate}</span>}
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{
                      fontFamily: "'Courier New', monospace", fontSize: 14, fontWeight: 800,
                      color: "#065f46", padding: "4px 12px", borderRadius: 8,
                      background: "#d1fae5", marginBottom: 4,
                    }}>
                      {inv.releaseCode}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: "#065f46" }}>Transaction Complete</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Awaiting Payment */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>Awaiting Payment</h3>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
            Shipments pending payment and cargo release authorization
          </p>
        </div>

        {awaitingPayment.length === 0 ? (
          <div style={{ padding: 36, borderRadius: 12, background: "#f8fafc", border: "1px dashed #cbd5e1", textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>All shipments have been paid for.</div>
          </div>
        ) : (
          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  <th style={thStyle}>Shipment</th>
                  <th style={thStyle}>Carrier</th>
                  <th style={thStyle}>Route</th>
                  <th style={thStyle}>Tracking #</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Value</th>
                  <th style={thStyle}>Release</th>
                </tr>
              </thead>
              <tbody>
                {awaitingPayment.map((inv) => {
                  const sh = shipmentColors[inv.shipmentStatus];
                  return (
                    <tr key={inv.id} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer" }} onClick={() => setSelectedInvoice(inv.id)}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600 }}>{inv.id}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>{inv.shipmentId}</div>
                      </td>
                      <td style={tdStyle}>
                        <div>{inv.carrierName}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>{inv.carrierScac}</div>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontSize: 12 }}>{inv.origin}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>&darr; {inv.destination}</div>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontFamily: "monospace", fontSize: 12 }}>{inv.trackingNumber}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ padding: "3px 10px", borderRadius: 99, background: sh.bg, color: sh.color, fontWeight: 600, fontSize: 11 }}>{sh.label}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontWeight: 600 }}>{formatCurrency(inv.totalValue)}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ padding: "4px 10px", borderRadius: 8, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontWeight: 600, fontSize: 11, whiteSpace: "nowrap" }}>
                          Awaiting Payment
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Release Confirmation Modal */}
      {releaseModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100 }}>
          <div style={{ background: "#fff", borderRadius: 16, maxWidth: 480, width: "92%", padding: 32, fontFamily: "Inter, sans-serif" }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700, color: "#1e293b" }}>Confirm Cargo Release</h3>
            <p style={{ margin: "0 0 20px", fontSize: 13, color: "#64748b" }}>
              Has the cargo been picked up or released?
            </p>

            <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, marginBottom: 20, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b" }}>Invoice</span>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{releaseModal.id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b" }}>Carrier</span>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{releaseModal.carrierName} ({releaseModal.carrierScac})</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b" }}>Origin</span>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{releaseModal.origin}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b" }}>Destination</span>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{releaseModal.destination}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, borderBottom: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b" }}>Tracking #</span>
                <span style={{ fontWeight: 600, color: "#1e293b", fontFamily: "monospace" }}>{releaseModal.trackingNumber}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 2px", fontSize: 14 }}>
                <span style={{ color: "#64748b" }}>Release Code</span>
                <span style={{ fontWeight: 800, color: "#065f46", fontFamily: "'Courier New', monospace", fontSize: 16 }}>{releaseModal.releaseCode}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                onClick={() => setReleaseModal(null)}
                style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={() => { releaseCargo(releaseModal.id); setReleaseModal(null); }}
                style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: "#10b981", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
                onMouseEnter={(e) => { e.target.style.background = "#059669"; }}
                onMouseLeave={(e) => { e.target.style.background = "#10b981"; }}
              >
                Confirm Release
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedInvoice && (
        <InvoiceDetail invoiceId={selectedInvoice} onClose={() => setSelectedInvoice(null)} showActions="carrier" />
      )}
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

const thStyle = { padding: "10px 14px", textAlign: "left", fontWeight: 700, color: "#64748b", borderBottom: "2px solid #e2e8f0", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 14px", color: "#1e293b" };
