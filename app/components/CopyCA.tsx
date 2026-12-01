'use client'
import { useState } from 'react'
export default function CopyCA({ mint, label = 'copy' }: { mint: string; label?: string }) {
  const [ok, setOk] = useState(false)
  return <div className="ca"><span>{mint}</span><button onClick={() => { navigator.clipboard?.writeText(mint); setOk(true); setTimeout(() => setOk(false), 1400) }}>{ok ? 'copied' : label}</button></div>
}
