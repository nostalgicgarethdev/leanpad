'use client'
import { useState } from 'react'
// Slim strip for LeanPad's own coin: ticker, full address, copy, pump.fun link.
export default function CAStrip({ ca, ticker, compact = false }: { ca: string; ticker: string; compact?: boolean }) {
  const [ok, setOk] = useState(false)
  const copy = () => { navigator.clipboard?.writeText(ca); setOk(true); setTimeout(() => setOk(false), 1400) }
  return (
    <div className={compact ? 'castrip compact' : 'castrip'}>
      <span className="ct-k">{compact ? 'Official coin' : 'LeanPad’s official coin'}</span>
      <span className="ct-t">{ticker}</span>
      <code className="ct-a" title={ca}>{ca}</code>
      <button className="ct-b" onClick={copy}>{ok ? 'Copied' : 'Copy'}</button>
      <a className="ct-l" href={`https://pump.fun/coin/${ca}`} target="_blank" rel="noreferrer">pump.fun</a>
    </div>
  )
}
