'use client'
import { useEffect, useState } from 'react'
import { connect, current, disconnect } from './wallet'
import { short } from '@/lib/util'
export default function WalletButton() {
  const [a, setA] = useState<string | null>(null), [err, setErr] = useState('')
  useEffect(() => { const f = () => setA(current()?.address || null); f(); addEventListener('qp-wallet', f); return () => removeEventListener('qp-wallet', f) }, [])
  if (a) return <button className="btn" onClick={() => disconnect()} title="disconnect">{short(a, 4)}</button>
  return <button className="btn" title={err || 'Connect Phantom'} onClick={() => connect().catch((e) => setErr(String(e?.message || e)))}>Connect</button>
}
