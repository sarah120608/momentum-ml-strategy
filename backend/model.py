import numpy as np
import pandas as pd
import yfinance as yf
from datetime import datetime, timedelta
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier
from features import engineer_features, TICKERS, FEATURE_COLS

# ── Cache so we don't re-download on every request ──────────────────────────
_cache: dict = {}          # {ticker: DataFrame with features}
_model        = None
_scaler       = None
_last_trained: datetime | None = None
TRAIN_START   = "2017-01-01"
TRAIN_END     = "2022-12-31"


# ── Helpers ──────────────────────────────────────────────────────────────────

def _download_all() -> dict[str, pd.DataFrame]:
    """Download + engineer features for all tickers. Cache result."""
    global _cache
    print("📥 Downloading data from yfinance …")
    raw = yf.download(TICKERS, start=TRAIN_START,
                      end=datetime.today().strftime("%Y-%m-%d"),
                      auto_adjust=True, progress=False)
    out = {}
    for t in TICKERS:
        df = pd.DataFrame({
            "Open":   raw["Open"][t],
            "High":   raw["High"][t],
            "Low":    raw["Low"][t],
            "Close":  raw["Close"][t],
            "Volume": raw["Volume"][t],
        }).dropna()
        out[t] = engineer_features(df)
    _cache = out
    print("✅ Data ready.")
    return out


def _build_model():
    base = [
        ("xgb", XGBClassifier(
            n_estimators=200, max_depth=4, learning_rate=0.05,
            subsample=0.8, colsample_bytree=0.8,
            eval_metric="logloss", random_state=42, verbosity=0)),
        ("rf",  RandomForestClassifier(
            n_estimators=200, max_depth=6,
            min_samples_leaf=20, random_state=42, n_jobs=-1)),
    ]
    meta = LogisticRegression(C=1.0, random_state=42, max_iter=500)
    return StackingClassifier(estimators=base, final_estimator=meta,
                              cv=5, stack_method="predict_proba", n_jobs=-1)


# ── Public API ────────────────────────────────────────────────────────────────

def ensure_trained():
    """Train model on 2017-2022 data (once per session)."""
    global _model, _scaler, _last_trained

    if _model is not None:
        return  # already trained

    data = _download_all()

    frames = []
    for t, df in data.items():
        sub = df.loc[TRAIN_START:TRAIN_END, FEATURE_COLS + ["target"]].dropna()
        frames.append(sub)

    panel = pd.concat(frames)
    X = panel[FEATURE_COLS].values
    y = panel["target"].values

    _scaler = StandardScaler()
    Xs = _scaler.fit_transform(X)

    print("🧠 Training stacking ensemble …")
    _model = _build_model()
    _model.fit(Xs, y)
    _last_trained = datetime.now()
    print("✅ Model trained.")


def get_predictions() -> list[dict]:
    """Return this week's predictions for all 10 tickers."""
    ensure_trained()

    # Refresh price data
    data = _download_all()

    rows = []
    for t in TICKERS:
        df = data[t].dropna(subset=FEATURE_COLS)
        if df.empty:
            continue
        latest = df.iloc[-1]
        X = _scaler.transform(latest[FEATURE_COLS].values.reshape(1, -1))
        prob = float(_model.predict_proba(X)[0][1])

        rows.append({
            "ticker":        t,
            "prob":          round(prob, 4),
            "last_close":    round(float(latest["Close"]), 2),
            "ret_1d":        round(float(latest["ret_1d"]) * 100, 2),
            "ret_5d":        round(float(latest["ret_5d"]) * 100, 2),
            "ret_21d":       round(float(latest["ret_21d"]) * 100, 2),
            "rsi_14":        round(float(latest["rsi_14"]), 1),
            "macd_diff":     round(float(latest["macd_diff"]), 4),
            "bb_pct":        round(float(latest["bb_pct"]), 3),
            "vol_ratio":     round(float(latest["vol_ratio"]), 2),
            "signal":        "BUY" if prob >= 0.5 else "HOLD",
            "last_updated":  data[t].index[-1].strftime("%Y-%m-%d"),
        })

    rows.sort(key=lambda r: r["prob"], reverse=True)

    # Probability-weighted top-2 portfolio
    top2 = rows[:2]
    total = sum(r["prob"] for r in top2)
    for r in top2:
        r["weight"] = round(r["prob"] / total, 4)
    for r in rows[2:]:
        r["weight"] = 0.0

    return rows


