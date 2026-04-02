import React, { useState, useEffect, useCallback } from 'react'
import { RefreshCw, TrendingUp, Brain, AlertCircle, CheckCircle, Loader } from 'lucide-react'
import StockCard from './components/StockCard.jsx'
import MetricsTable from './components/MetricsTable.jsx'
import PerformanceChart from './components/PerformanceChart.jsx'

// ── Helpers ──────────────────────────────────────────────────────────────────
const Section = ({ title, subtitle, children }) => (
  <div style={{ marginBottom: 32 }}>
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9' }}>{title}</h2>
      {subtitle && <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>{subtitle}</p>}
    </div>
    {children}
  </div>
)

const Badge = ({ color, children }) => (
  <span style={{
    background: `${color}22`, color, border: `1px solid ${color}55`,
    borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 600
  }}>{children}</span>
)

const Spinner = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', padding: 60, gap: 14 }}>
    <div style={{ animation: 'spin 1s linear infinite', color: '#6366f1' }}>
      <Loader size={36} />
    </div>
    <div style={{ color: '#94a3b8', fontSize: 14 }}>
      Loading model & live data… (first load ~60 s)
    </div>
    <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
  </div>
)

const ErrorBox = ({ msg }) => (
  <div style={{
    background: '#1c0a0a', border: '1px solid #7f1d1d', borderRadius: 10,
    padding: 20, display: 'flex', gap: 10, alignItems: 'flex-start'
  }}>
    <AlertCircle size={20} color="#ef4444" style={{ flexShrink: 0 }} />
    <div>
      <div style={{ color: '#ef4444', fontWeight: 700, marginBottom: 4 }}>
        Could not connect to backend
      </div>
      <div style={{ color: '#94a3b8', fontSize: 13 }}>{msg}</div>
      <div style={{ color: '#64748b', fontSize: 12, marginTop: 8 }}>
        Make sure the FastAPI server is running: <code style={{ color: '#818cf8' }}>
          uvicorn main:app --reload
        </code> inside the <code style={{ color: '#818cf8' }}>backend/</code> folder.
      </div>
    </div>
  </div>
)

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [predictions, setPredictions] = useState(null)
  const [backtest,    setBacktest]    = useState(null)
  const [loading,     setLoading]     = useState({ pred: false, bt: false })
  const [error,       setError]       = useState(null)
  const [activeTab,   setActiveTab]   = useState('predictions')
  const [lastRefresh, setLastRefresh] = useState(null)

  const fetchPredictions = useCallback(async () => {
    setLoading(l => ({ ...l, pred: true }))
    setError(null)
    try {
      const res = await fetch('https://momentum-backend-isf6.onrender.com/api/predictions'))
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setPredictions(data)
      setLastRefresh(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(l => ({ ...l, pred: false }))
    }
  }, [])

  const fetchBacktest = useCallback(async () => {
    setLoading(l => ({ ...l, bt: true }))
    setError(null)
    try {
      const res = await fetch('https://momentum-backend-isf6.onrender.com/api/backtest')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setBacktest(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(l => ({ ...l, bt: false }))
    }
  }, [])

  // Initial load
  useEffect(() => {
    fetchPredictions()
  }, [fetchPredictions])

  // Fetch backtest when tab is switched
  useEffect(() => {
    if (activeTab === 'backtest' && !backtest && !loading.bt) {
      fetchBacktest()
    }
  }, [activeTab, backtest, loading.bt, fetchBacktest])

  const top2 = predictions?.filter(s => s.weight > 0) ?? []
  const isLoadingAny = loading.pred || loading.bt

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>

      {/* ── Header ── */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 16,
        alignItems: 'center', justifyContent: 'space-between', marginBottom: 32
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            borderRadius: 12, padding: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Brain size={24} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9' }}>
              Momentum ML Strategy
            </h1>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <Badge color="#6366f1">Stacking Ensemble</Badge>
              <Badge color="#22c55e">Walk-Forward</Badge>
              <Badge color="#f59e0b">Live Predictions</Badge>
              {lastRefresh && (
                <span style={{ fontSize: 11, color: '#475569', alignSelf: 'center' }}>
                  Updated {lastRefresh.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={activeTab === 'predictions' ? fetchPredictions : fetchBacktest}
          disabled={isLoadingAny}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#6366f1', border: 'none', borderRadius: 8,
            color: '#fff', padding: '9px 18px', fontSize: 13, fontWeight: 600,
            cursor: isLoadingAny ? 'not-allowed' : 'pointer',
            opacity: isLoadingAny ? 0.6 : 1
          }}
        >
          <RefreshCw size={15} style={{ animation: isLoadingAny ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </button>
      </div>

      {/* ── Tab Nav ── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 28,
                    borderBottom: '1px solid #1e293b', paddingBottom: 0 }}>
        {[
          { id: 'predictions', label: '📊 This Week\'s Picks' },
          { id: 'backtest',    label: '📈 Backtest Results'  },
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            padding: '10px 20px', border: 'none', cursor: 'pointer',
            background: 'transparent', fontSize: 13, fontWeight: 600,
            color:        activeTab === t.id ? '#818cf8' : '#64748b',
            borderBottom: activeTab === t.id ? '2px solid #6366f1' : '2px solid transparent',
            transition: 'all 0.2s', marginBottom: -1
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Error ── */}
      {error && <div style={{ marginBottom: 24 }}><ErrorBox msg={error} /></div>}

      {/* ── Predictions Tab ── */}
      {activeTab === 'predictions' && (
        <>
          {loading.pred ? <Spinner /> : (
            <>
              {/* Portfolio summary */}
              {top2.length > 0 && (
                <div style={{
                  background: 'linear-gradient(135deg,#13183a,#1a1f3a)',
                  border: '1px solid #4338ca',
                  borderRadius: 12, padding: '16px 20px', marginBottom: 28,
                  display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle size={20} color="#818cf8" />
                    <span style={{ fontWeight: 700, fontSize: 15, color: '#c7d2fe' }}>
                      This Week's Portfolio
                    </span>
                  </div>
                  {top2.map(s => (
                    <div key={s.ticker} style={{
                      background: '#0f172a', borderRadius: 8, padding: '6px 14px',
                      display: 'flex', gap: 8, alignItems: 'center'
                    }}>
                      <span style={{ fontWeight: 800, color: '#818cf8' }}>{s.ticker}</span>
                      <span style={{ color: '#64748b', fontSize: 12 }}>
                        {Math.round(s.weight * 100)}% · P={Math.round(s.prob * 100)}%
                      </span>
                    </div>
                  ))}
                  <div style={{ color: '#64748b', fontSize: 12, marginLeft: 'auto' }}>
                    Long-only · 0.2% round-trip cost · Rebalance Monday
                  </div>
                </div>
              )}

              <Section
                title="All 10 Stocks Ranked"
                subtitle="Ranked by predicted probability of positive next-week return"
              >
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: 14
                }}>
                  {predictions?.map((s, i) => (
                    <StockCard key={s.ticker} stock={s} rank={i + 1} />
                  ))}
                </div>
              </Section>
            </>
          )}
        </>
      )}

      {/* ── Backtest Tab ── */}
      {activeTab === 'backtest' && (
        <>
          {loading.bt ? <Spinner /> : backtest ? (
            <>
              <Section
                title="Performance Metrics"
                subtitle="Test period: 2023–present · Transaction costs: 0.2% round-trip"
              >
                <MetricsTable metrics={backtest.metrics} />
              </Section>

              <Section
                title="Charts"
                subtitle="Strategy vs SPY benchmark"
              >
                <PerformanceChart
                  equityCurve={backtest.equity_curve}
                  weeklyReturns={backtest.weekly_returns}
                />
              </Section>
            </>
          ) : null}
        </>
      )}

    </div>
  )
}
