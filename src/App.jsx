import { useState, useRef, useEffect } from "react";
import { Routes, Route, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LendingProvider, useLending } from "./context/LendingContext";
import SupplierDashboard from "./pages/SupplierDashboard";
import BuyerDashboard from "./pages/BuyerDashboard";
import FunderDashboard from "./pages/FunderDashboard";
import CarrierDashboard from "./pages/CarrierDashboard";
import FieldMapping from "./pages/FieldMapping";
import ShipperOnboarding from "./pages/ShipperOnboarding";
import Toast from "./components/Toast";

const navItems = [
  { path: "/", label: "Shipper", desc: "Shipper View", icon: "S" },
  { path: "/buyer", label: "Buyer", desc: "Debtor View", icon: "B" },
  { path: "/funder", label: "Funder", desc: "Lender View", icon: "F" },
  { path: "/carrier", label: "Carrier", desc: "Release & Delivery", icon: "C" },
  { path: "/mapping", label: "Data Map", desc: "TMS/ERP/Lender", icon: "M" },
];

const notifTypeStyles = {
  financing_requested: { icon: "\uD83D\uDCE4", color: "#c2410c" },
  financing_approved: { icon: "\u2705", color: "#065f46" },
  financing_declined: { icon: "\u274C", color: "#dc2626" },
  invoice_settled: { icon: "\uD83D\uDCB0", color: "#1e40af" },
  buyer_approved: { icon: "\uD83D\uDC64", color: "#7c3aed" },
  payment_received: { icon: "\uD83D\uDCB3", color: "#065f46" },
  cargo_released: { icon: "\uD83D\uDE9A", color: "#065f46" },
};

function AppShell() {
  const { resetDemo, setOnboarding, notifications, markAsRead, markAllRead } = useLending();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [notifOpen]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: "#0f172a", color: "#e2e8f0", display: "flex", flexDirection: "column",
        padding: "20px 0", flexShrink: 0,
      }}>
        {/* Brand */}
        <div style={{ padding: "0 20px", marginBottom: 32 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#fff", letterSpacing: -0.5 }}>
            Rhofin
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Keeping Supply Chains in Flow
          </div>
        </div>

        {/* Nav Links */}
        <nav style={{ flex: 1 }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 20px", textDecoration: "none",
                  background: isActive ? "#1e293b" : "transparent",
                  borderLeft: isActive ? "3px solid #3b82f6" : "3px solid transparent",
                  color: isActive ? "#fff" : "#94a3b8",
                  transition: "all 0.15s",
                }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: isActive ? "#3b82f6" : "#1e293b",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: 14, color: "#fff",
                }}>
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>{item.desc}</div>
                </div>
              </NavLink>
            );
          })}
        </nav>

        {/* Reset Button */}
        <div style={{ padding: "0 20px" }}>
          <button
            onClick={resetDemo}
            style={{
              width: "100%", padding: "10px 16px", borderRadius: 8,
              background: "#1e293b", border: "1px solid #334155",
              color: "#94a3b8", fontWeight: 600, fontSize: 13,
              cursor: "pointer", transition: "all 0.15s",
            }}
            onMouseEnter={(e) => { e.target.style.background = "#ef4444"; e.target.style.color = "#fff"; e.target.style.borderColor = "#ef4444"; }}
            onMouseLeave={(e) => { e.target.style.background = "#1e293b"; e.target.style.color = "#94a3b8"; e.target.style.borderColor = "#334155"; }}
          >
            Reset Demo
          </button>
          <div style={{ fontSize: 10, color: "#475569", textAlign: "center", marginTop: 8 }}>
            Resets all data to initial state
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, background: "#f8fafc", padding: 32, overflow: "auto", position: "relative" }}>
        {/* Notification Bell */}
        <div ref={notifRef} style={{ position: "absolute", top: 24, right: 32, zIndex: 900 }}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            style={{
              position: "relative", width: 40, height: 40, borderRadius: 10,
              background: notifOpen ? "#eff6ff" : "#fff", border: "1px solid #e2e8f0",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            }}
            aria-label="Notifications"
          >
            &#128276;
            {unreadCount > 0 && (
              <span style={{
                position: "absolute", top: -4, right: -4, minWidth: 18, height: 18,
                borderRadius: 99, background: "#ef4444", color: "#fff",
                fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center",
                justifyContent: "center", padding: "0 4px", border: "2px solid #f8fafc",
              }}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Panel */}
          {notifOpen && (
            <div style={{
              position: "absolute", top: 48, right: 0, width: 380, maxHeight: 480,
              background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0",
              boxShadow: "0 8px 30px rgba(0,0,0,0.12)", overflow: "hidden",
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            }}>
              {/* Header */}
              <div style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "14px 18px", borderBottom: "1px solid #e2e8f0",
              }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
                  Notifications
                  {unreadCount > 0 && <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b", marginLeft: 6 }}>({unreadCount} new)</span>}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllRead()}
                    style={{ background: "none", border: "none", color: "#3b82f6", cursor: "pointer", fontSize: 12, fontWeight: 600, padding: 0 }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notification list */}
              <div style={{ maxHeight: 420, overflowY: "auto" }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 32, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 50).map((n) => {
                    const style = notifTypeStyles[n.type] || { icon: "\uD83D\uDD14", color: "#64748b" };
                    return (
                      <div
                        key={n.id}
                        onClick={() => { if (!n.read) markAsRead(n.id); }}
                        style={{
                          display: "flex", gap: 12, padding: "12px 18px",
                          borderBottom: "1px solid #f1f5f9", cursor: n.read ? "default" : "pointer",
                          background: n.read ? "#fff" : "#f8fafc",
                        }}
                      >
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: n.read ? "#f1f5f9" : "#eff6ff",
                          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
                        }}>
                          {style.icon}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, color: "#1e293b", fontWeight: n.read ? 400 : 600, lineHeight: 1.4 }}>
                            {n.message}
                          </div>
                          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3 }}>
                            {formatTimeAgo(n.timestamp)}
                          </div>
                        </div>
                        {!n.read && (
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3b82f6", flexShrink: 0, marginTop: 4 }} />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <Routes>
          <Route path="/" element={<SupplierDashboard />} />
          <Route path="/buyer" element={<BuyerDashboard />} />
          <Route path="/funder" element={<FunderDashboard />} />
          <Route path="/carrier" element={<CarrierDashboard />} />
          <Route path="/onboarding" element={<ShipperOnboarding />} />
          <Route path="/mapping" element={<FieldMapping />} />
        </Routes>
      </main>
      <Toast />
    </div>
  );
}

function formatTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function App() {
  return (
    <LendingProvider>
      <AppShell />
    </LendingProvider>
  );
}
