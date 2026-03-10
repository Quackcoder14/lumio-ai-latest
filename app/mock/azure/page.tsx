"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeSetItem } from "@/lib/storage";

function AzureLoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phase, setPhase] = useState<"email" | "password" | "success">("email");
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("return") || "/";

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) return;
    setPhase("password");
  };

  const handleSignIn = (e: React.MouseEvent) => {
    e.preventDefault();
    setPhase("success");
    setTimeout(() => {
      safeSetItem("lumio_azure_connected", "true");
      safeSetItem("lumio_azure_account", email || "admin@company.com");
      safeSetItem("lumio_azure_tenant", "mytenant.onmicrosoft.com");
      safeSetItem("lumio_azure_subscription", "sub-lumio-12345");
      const sep = returnTo.includes("?") ? "&" : "?";
      router.push(returnTo + sep + "cloud_connected=azure");
    }, 1500);
  };

  const underlineInput: React.CSSProperties = {
    width: "100%", padding: "8px 2px", border: "none", borderBottom: "2px solid #767676",
    fontSize: 15, outline: "none", boxSizing: "border-box", color: "#1b1b1b", background: "transparent",
  };

  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", minHeight: "100vh", background: "#f2f2f2", display: "flex", alignItems: "stretch" }}>
      {/* Blue left panel */}
      <div style={{ width: "40%", background: "#0078d4", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-end", padding: "40px 48px", minHeight: "100vh" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <svg width="28" height="28" viewBox="0 0 21 21">
            <rect x="0" y="0" width="10" height="10" fill="#F25022"/>
            <rect x="11" y="0" width="10" height="10" fill="#7FBA00"/>
            <rect x="0" y="11" width="10" height="10" fill="#00A4EF"/>
            <rect x="11" y="11" width="10" height="10" fill="#FFB900"/>
          </svg>
          <span style={{ color: "white", fontSize: 18, fontWeight: 600 }}>Microsoft Azure</span>
        </div>
      </div>

      {/* Right form */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
        {phase === "success" ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ width: 56, height: 56, background: "#107c10", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2 style={{ fontSize: 20, color: "#1b1b1b", marginBottom: 8 }}>Signed in successfully</h2>
            <p style={{ color: "#616161", fontSize: 14 }}>Redirecting to LUMIO AI...</p>
          </div>
        ) : (
          <div style={{ width: "100%", maxWidth: 440, background: "#fff", padding: "44px", boxShadow: "0 2px 6px rgba(0,0,0,.12)" }}>
            <div style={{ marginBottom: 24 }}>
              <svg width="108" height="32" viewBox="0 0 220 40">
                <rect x="0" y="0" width="20" height="20" fill="#F25022"/>
                <rect x="22" y="0" width="20" height="20" fill="#7FBA00"/>
                <rect x="0" y="22" width="20" height="20" fill="#00A4EF"/>
                <rect x="22" y="22" width="20" height="20" fill="#FFB900"/>
                <text x="50" y="30" fill="#1b1b1b" fontSize="20" fontFamily="'Segoe UI', sans-serif" fontWeight="600">Microsoft</text>
              </svg>
            </div>

            <h1 style={{ fontSize: 24, fontWeight: 600, color: "#1b1b1b", margin: "0 0 6px" }}>Sign in</h1>

            {phase === "password" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, padding: "6px 10px", border: "1px solid #8a8a8a", borderRadius: 2 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#0078d4", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 13 }}>
                  {(email || "U").charAt(0).toUpperCase()}
                </div>
                <span style={{ fontSize: 14, flex: 1 }}>{email}</span>
                <span onClick={() => setPhase("email")} style={{ fontSize: 12, color: "#0078d4", cursor: "pointer" }}>✕</span>
              </div>
            )}

            {phase === "email" ? (
              <>
                <p style={{ fontSize: 15, color: "#1b1b1b", marginBottom: 20 }}>to continue to Microsoft Azure</p>
                <div style={{ marginBottom: 16 }}>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email, phone, or Skype" style={underlineInput} onKeyDown={e => e.key === "Enter" && handleNext(e as any)} onFocus={e => e.target.style.borderBottomColor = "#0078d4"} onBlur={e => e.target.style.borderBottomColor = "#767676"} />
                </div>
                <div style={{ fontSize: 14, color: "#0078d4", cursor: "pointer", marginBottom: 24 }}>No account? Create one!</div>
                <div style={{ fontSize: 14, color: "#0078d4", cursor: "pointer", marginBottom: 28 }}>Sign in with a security key ›</div>
              </>
            ) : (
              <>
                <p style={{ fontSize: 15, color: "#1b1b1b", marginBottom: 16 }}>Enter password</p>
                <div style={{ marginBottom: 16 }}>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" style={underlineInput} onKeyDown={e => e.key === "Enter" && handleSignIn(e as any)} onFocus={e => e.target.style.borderBottomColor = "#0078d4"} onBlur={e => e.target.style.borderBottomColor = "#767676"} />
                </div>
                <div style={{ fontSize: 14, color: "#0078d4", cursor: "pointer", marginBottom: 24 }}>Forgot password?</div>
              </>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={phase === "email" ? handleNext : handleSignIn} style={{ background: "#0078d4", color: "white", border: "none", padding: "10px 24px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                Next
              </button>
            </div>

            <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #e6e6e6", display: "flex", gap: 16, fontSize: 12, color: "#616161" }}>
              {["Terms of use", "Privacy & cookies", "..."].map(t => <span key={t} style={{ cursor: "pointer" }}>{t}</span>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AzureLoginPage() {
  return (
    <Suspense fallback={<div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh" }}>Loading...</div>}>
      <AzureLoginContent />
    </Suspense>
  );
}
