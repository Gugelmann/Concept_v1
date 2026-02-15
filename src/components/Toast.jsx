import { useState, useEffect, useRef } from "react";
import { useLending } from "../context/LendingContext";

const typeColors = {
  payment_received: { bg: "#10b981", icon: "\uD83D\uDCB3" },
  cargo_released: { bg: "#10b981", icon: "\uD83D\uDE9A" },
  financing_approved: { bg: "#10b981", icon: "\u2705" },
  invoice_settled: { bg: "#10b981", icon: "\uD83D\uDCB0" },
  buyer_approved: { bg: "#10b981", icon: "\uD83D\uDC64" },
  financing_requested: { bg: "#3b82f6", icon: "\uD83D\uDCE4" },
  financing_declined: { bg: "#ef4444", icon: "\u274C" },
};

export default function Toast() {
  const { notifications, markAsRead } = useLending();
  const [visible, setVisible] = useState(null);
  const shownRef = useRef(new Set());

  useEffect(() => {
    const unread = notifications.find((n) => !n.read && !shownRef.current.has(n.id));
    if (!unread) return;

    shownRef.current.add(unread.id);
    setVisible(unread);
    markAsRead(unread.id);

    const timer = setTimeout(() => setVisible(null), 4000);
    return () => clearTimeout(timer);
  }, [notifications, markAsRead]);

  if (!visible) return null;

  const colors = typeColors[visible.type] || { bg: "#3b82f6", icon: "\uD83D\uDD14" };

  return (
    <div style={{
      position: "fixed", bottom: 24, right: 24, zIndex: 9999,
      maxWidth: 400, minWidth: 300,
      background: colors.bg, color: "#fff",
      borderRadius: 12, padding: "14px 18px",
      boxShadow: "0 8px 30px rgba(0,0,0,0.2)",
      display: "flex", alignItems: "center", gap: 12,
      animation: "toast-slide-in 0.3s ease-out",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    }}>
      <span style={{ fontSize: 20, flexShrink: 0 }}>{colors.icon}</span>
      <div style={{ flex: 1, fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
        {visible.message}
      </div>
      <button
        onClick={() => setVisible(null)}
        style={{ background: "none", border: "none", color: "rgba(255,255,255,0.7)", fontSize: 18, cursor: "pointer", padding: 0, lineHeight: 1, flexShrink: 0 }}
      >
        &times;
      </button>
      <style>{`
        @keyframes toast-slide-in {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
