"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeSetItem } from "@/lib/storage";

function GCPLoginContent() {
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
      safeSetItem("lumio_gcp_connected", "true");
      safeSetItem("lumio_gcp_account", email || "admin@company.com");
      safeSetItem("lumio_gcp_project", "my-project-lumio");
      const sep = returnTo.includes("?") ? "&" : "?";
      router.push(returnTo + sep + "cloud_connected=gcp");
    }, 1500);
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "13px 15px", border: "1px solid #dadce0", borderRadius: 4,
    fontSize: 16, outline: "none", boxSizing: "border-box", color: "#202124", background: "#fff",
  };

  return (
    <div style={{ fontFamily: "'Google Sans', Roboto, Arial, sans-serif", minHeight: "100vh", background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 20 }}>
      {phase === "success" ? (
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 56, height: 56, background: "#1a73e8", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h2 style={{ fontSize: 22, color: "#202124", marginBottom: 8 }}>Signed in successfully</h2>
          <p style={{ color: "#5f6368", fontSize: 14 }}>Redirecting to LUMIO AI...</p>
        </div>
      ) : (
        <div style={{ width: "100%", maxWidth: 448, border: "1px solid #dadce0", borderRadius: 8, padding: "48px 40px" }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <svg viewBox="0 0 24 24" width="36" height="36">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <h1 style={{ fontSize: 24, fontWeight: 400, color: "#202124", margin: "16px 0 8px" }}>
              {phase === "email" ? "Sign in" : "Welcome"}
            </h1>
            {phase === "email" && <p style={{ color: "#5f6368", fontSize: 16, margin: 0 }}>Use your Google Account</p>}
            {phase === "password" && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#1a73e8", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 14, fontWeight: 600 }}>
                  {(email || "U").charAt(0).toUpperCase()}
                </div>
                <span style={{ background: "#f1f3f4", borderRadius: 20, padding: "4px 12px", fontSize: 14 }}>{email} ▾</span>
              </div>
            )}
          </div>

          <div style={{ marginBottom: 24 }}>
            {phase === "email" ? (
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email or phone" style={inputStyle} onKeyDown={e => e.key === "Enter" && handleNext(e as any)} />
            ) : (
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" style={inputStyle} onKeyDown={e => e.key === "Enter" && handleSignIn(e as any)} />
            )}
            <div style={{ marginTop: 8, fontSize: 14, color: "#1a73e8", cursor: "pointer" }}>
              {phase === "email" ? "Forgot email?" : "Forgot password?"}
            </div>
          </div>

          {phase === "email" && (
            <div style={{ fontSize: 14, color: "#5f6368", marginBottom: 28 }}>
              Not your computer? Use Private Window. <span style={{ color: "#1a73e8", cursor: "pointer" }}>Learn more</span>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 14, color: "#1a73e8", cursor: "pointer" }}>
              {phase === "email" ? "Create account" : "Try another way"}
            </span>
            <button
              onClick={phase === "email" ? handleNext : handleSignIn}
              style={{ background: "#1a73e8", color: "white", border: "none", borderRadius: 4, padding: "10px 24px", fontSize: 14, fontWeight: 500, cursor: "pointer" }}
            >
              Next
            </button>
          </div>
        </div>
      )}
      <div style={{ marginTop: 16, fontSize: 12, color: "#5f6368", display: "flex", gap: 16 }}>
        {["English (United States) ▾", "Help", "Privacy", "Terms"].map(t => (
          <span key={t} style={{ cursor: "pointer" }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

export default function GCPLoginPage() {
  return (
    <Suspense fallback={<div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh" }}>Loading...</div>}>
      <GCPLoginContent />
    </Suspense>
  );
}
