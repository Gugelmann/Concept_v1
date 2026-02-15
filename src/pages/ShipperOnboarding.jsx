import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useLending } from "../context/LendingContext";

const steps = [
  { num: 1, label: "Company Verification" },
  { num: 2, label: "Document Upload" },
  { num: 3, label: "Credit Insurance" },
  { num: 4, label: "Setup Complete" },
];

/* ═══════ STEP 1: Company Verification ═══════ */
function StepVerification({ onComplete }) {
  const checks = [
    { id: "kyb", label: "Know Your Business (KYB)", desc: "Verifying company registration, directors, and beneficial owners", duration: 2000 },
    { id: "aml", label: "Anti-Money Laundering (AML)", desc: "Screening transaction patterns and risk indicators", duration: 2500 },
    { id: "sanctions", label: "Sanctions Screening", desc: "Checking OFAC, EU, and UN sanctions lists", duration: 1800 },
    { id: "cta", label: "Corporate Transparency Act (CTA)", desc: "Validating beneficial ownership information", duration: 2200 },
  ];

  const [progress, setProgress] = useState({});
  const [completed, setCompleted] = useState({});
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    let delay = 0;
    checks.forEach((check) => {
      const startTime = delay;
      delay += check.duration + 400;

      // Start the check after staggered delay
      setTimeout(() => {
        const interval = 30;
        const steps = Math.ceil(check.duration / interval);
        let step = 0;
        const timer = setInterval(() => {
          step++;
          setProgress((p) => ({ ...p, [check.id]: Math.min((step / steps) * 100, 100) }));
          if (step >= steps) {
            clearInterval(timer);
            setCompleted((c) => ({ ...c, [check.id]: true }));
          }
        }, interval);
      }, startTime);
    });

    // All complete
    setTimeout(() => onComplete(), delay + 200);
  }, []);

  return (
    <div>
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, color: "#1e293b" }}>Company Verification</h2>
      <p style={{ margin: "0 0 24px", fontSize: 14, color: "#64748b" }}>Running compliance checks for Atlas Freight Solutions</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {checks.map((check) => {
          const pct = progress[check.id] || 0;
          const done = completed[check.id];
          return (
            <div key={check.id} style={{ padding: 18, borderRadius: 12, background: "#fff", border: done ? "2px solid #6ee7b7" : "1px solid #e2e8f0", transition: "border 0.3s" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                  background: done ? "#d1fae5" : "#f1f5f9",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 14, transition: "background 0.3s",
                }}>
                  {done ? <span style={{ color: "#065f46" }}>&#10003;</span> : <span style={{ color: "#94a3b8", fontSize: 12 }}>&#8987;</span>}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: done ? "#065f46" : "#1e293b" }}>{check.label}</div>
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>{check.desc}</div>
                </div>
                {done && <span style={{ padding: "3px 10px", borderRadius: 99, background: "#d1fae5", color: "#065f46", fontWeight: 700, fontSize: 11 }}>Passed</span>}
              </div>
              <div style={{ height: 6, borderRadius: 3, background: "#f1f5f9", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", borderRadius: 3, background: done ? "#22c55e" : "#3b82f6", transition: "background 0.3s" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════ STEP 2: Document Upload ═══════ */
function StepDocuments({ onComplete }) {
  const docs = [
    { id: "company_id", label: "Company Identification", desc: "Certificate of incorporation, articles of organization", icon: "ID" },
    { id: "financials", label: "Last 3 Years Financial Statements", desc: "Audited P&L, balance sheet, cash flow statements", icon: "FS" },
    { id: "bank", label: "6 Months Bank Statements", desc: "Primary operating account statements", icon: "BS" },
    { id: "buyer_info", label: "Buyer-Specific Information", desc: "Contracts, purchase orders, trade references", icon: "BI" },
  ];

  const [uploaded, setUploaded] = useState({});
  const [uploading, setUploading] = useState({});
  const allDone = docs.every((d) => uploaded[d.id]);

  const handleUpload = (id) => {
    if (uploading[id] || uploaded[id]) return;
    setUploading((u) => ({ ...u, [id]: true }));
    setTimeout(() => {
      setUploading((u) => ({ ...u, [id]: false }));
      setUploaded((u) => ({ ...u, [id]: true }));
    }, 1000);
  };

  const fileNames = {
    company_id: "atlas_freight_cert_of_inc.pdf",
    financials: "atlas_financials_2023_2025.pdf",
    bank: "atlas_bank_statements_6mo.pdf",
    buyer_info: "buyer_contracts_bundle.zip",
  };

  return (
    <div>
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, color: "#1e293b" }}>Document Upload</h2>
      <p style={{ margin: "0 0 24px", fontSize: 14, color: "#64748b" }}>Upload the required documents for underwriting review</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {docs.map((doc) => {
          const done = uploaded[doc.id];
          const loading = uploading[doc.id];
          return (
            <div key={doc.id} style={{
              padding: 18, borderRadius: 12, background: "#fff",
              border: done ? "2px solid #6ee7b7" : "1px solid #e2e8f0",
              display: "flex", alignItems: "center", gap: 14,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                background: done ? "#d1fae5" : "#eff6ff",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 12, color: done ? "#065f46" : "#3b82f6",
              }}>
                {done ? <span style={{ fontSize: 18 }}>&#10003;</span> : doc.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#1e293b" }}>{doc.label}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 1 }}>{doc.desc}</div>
                {done && (
                  <div style={{ fontSize: 12, color: "#065f46", fontWeight: 500, marginTop: 3, fontFamily: "monospace" }}>
                    {fileNames[doc.id]}
                  </div>
                )}
              </div>
              <button
                onClick={() => handleUpload(doc.id)}
                disabled={done || loading}
                style={{
                  padding: "8px 18px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 13,
                  cursor: done || loading ? "default" : "pointer", flexShrink: 0,
                  background: done ? "#d1fae5" : loading ? "#f1f5f9" : "#3b82f6",
                  color: done ? "#065f46" : loading ? "#94a3b8" : "#fff",
                }}
              >
                {done ? "Uploaded" : loading ? "Uploading..." : "Upload"}
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={onComplete}
          disabled={!allDone}
          style={{
            padding: "12px 28px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 15,
            cursor: allDone ? "pointer" : "not-allowed",
            background: allDone ? "#3b82f6" : "#e2e8f0",
            color: allDone ? "#fff" : "#94a3b8",
          }}
        >
          Continue
        </button>
      </div>
    </div>
  );
}

/* ═══════ STEP 3: Credit Insurance ═══════ */
function StepCreditInsurance({ onComplete }) {
  const buyerChecks = [
    { id: "walmart", name: "Walmart", limit: "$2M", rating: "AA", delay: 800 },
    { id: "amazon", name: "Amazon", limit: "$1.5M", rating: "AA+", delay: 1400 },
    { id: "target", name: "Target", limit: "$800K", rating: "A", delay: 2100 },
    { id: "costco", name: "Costco", limit: "$700K", rating: "A-", delay: 2700 },
  ];

  const [verified, setVerified] = useState({});
  const [checking, setChecking] = useState({});
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    buyerChecks.forEach((buyer) => {
      setTimeout(() => {
        setChecking((c) => ({ ...c, [buyer.id]: true }));
        setTimeout(() => {
          setChecking((c) => ({ ...c, [buyer.id]: false }));
          setVerified((v) => ({ ...v, [buyer.id]: true }));
        }, 1200);
      }, buyer.delay);
    });

    // All done after last check
    const totalTime = buyerChecks[buyerChecks.length - 1].delay + 1200 + 400;
    setTimeout(() => onComplete(), totalTime);
  }, []);

  return (
    <div>
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, color: "#1e293b" }}>Credit Insurance</h2>
      <p style={{ margin: "0 0 24px", fontSize: 14, color: "#64748b" }}>
        Verifying credit limits with Allianz Trade for your buyer portfolio
      </p>

      <div style={{ padding: "14px 18px", borderRadius: 10, background: "#eff6ff", border: "1px solid #93c5fd", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#1e40af", border: "1px solid #93c5fd" }}>AT</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#1e40af" }}>Allianz Trade</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Trade credit insurance provider</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {buyerChecks.map((buyer) => {
          const done = verified[buyer.id];
          const loading = checking[buyer.id];
          const idle = !done && !loading;
          return (
            <div key={buyer.id} style={{
              padding: 18, borderRadius: 12, background: "#fff",
              border: done ? "2px solid #6ee7b7" : "1px solid #e2e8f0",
              display: "flex", alignItems: "center", gap: 14,
              transition: "border 0.3s",
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                background: done ? "#d1fae5" : loading ? "#eff6ff" : "#f8fafc",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 16, transition: "background 0.3s",
                color: done ? "#065f46" : "#3b82f6",
              }}>
                {done ? <span>&#10003;</span> : loading ? <Spinner /> : <span style={{ color: "#cbd5e1" }}>&#8226;</span>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#1e293b" }}>{buyer.name}</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  {idle && "Queued for verification"}
                  {loading && "Checking credit limit..."}
                  {done && `Insured capacity confirmed — Rating: ${buyer.rating}`}
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                {done && (
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: "#065f46" }}>{buyer.limit}</div>
                    <div style={{ fontSize: 10, color: "#94a3b8" }}>credit limit</div>
                  </div>
                )}
                {loading && <span style={{ fontSize: 12, color: "#3b82f6", fontWeight: 600 }}>Verifying...</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════ STEP 4: Setup Complete ═══════ */
function StepComplete() {
  const { setOnboarding } = useLending();
  const navigate = useNavigate();

  const handleGo = () => {
    setOnboarding(true);
    navigate("/");
  };

  return (
    <div style={{ textAlign: "center", padding: "40px 0" }}>
      <div style={{
        width: 80, height: 80, borderRadius: "50%", background: "#d1fae5", border: "3px solid #6ee7b7",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 24px",
      }}>
        &#10003;
      </div>

      <h2 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 700, color: "#065f46" }}>Onboarding Complete</h2>
      <p style={{ margin: "0 0 32px", fontSize: 15, color: "#64748b", maxWidth: 440, marginLeft: "auto", marginRight: "auto", lineHeight: 1.6 }}>
        Atlas Freight Solutions has been verified and approved. Your $2M lending facility is now active with 4 approved buyers.
      </p>

      <div style={{ display: "flex", gap: 12, justifyContent: "center", marginBottom: 32, flexWrap: "wrap" }}>
        {[
          { label: "KYB / AML", icon: "&#9989;" },
          { label: "Documents", icon: "&#128196;" },
          { label: "Credit Insurance", icon: "&#128737;" },
          { label: "Facility Active", icon: "&#128176;" },
        ].map((item) => (
          <div key={item.label} style={{
            padding: "12px 18px", borderRadius: 10, background: "#ecfdf5", border: "1px solid #bbf7d0",
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ fontSize: 16 }} dangerouslySetInnerHTML={{ __html: item.icon }} />
            <span style={{ fontWeight: 600, fontSize: 13, color: "#065f46" }}>{item.label}</span>
          </div>
        ))}
      </div>

      <button
        onClick={handleGo}
        style={{
          padding: "14px 36px", borderRadius: 12, border: "none",
          background: "#3b82f6", color: "#fff", fontWeight: 700, fontSize: 16,
          cursor: "pointer", boxShadow: "0 2px 8px rgba(59,130,246,0.3)",
        }}
      >
        Go to Dashboard
      </button>
    </div>
  );
}

/* ═══════ SPINNER ═══════ */
function Spinner() {
  return (
    <div style={{
      width: 18, height: 18, border: "2px solid #dbeafe",
      borderTop: "2px solid #3b82f6", borderRadius: "50%",
      animation: "onb-spin 0.8s linear infinite",
    }} />
  );
}

/* ═══════ MAIN COMPONENT ═══════ */
export default function ShipperOnboarding() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set());

  const markStepComplete = useCallback((step) => {
    setCompletedSteps((prev) => new Set([...prev, step]));
  }, []);

  const goNext = useCallback((fromStep) => {
    markStepComplete(fromStep);
    if (fromStep < 4) {
      setCurrentStep(fromStep + 1);
    }
  }, [markStepComplete]);

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      {/* Inject spinner keyframes */}
      <style>{`@keyframes onb-spin { to { transform: rotate(360deg); } }`}</style>

      {/* Step Indicators */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: 32 }}>
        {steps.map((step, idx) => {
          const isActive = currentStep === step.num;
          const isDone = completedSteps.has(step.num);
          return (
            <div key={step.num} style={{ display: "flex", alignItems: "center", flex: idx < steps.length - 1 ? 1 : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                  background: isDone ? "#22c55e" : isActive ? "#3b82f6" : "#e2e8f0",
                  color: isDone || isActive ? "#fff" : "#94a3b8",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: 13, transition: "all 0.3s",
                }}>
                  {isDone ? <span style={{ fontSize: 14 }}>&#10003;</span> : step.num}
                </div>
                <span style={{
                  fontSize: 13, fontWeight: isActive ? 700 : 500, whiteSpace: "nowrap",
                  color: isDone ? "#065f46" : isActive ? "#1e293b" : "#94a3b8",
                }}>
                  {step.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div style={{
                  flex: 1, height: 2, margin: "0 12px", borderRadius: 1,
                  background: completedSteps.has(step.num) ? "#22c55e" : "#e2e8f0",
                  transition: "background 0.3s",
                }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Step Content Card */}
      <div style={{ padding: 28, borderRadius: 16, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
        {currentStep === 1 && <StepVerification onComplete={() => goNext(1)} />}
        {currentStep === 2 && <StepDocuments onComplete={() => goNext(2)} />}
        {currentStep === 3 && <StepCreditInsurance onComplete={() => goNext(3)} />}
        {currentStep === 4 && <StepComplete />}
      </div>
    </div>
  );
}
