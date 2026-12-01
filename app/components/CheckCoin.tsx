'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
const ok = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)
export default function CheckCoin() {
  const [v, setV] = useState(''), r = useRouter(), s = v.trim()
  return (
    <form className="check" onSubmit={(e) => { e.preventDefault(); if (ok(s)) r.push(`/coin/${s}`) }}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="paste any pump.fun mint address" aria-label="mint address" spellCheck={false} />
      <button className="btn solid big" disabled={!ok(s)}>Check it</button>
    </form>
  )
}
