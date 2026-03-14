import React from 'react'
import { TrendingUp, TrendingDown, Activity, Target, BarChart2, Calendar, Percent, AlertTriangle } from 'lucide-react'

const icons = {
  'Cumulative Return':  TrendingUp,
  'Annualized Return':  TrendingUp,
  'Annualized Vol':     Activity,
  'Sharpe Ratio':       Target,
  'Max Drawdown':       TrendingDown,
  'Hit Rate':           Percent,
  'Avg Weekly Return':  BarChart2,
  'Total Weeks':        Calendar,
}

function MetricCard({ label, value, isPositive }) {
  const Icon = icons[label] || Activity
  const numVal = parseFloat(value)

  const color = isPositive === null ? '#94a3b8'
    : isPositive ? '#4ade80' : '#f87171'

  return (
    <div style={{
      background: '#111827',
      border: '1px solid #1e293b',
      borderRadius: 10,
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <div style={{
        background: '#1e293b', borderRadius: 8,
        width: 36, height: 36,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: color, flexShrink: 0
      }}>
        <Icon size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 18, fontWeight: 700, color }}>{value}</div>
      </div>
    </div>
  )
}

export default function MetricsTable({ metrics }) {
  if (!metrics) return null
  const { cumulative_return, annualized_return, annualized_vol,
          sharpe_ratio, max_drawdown, hit_rate,
          avg_weekly_return, total_weeks } = metrics

  const items = [
    { label: 'Cumulative Return', value: `${cumulative_return}%`,  isPositive: cumulative_return  >= 0 },
    { label: 'Annualized Return', value: `${annualized_return}%`,  isPositive: annualized_return  >= 0 },
    { label: 'Sharpe Ratio',      value: sharpe_ratio,             isPositive: sharpe_ratio        >= 1 },
    { label: 'Max Drawdown',      value: `${max_drawdown}%`,       isPositive: max_drawdown        >= -10 },
    { label: 'Annualized Vol',    value: `${annualized_vol}%`,     isPositive: null },
    { label: 'Hit Rate',          value: `${hit_rate}%`,           isPositive: hit_rate            >= 50 },
    { label: 'Avg Weekly Return', value: `${avg_weekly_return}%`,  isPositive: avg_weekly_return   >= 0 },
    { label: 'Total Weeks',       value: total_weeks,              isPositive: null },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
      {items.map(i => <MetricCard key={i.label} {...i} />)}
    </div>
  )
}
