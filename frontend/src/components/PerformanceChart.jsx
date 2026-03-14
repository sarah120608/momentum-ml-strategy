import React, { useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine, Cell
} from 'recharts'

const fmt = (v) => `${((v - 1) * 100).toFixed(1)}%`
const fmtPct = (v) => `${v.toFixed(2)}%`

const CustomTooltipEquity = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 6 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {fmt(p.value)}
        </div>
      ))}
    </div>
  )
}

const CustomTooltipBar = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 4 }}>{label}</div>
      <div style={{ color: val >= 0 ? '#4ade80' : '#f87171', fontSize: 13, fontWeight: 700 }}>
        {val >= 0 ? '+' : ''}{val}%
      </div>
    </div>
  )
}

export default function PerformanceChart({ equityCurve, weeklyReturns }) {
  const [tab, setTab] = useState('equity')

  const tabs = [
    { id: 'equity',  label: 'Equity Curve' },
    { id: 'weekly',  label: 'Weekly Returns' },
    { id: 'drawdown', label: 'Drawdown' },
  ]

  // compute drawdown series
  const drawdownData = (() => {
    if (!equityCurve?.length) return []
    let peak = -Infinity
    return equityCurve.map(pt => {
      peak = Math.max(peak, pt.strategy)
      const dd = ((pt.strategy - peak) / peak) * 100
      return { date: pt.date, drawdown: parseFloat(dd.toFixed(2)) }
    })
  })()

  // shorten dates for x-axis
  const short = (d) => d ? d.slice(2, 7) : ''  // "23-01"

  return (
    <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontSize: 12, fontWeight: 600,
            background: tab === t.id ? '#6366f1' : '#1e293b',
            color:      tab === t.id ? '#fff'    : '#94a3b8',
            transition: 'all 0.2s'
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Equity Curve */}
      {tab === 'equity' && equityCurve?.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={equityCurve} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" tickFormatter={short} tick={{ fill: '#64748b', fontSize: 10 }} interval={8} />
            <YAxis tickFormatter={fmt} tick={{ fill: '#64748b', fontSize: 10 }} width={60} />
            <Tooltip content={<CustomTooltipEquity />} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
            <ReferenceLine y={1} stroke="#334155" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="strategy" name="ML Strategy"
              stroke="#6366f1" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="spy" name="SPY Benchmark"
              stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
          </LineChart>
        </ResponsiveContainer>
      )}

      {/* Weekly Returns Bar */}
      {tab === 'weekly' && weeklyReturns?.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={weeklyReturns} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="week" tickFormatter={short} tick={{ fill: '#64748b', fontSize: 10 }} interval={8} />
            <YAxis tickFormatter={v => `${v}%`} tick={{ fill: '#64748b', fontSize: 10 }} width={50} />
            <Tooltip content={<CustomTooltipBar />} />
            <ReferenceLine y={0} stroke="#475569" />
            <Bar dataKey="return" name="Weekly Return" radius={[2, 2, 0, 0]}>
              {weeklyReturns.map((entry, i) => (
                <Cell key={i} fill={entry.return >= 0 ? '#22c55e' : '#ef4444'} opacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* Drawdown */}
      {tab === 'drawdown' && drawdownData.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={drawdownData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" tickFormatter={short} tick={{ fill: '#64748b', fontSize: 10 }} interval={8} />
            <YAxis tickFormatter={v => `${v}%`} tick={{ fill: '#64748b', fontSize: 10 }} width={55} />
            <Tooltip content={<CustomTooltipBar />} />
            <ReferenceLine y={0} stroke="#475569" />
            <Line type="monotone" dataKey="drawdown" name="Drawdown"
              stroke="#ef4444" strokeWidth={1.5} dot={false} fill="#ef444420" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
