import { createContext, useContext, useReducer, useCallback } from "react";
import {
  initialInvoices,
  initialAuditTrail,
  buyers,
  supplier,
  defaultLenderSettings,
} from "../data/simulatedData";
import { formatCurrency } from "../utils/formatCurrency";
import { calculateFinancingDetails } from "../utils/feeCalculations";

/* ───────── STATE SHAPE ───────── */
const initialState = {
  invoices: initialInvoices,
  buyers,
  supplier,
  lenderSettings: { ...defaultLenderSettings },
  auditTrail: [...initialAuditTrail],
  notifications: [],
  onboardingComplete: true,
};

/* ───────── NOTIFICATION HELPER ───────── */
let notifCounter = 0;
function mkNotif(type, message) {
  return { id: `notif-${++notifCounter}`, timestamp: new Date().toISOString(), type, message, read: false };
}

/* ───────── REDUCER ───────── */
function lendingReducer(state, action) {
  switch (action.type) {
    /* Shipper requests early payment → status becomes "awaiting_buyer" */
    case "REQUEST_FINANCING": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status !== "pending") return state;
      const wireRef = `WIRE-${invoiceId}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const dateStr = now.split("T")[0].replace(/-/g, "");
      const noaRef = `NOA-${invoiceId}-${dateStr}`;
      const bankAcct = {
        bankName: "Rhofin Trust Account",
        accountNumber: `8742-XXXX-${String(Math.floor(1000 + Math.random() * 9000))}`,
        routingNumber: "021000021",
        reference: noaRef,
      };
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: "awaiting_buyer", wireInstructions: wireRef, wireAcknowledged: false, noaReference: noaRef, noaStatus: "issued", assignedBankAccount: bankAcct } : i
        ),
        notifications: [
          mkNotif("financing_requested", `Financing requested for ${invoiceId} (${formatCurrency(inv.totalValue)}) — awaiting buyer confirmation`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "NOA_ISSUED",
            detail: `Notice of Assignment issued for ${invoiceId} — buyer ${inv.buyerName} notified`,
            actor: "Shipper Portal",
          },
          {
            timestamp: now,
            action: "FINANCING_REQUESTED",
            detail: `Shipper requested financing for ${invoiceId} (${formatCurrency(inv.totalValue)}) — awaiting buyer confirmation`,
            actor: "Shipper Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Funder approves a pending_approval invoice → status becomes "financed" */
    case "APPROVE_FINANCING": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status !== "pending_approval") return state;
      if (inv.noaStatus !== "acknowledged") return state;
      const fd = calculateFinancingDetails(inv, state.lenderSettings);
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId
            ? { ...i, status: "financed", advanceAmount: fd.advanceAmount, discountFee: fd.discountFee, advanceDate: now.split("T")[0], noaIssued: true }
            : i
        ),
        notifications: [
          mkNotif("financing_approved", `Financing approved for ${invoiceId} — ${formatCurrency(fd.advanceAmount, 2)} advance disbursed`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "FINANCING_APPROVED",
            detail: `Funder approved ${invoiceId} — advance ${formatCurrency(fd.advanceAmount, 2)} (${(fd.advanceRate * 100).toFixed(0)}% of ${formatCurrency(fd.faceValue, 2)})`,
            actor: "Funder Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Funder declines a pending_approval invoice → status reverts to "pending" */
    case "DECLINE_FINANCING": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || (inv.status !== "pending_approval" && inv.status !== "awaiting_buyer")) return state;
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: "pending", wireInstructions: null, wireAcknowledged: false, noaReference: null, noaStatus: null, assignedBankAccount: null } : i
        ),
        notifications: [
          mkNotif("financing_declined", `Financing declined for ${invoiceId} (${formatCurrency(inv.totalValue)}) — reverted to pending`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "FINANCING_DECLINED",
            detail: `Funder declined financing request for ${invoiceId} (${formatCurrency(inv.totalValue)}) — reverted to pending`,
            actor: "Funder Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Buyer confirms an awaiting_buyer invoice → acknowledges NOA + moves to pending_approval */
    case "APPROVE_INVOICE": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status !== "awaiting_buyer") return state;
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: "pending_approval", buyerApproved: true, noaStatus: "acknowledged", wireAcknowledged: true } : i
        ),
        notifications: [
          mkNotif("buyer_approved", `${inv.buyerName} confirmed invoice ${invoiceId} and acknowledged NOA (${inv.noaReference}) — awaiting funder approval`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "NOA_ACKNOWLEDGED",
            detail: `${inv.buyerName} acknowledged Notice of Assignment for ${invoiceId} — ref ${inv.noaReference} — will pay ${formatCurrency(inv.totalValue)} to ${inv.assignedBankAccount.bankName}`,
            actor: "Buyer Portal",
          },
          {
            timestamp: now,
            action: "BUYER_CONFIRMED",
            detail: `${inv.buyerName} confirmed invoice ${invoiceId} (${formatCurrency(inv.totalValue)}) — moved to funder approval queue`,
            actor: "Buyer Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Batch-request financing for all eligible invoices → awaiting_buyer */
    case "BATCH_FINANCE": {
      const now = new Date().toISOString();
      const eligible = state.invoices.filter(
        (inv) => inv.status === "pending" && inv.shipmentStatus === "in_transit"
      );
      if (eligible.length === 0) return state;
      const dateStr = now.split("T")[0].replace(/-/g, "");
      const batchData = {};
      eligible.forEach((inv) => {
        const noaRef = `NOA-${inv.id}-${dateStr}`;
        batchData[inv.id] = {
          wireRef: `WIRE-${inv.id}-${String(Math.floor(1000 + Math.random() * 9000))}`,
          noaRef,
          bankAcct: {
            bankName: "Rhofin Trust Account",
            accountNumber: `8742-XXXX-${String(Math.floor(1000 + Math.random() * 9000))}`,
            routingNumber: "021000021",
            reference: noaRef,
          },
        };
      });
      const noaEntries = eligible.map((inv) => ({
        timestamp: now,
        action: "NOA_ISSUED",
        detail: `Notice of Assignment issued for ${inv.id} — buyer ${inv.buyerName} notified`,
        actor: "Shipper Portal",
      }));
      return {
        ...state,
        invoices: state.invoices.map((inv) =>
          batchData[inv.id] ? { ...inv, status: "awaiting_buyer", wireInstructions: batchData[inv.id].wireRef, wireAcknowledged: false, noaReference: batchData[inv.id].noaRef, noaStatus: "issued", assignedBankAccount: batchData[inv.id].bankAcct } : inv
        ),
        auditTrail: [
          ...noaEntries,
          {
            timestamp: now,
            action: "BATCH_FINANCING_REQUESTED",
            detail: `Shipper batch-requested financing for ${eligible.length} invoices (${eligible.map((i) => i.id).join(", ")}) — awaiting buyer confirmation`,
            actor: "Shipper Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Buyer pays early → invoice settled, cargo released */
    case "SETTLE_INVOICE": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      const releaseCode = `REL-${invoiceId}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      return {
        ...state,
        invoices: state.invoices.map((i) => {
          if (i.id !== invoiceId) return i;
          return {
            ...i,
            status: "settled",
            settledDate: now.split("T")[0],
            releaseCode,
            shipmentStatus: "delivered",
            podStatus: true,
            matchType: "3-Way Match (PO + INV + GRN)",
            collateralStatus: "Released to Buyer",
            paymentTrigger: "Standard Net Terms",
            freightAuditStatus: "clean",
          };
        }),
        notifications: [
          mkNotif("invoice_settled", `Invoice ${invoiceId} settled — cargo released (${releaseCode}), funds returned to pool`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "INVOICE_SETTLED",
            detail: `${invoiceId} settled by buyer. Cargo released. Funds returned to pool.`,
            actor: "Settlement Engine",
          },
          {
            timestamp: now,
            action: "RELEASE_CODE_GENERATED",
            detail: `Release code generated for ${inv ? inv.carrierName : "carrier"} — cargo authorized for release (${releaseCode})`,
            actor: "Settlement Engine",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Buyer triggers early payment for priority cargo release */
    case "EARLY_PAY_RELEASE": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      const releaseCode = `REL-${invoiceId}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      return {
        ...state,
        invoices: state.invoices.map((i) => {
          if (i.id !== invoiceId) return i;
          return {
            ...i,
            status: "settled",
            settledDate: now.split("T")[0],
            releaseCode,
            shipmentStatus: "delivered",
            podStatus: true,
            matchType: "3-Way Match (PO + INV + GRN)",
            collateralStatus: "Released to Buyer",
            paymentTrigger: "Standard Net Terms",
          };
        }),
        auditTrail: [
          {
            timestamp: now,
            action: "EARLY_PAY_RELEASE",
            detail: `Buyer paid early for ${invoiceId}. Priority cargo release triggered.`,
            actor: "Buyer Portal",
          },
          {
            timestamp: now,
            action: "RELEASE_CODE_GENERATED",
            detail: `Release code generated for ${inv ? inv.carrierName : "carrier"} — cargo authorized for release (${releaseCode})`,
            actor: "Settlement Engine",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Buyer simulates payment → invoice settled, release code generated */
    case "SIMULATE_PAYMENT": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status === "settled") return state;
      const releaseCode = `RH-${String(Math.floor(1000 + Math.random() * 9000))}`;
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId
            ? { ...i, status: "settled", settledDate: now.split("T")[0], releaseCode, paymentConfirmedDate: now.split("T")[0], cargoReleased: false }
            : i
        ),
        notifications: [
          mkNotif("payment_received", `Payment confirmed for ${invoiceId} — release code issued to carrier`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "PAYMENT_RECEIVED",
            detail: `Payment received for ${invoiceId}. Release code ${releaseCode} generated for carrier ${inv.carrierName}.`,
            actor: "Buyer Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Carrier releases cargo after verifying release code */
    case "RELEASE_CARGO": {
      const { invoiceId } = action.payload;
      const now = new Date().toISOString();
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status !== "settled" || inv.cargoReleased) return state;
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId
            ? { ...i, cargoReleased: true, cargoReleasedDate: now.split("T")[0], shipmentStatus: "delivered", podStatus: true }
            : i
        ),
        notifications: [
          mkNotif("cargo_released", `Cargo for ${invoiceId} has been successfully released. Transaction complete.`),
          ...state.notifications,
        ],
        auditTrail: [
          {
            timestamp: now,
            action: "CARGO_RELEASED",
            detail: `Cargo released for ${invoiceId} by carrier ${inv.carrierName}. Transaction complete.`,
            actor: "Carrier Portal",
          },
          ...state.auditTrail,
        ],
      };
    }

    /* Update shipment status (simulate transit progress) */
    case "UPDATE_SHIPMENT": {
      const { invoiceId, shipmentStatus, podStatus } = action.payload;
      return {
        ...state,
        invoices: state.invoices.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          return { ...inv, shipmentStatus, podStatus: podStatus ?? inv.podStatus };
        }),
      };
    }

    /* Funder adjusts lending settings */
    case "UPDATE_LENDER_SETTINGS": {
      return {
        ...state,
        lenderSettings: { ...state.lenderSettings, ...action.payload },
      };
    }

    /* Mark a single notification as read */
    case "MARK_AS_READ": {
      const { notifId } = action.payload;
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === notifId ? { ...n, read: true } : n
        ),
      };
    }

    /* Mark all notifications as read */
    case "MARK_ALL_READ": {
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };
    }

    /* Set onboarding status */
    case "SET_ONBOARDING": {
      return { ...state, onboardingComplete: action.payload };
    }

    /* Full demo reset */
    case "RESET_DEMO": {
      return {
        ...initialState,
        invoices: initialInvoices.map((inv) => ({ ...inv })),
        auditTrail: [...initialAuditTrail],
      };
    }

    default:
      return state;
  }
}

/* ───────── CONTEXT ───────── */
const LendingContext = createContext(null);

export function LendingProvider({ children }) {
  const [state, dispatch] = useReducer(lendingReducer, initialState);

  const requestFinancing = useCallback(
    (invoiceId) => dispatch({ type: "REQUEST_FINANCING", payload: { invoiceId } }),
    []
  );

  const batchFinance = useCallback(
    () => dispatch({ type: "BATCH_FINANCE" }),
    []
  );

  const approveFinancing = useCallback(
    (invoiceId) => dispatch({ type: "APPROVE_FINANCING", payload: { invoiceId } }),
    []
  );

  const declineFinancing = useCallback(
    (invoiceId) => dispatch({ type: "DECLINE_FINANCING", payload: { invoiceId } }),
    []
  );

  const approveInvoice = useCallback(
    (invoiceId) => dispatch({ type: "APPROVE_INVOICE", payload: { invoiceId } }),
    []
  );

  const settleInvoice = useCallback(
    (invoiceId) => dispatch({ type: "SETTLE_INVOICE", payload: { invoiceId } }),
    []
  );

  const earlyPayRelease = useCallback(
    (invoiceId) => dispatch({ type: "EARLY_PAY_RELEASE", payload: { invoiceId } }),
    []
  );

  const simulatePayment = useCallback(
    (invoiceId) => dispatch({ type: "SIMULATE_PAYMENT", payload: { invoiceId } }),
    []
  );

  const releaseCargo = useCallback(
    (invoiceId) => dispatch({ type: "RELEASE_CARGO", payload: { invoiceId } }),
    []
  );

  const updateShipment = useCallback(
    (invoiceId, shipmentStatus, podStatus) =>
      dispatch({ type: "UPDATE_SHIPMENT", payload: { invoiceId, shipmentStatus, podStatus } }),
    []
  );

  const updateLenderSettings = useCallback(
    (settings) => dispatch({ type: "UPDATE_LENDER_SETTINGS", payload: settings }),
    []
  );

  const markAsRead = useCallback(
    (notifId) => dispatch({ type: "MARK_AS_READ", payload: { notifId } }),
    []
  );

  const markAllRead = useCallback(
    () => dispatch({ type: "MARK_ALL_READ" }),
    []
  );

  const setOnboarding = useCallback(
    (complete) => dispatch({ type: "SET_ONBOARDING", payload: complete }),
    []
  );

  const resetDemo = useCallback(() => dispatch({ type: "RESET_DEMO" }), []);

  /* ── Derived data ── */
  const totalAdvanced = state.invoices
    .filter((i) => i.status === "financed")
    .reduce((sum, i) => sum + (i.advanceAmount || 0), 0);

  const totalSettled = state.invoices
    .filter((i) => i.status === "settled")
    .reduce((sum, i) => sum + i.totalValue, 0);

  const headroomUsed = totalAdvanced;
  const headroomAvailable = state.supplier.totalHeadroom - headroomUsed;

  const value = {
    ...state,
    // actions
    requestFinancing,
    batchFinance,
    approveFinancing,
    declineFinancing,
    approveInvoice,
    settleInvoice,
    earlyPayRelease,
    simulatePayment,
    releaseCargo,
    updateShipment,
    updateLenderSettings,
    markAsRead,
    markAllRead,
    setOnboarding,
    resetDemo,
    // derived
    totalAdvanced,
    totalSettled,
    headroomUsed,
    headroomAvailable,
  };

  return <LendingContext.Provider value={value}>{children}</LendingContext.Provider>;
}

export function useLending() {
  const ctx = useContext(LendingContext);
  if (!ctx) throw new Error("useLending must be used within LendingProvider");
  return ctx;
}