def get_backtest() -> dict:
    """Run backtest on 2023-present and return weekly equity curve + metrics."""
    ensure_trained()
    data = _download_all()

    close_df = pd.DataFrame({t: data[t]["Close"] for t in TICKERS})
    weekly   = close_df.resample("W-MON").last()
    test_wks = weekly.loc["2023-01-01":]

    TC = 0.001
    portfolio_rets = []

    for i in range(len(test_wks) - 1):
        wdate    = test_wks.index[i]
        ndate    = test_wks.index[i + 1]

        probs = {}
        for t in TICKERS:
            df = data[t].dropna(subset=FEATURE_COLS)
            avail = df[df.index <= wdate]
            if avail.empty:
                continue
            X = _scaler.transform(avail.iloc[-1][FEATURE_COLS].values.reshape(1, -1))
            probs[t] = float(_model.predict_proba(X)[0][1])

        if not probs:
            continue

        top2 = sorted(probs, key=probs.get, reverse=True)[:2]
        tot  = sum(probs[t] for t in top2)
        wts  = {t: probs[t] / tot for t in top2}

        week_ret = 0.0
        for t, w in wts.items():
            e = close_df[t].asof(wdate)
            x = close_df[t].asof(ndate)
            if pd.isna(e) or pd.isna(x) or e == 0:
                continue
            week_ret += w * ((x - e) / e - 2 * TC)

        portfolio_rets.append({"date": wdate.strftime("%Y-%m-%d"), "ret": round(week_ret, 6)})

    if not portfolio_rets:
        return {"equity_curve": [], "metrics": {}}

    rets = pd.Series([r["ret"] for r in portfolio_rets])
    cum  = (1 + rets).cumprod()

    # SPY benchmark
    spy_raw   = yf.download("SPY", start="2023-01-01",
                             end=datetime.today().strftime("%Y-%m-%d"),
                             auto_adjust=True, progress=False)
    spy_wk    = spy_raw["Close"].resample("W-MON").last().pct_change().dropna()
    spy_cum   = (1 + spy_wk).cumprod()

    # Build equity curve payload
    dates     = [r["date"] for r in portfolio_rets]
    spy_vals  = spy_cum.reindex(pd.to_datetime(dates), method="ffill").fillna(1).tolist()

    equity_curve = [
        {"date": d, "strategy": round(float(c), 4), "spy": round(float(s), 4)}
        for d, c, s in zip(dates, cum.tolist(), spy_vals)
    ]

    # Metrics
    n        = len(rets)
    cum_ret  = float(cum.iloc[-1]) - 1
    ann_ret  = (1 + cum_ret) ** (52 / n) - 1
    ann_vol  = float(rets.std()) * (52 ** 0.5)
    rf_w     = (1.05 ** (1 / 52)) - 1
    sharpe   = (float(rets.mean()) - rf_w) / float(rets.std()) * (52 ** 0.5) if rets.std() > 0 else 0
    roll_max = cum.cummax()
    drawdown = (cum - roll_max) / roll_max
    max_dd   = float(drawdown.min())
    hit_rate = float((rets > 0).mean())
    avg_wk   = float(rets.mean())

    # Weekly returns for histogram
    weekly_returns = [
        {"week": d, "return": round(r * 100, 3)}
        for d, r in zip(dates, rets.tolist())
    ]

    return {
        "equity_curve":   equity_curve,
        "weekly_returns": weekly_returns,
        "metrics": {
            "cumulative_return":  round(cum_ret  * 100, 2),
            "annualized_return":  round(ann_ret  * 100, 2),
            "annualized_vol":     round(ann_vol  * 100, 2),
            "sharpe_ratio":       round(sharpe,   3),
            "max_drawdown":       round(max_dd   * 100, 2),
            "hit_rate":           round(hit_rate * 100, 1),
            "avg_weekly_return":  round(avg_wk   * 100, 3),
            "total_weeks":        n,
        },
    }
