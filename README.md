# 🚀 Momentum ML Strategy — Full Web App
## Windows Setup Guide (Step by Step)

---

## PREREQUISITES (install once)

1. **Python 3.10+**
   Download: https://www.python.org/downloads/
   ✅ Check "Add Python to PATH" during install

2. **Node.js 18+**
   Download: https://nodejs.org/en (LTS version)

3. **Git**
   Download: https://git-scm.com/download/win

---

## FOLDER STRUCTURE
```
momentum-app/
├── backend/
│   ├── main.py
│   ├── features.py
│   ├── model.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   ├── index.css
    │   └── components/
    │       ├── StockCard.jsx
    │       ├── MetricsTable.jsx
    │       └── PerformanceChart.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## STEP 1 — Setup Backend

Open Command Prompt or PowerShell, then:

```bash
cd momentum-app\backend

# Create virtual environment
python -m venv venv

# Activate it (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

---

## STEP 2 — Run Backend

Still inside backend/ with venv activated:

```bash
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

**Leave this terminal open.**
First startup takes ~60 seconds (downloads data + trains model).

Test it: open http://localhost:8000/api/health in your browser.
You should see: {"status": "ok"}

---

## STEP 3 — Setup Frontend

Open a **second** Command Prompt / PowerShell:

```bash
cd momentum-app\frontend

# Install npm packages
npm install

# Start dev server
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

---

## STEP 4 — Open the App

Go to: **http://localhost:5173**

The app will:
1. Load predictions tab by default
2. Show a spinner while model trains (first time ~60s)
3. Display all 10 stocks ranked + this week's top-2 picks
4. Click "Backtest Results" tab for charts and metrics

---

## PUSH TO GITHUB

```bash
cd momentum-app

git init
git add .
git commit -m "IIT Mandi Hackathon - Momentum ML Strategy Web App"

# Create repo on github.com first, then:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

Add a .gitignore:
```
backend/venv/
backend/__pycache__/
frontend/node_modules/
frontend/dist/
*.pyc
```

---

## TROUBLESHOOTING

**"ModuleNotFoundError"** → Make sure venv is activated (you see `(venv)` in terminal)

**"CORS error" in browser** → Make sure backend is running on port 8000

**"npm not found"** → Restart terminal after installing Node.js

**App shows error box** → Backend isn't running yet, start uvicorn first

**Slow first load** → Normal! Model training takes ~60s on first request
