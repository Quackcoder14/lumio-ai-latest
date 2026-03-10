# 🔑 LUMIO AI — API Keys Guide

## Where to Add API Keys

### 🖥️ Running Locally

**File:** `lumio-ai/.env.local` (create this file)

```bash
NEXT_PUBLIC_GEMINI_API_KEY=AIzaSy...your_key_here
```

Then run:
```bash
npm install
npm run dev
# Open http://localhost:3000
```

---

### 🚀 Deployed on Vercel

1. Go to [vercel.com](https://vercel.com) → Your project → **Settings** tab
2. Click **Environment Variables** in the left sidebar
3. Click **Add New**:
   - **Key:** `NEXT_PUBLIC_GEMINI_API_KEY`
   - **Value:** `AIzaSy...your_actual_key`
   - **Environment:** ✅ Production ✅ Preview ✅ Development
4. Click **Save**
5. Go to **Deployments** → Click **Redeploy** on latest

---

## 🗝️ How to Get Each Key

### 1. Gemini API Key (REQUIRED for real analysis)
- Go to: https://aistudio.google.com/app/apikey
- Click **"Create API Key"**
- Copy the key starting with `AIza...`
- **FREE** — Gemini 2.0 Flash has no cost on free tier
- No credit card required

### 2. GitHub Personal Access Token (OPTIONAL - for real repo scanning)
- Go to: https://github.com/settings/tokens/new
- Token name: `lumio-ai`
- Expiration: 90 days (or custom)
- Scopes: ✅ **repo** (Full control of private repositories)
- Click **Generate token**
- Copy the `ghp_...` token
- **You can also enter this directly in the LUMIO UI** — no env var needed

---

## 🎭 Running Without API Keys (Demo Mode)

If you don't have an API key yet, you can still fully demo LUMIO:

1. Open the app
2. Click **"GitHub (Real)"** → **"Use simulated repo"** button
3. OR click **"Cloud Providers"** → Connect any cloud → **"Load Infrastructure"**

The simulation uses pre-built results with 14 real vulnerabilities and $4,851/month in savings — no API key needed.

---

## 📊 Feature Matrix

| Feature | No Keys | Gemini Key | Gemini + GitHub |
|---------|---------|-----------|-----------------|
| Splash screen & UI | ✅ | ✅ | ✅ |
| Simulated repo analysis | ✅ | ✅ | ✅ |
| Mock cloud login (AWS/GCP/Azure) | ✅ | ✅ | ✅ |
| Architectural AI chat | ❌ | ✅ | ✅ |
| Real file upload + AI analysis | ❌ | ✅ | ✅ |
| Real GitHub repo scanning | ❌ | ✅ | ✅ |
| AI-generated Terraform diffs | ❌ | ✅ | ✅ |

