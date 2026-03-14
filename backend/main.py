from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from model import get_predictions, get_backtest, ensure_trained
import asyncio

app = FastAPI(title="Momentum ML Strategy API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # Train model in background so server starts fast
    loop = asyncio.get_event_loop()
    loop.run_in_executor(None, ensure_trained)


@app.get("/")
def root():
    return {"status": "Momentum ML API running"}


@app.get("/api/predictions")
def predictions():
    """
    Returns current week's predictions for all 10 stocks,
    sorted by probability. Top-2 marked with weights.
    """
    return get_predictions()


@app.get("/api/backtest")
def backtest():
    """
    Returns full backtest results:
    - equity_curve: weekly portfolio value vs SPY
    - weekly_returns: bar chart data
    - metrics: Sharpe, drawdown, hit rate, etc.
    """
    return get_backtest()


@app.get("/api/health")
def health():
    return {"status": "ok"}
