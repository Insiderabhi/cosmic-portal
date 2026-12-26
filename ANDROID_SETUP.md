# Build & Install Cosmic Portal as a Real Android APK (100% Free)

No Android Studio, no paid accounts, and no "Add to Home Screen" needed — **GitHub Actions** builds the `.apk` automatically in the cloud for free.

---

## Step 1 — Create a Free GitHub Repository

1. Go to [github.com/new](https://github.com/new) (sign in or create a free account).
2. Repository name: **`cosmic-portal`**
3. Choose **Public** (unlimited free build minutes) or **Private** (2,000 free minutes/month).
4. Click **Create repository**.

---

## Step 2 — Upload the Project Files

### Option A: Upload in Browser (Easiest — no Git install needed)
1. Click **uploading an existing file** on your new empty repo page.
2. Open `C:\Users\91992\.gemini\antigravity\scratch\cosmic-portal` on your PC.
3. Select everything inside **except** any `node_modules` / `www` / `android` folders:
   - `index.html`, `styles.css`, `app.js`, `data.js`, `sw.js`, `manifest.webmanifest`
   - `package.json`, `capacitor.config.json`, `.gitignore`
   - `assets/`, `scripts/`, `.github/`
4. **Important:** If dragging `.github/` via browser skips hidden folders, use **Option B (Git)** or click **Add file → Create new file** and name it `.github/workflows/build-android.yml`, then paste its contents.
5. Click **Commit changes**.

### Option B: Push with Git
```powershell
cd "C:\Users\91992\.gemini\antigravity\scratch\cosmic-portal"
git init
git add .
git commit -m "Initial Cosmic Portal Android app"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/cosmic-portal.git
git push -u origin main
```

---

## Step 3 — Download Your APK from GitHub

1. Open your GitHub repo and click the **Actions** tab.
2. Click the running **`Build Android APK`** workflow (takes ~2–4 minutes).
3. When it shows a green checkmark, scroll to **Artifacts**.
4. Click **`Cosmic-Portal-Android-APK`** to download the zip → extract **`Cosmic-Portal.apk`**.

*(Tip: Pushing a tag like `v1.0.0` also attaches `Cosmic-Portal.apk` directly to the **Releases** page so anyone can download it straight from their phone browser without unzipping.)*

---

## Step 4 — Install on Your Android Phone

1. Transfer or download **`Cosmic-Portal.apk`** onto your Android phone.
2. Tap it to install.
3. If Android asks *"Install unknown apps?"*, tap **Settings → Allow from this source**, then go back and tap **Install**.
4. Open **Cosmic Portal** from your app drawer — it launches with your rounded-hexagon **M** icon, obsidian splash screen, edge-to-edge live wallpapers, portal transitions, and swipe gestures!

---

## Updating Your App Later

- **Add more wallpapers**: Drop images in `assets/`, add entries to `data.js`, push to GitHub.
- **Change UI / transitions**: Edit `index.html`, `styles.css`, or `app.js`, push to GitHub.
- GitHub Actions automatically rebuilds a fresh `Cosmic-Portal.apk` every time you push.
