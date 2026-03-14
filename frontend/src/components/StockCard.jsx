import React from 'react'
import { TrendingUp, TrendingDown, Star } from 'lucide-react'

const bar = (prob) => {
  const pct = Math.round(prob * 100)
  const color = pct >= 65 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444'
  return (
    <div style={{ background: '#1e293b', borderRadius: 4, height: 6, width: '100%', marginTop: 4 }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4,
                    transition: 'width 0.6s ease' }} />
    </div>
  )
}

export default function StockCard({ stock, rank }) {
  const isTop2   = rank <= 2
  const pct      = Math.round(stock.prob * 100)
  const isBuy    = stock.signal === 'BUY'
  const ret1dPos = stock.ret_1d >= 0

  const borderColor = isTop2 ? '#6366f1' : '#1e293b'
  const bg          = isTop2 ? 'linear-gradient(135deg,#13183a 0%,#1a1f3a 100%)' : '#111827'

  return (
    <div style={{
      background: bg,
      border: `1px solid ${borderColor}`,
      borderRadius: 12,
      padding: '16px 18px',
      position: 'relative',
      transition: 'transform 0.2s',
      cursor: 'default',
    }}
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
    >
      {/* Top-2 badge */}
      {isTop2 && (
        <div style={{
          position: 'absolute', top: 10, right: 10,
          background: '#6366f1', borderRadius: 20,
          padding: '2px 8px', fontSize: 10, fontWeight: 700,
          display: 'flex', alignItems: 'center', gap: 3, color: '#fff'
        }}>
          <Star size={10} fill="#fff" />
          {rank === 1 ? 'TOP PICK' : 'SELECTED'}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{
          background: isTop2 ? '#6366f1' : '#334155',
          borderRadius: 8, width: 38, height: 38,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 11, color: '#fff', letterSpacing: 0.5
        }}>
          {stock.ticker.replace('-', '.')}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{stock.ticker}</div>
          <div style={{ color: '#94a3b8', fontSize: 12 }}>${stock.last_close}</div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{
            fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6,
            background: isBuy ? '#052e16' : '#1c1917',
            color: isBuy ? '#4ade80' : '#94a3b8',
            border: `1px solid ${isBuy ? '#166534' : '#292524'}`
          }}>
            {stock.signal}
          </div>
        </div>
      </div>

      {/* Probability bar */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
          <span>P(+return)</span>
          <span style={{ fontWeight: 700, color: pct >= 50 ? '#4ade80' : '#f87171' }}>{pct}%</span>
        </div>
        {bar(stock.prob)}
      </div>

      {/* Weight (top-2 only) */}
      {isTop2 && (
        <div style={{
          background: '#1e293b', borderRadius: 8, padding: '6px 10px',
          marginBottom: 10, display: 'flex', justifyContent: 'space-between'
        }}>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Portfolio Weight</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#818cf8' }}>
            {Math.round(stock.weight * 100)}%
          </span>
        </div>
      )}

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {[
          ['1D Return', `${stock.ret_1d > 0 ? '+' : ''}${stock.ret_1d}%`, stock.ret_1d >= 0],
          ['1W Return', `${stock.ret_5d > 0 ? '+' : ''}${stock.ret_5d}%`, stock.ret_5d >= 0],
          ['RSI(14)',    stock.rsi_14, null],
          ['Vol Ratio', stock.vol_ratio + 'x', null],
        ].map(([label, val, pos]) => (
          <div key={label} style={{ background: '#0f172a', borderRadius: 6, padding: '5px 8px' }}>
            <div style={{ fontSize: 10, color: '#64748b' }}>{label}</div>
            <div style={{
              fontSize: 12, fontWeight: 600, marginTop: 2,
              color: pos === null ? '#cbd5e1' : pos ? '#4ade80' : '#f87171'
            }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
