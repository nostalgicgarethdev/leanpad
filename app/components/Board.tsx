import Link from 'next/link'
import type { BoardRow } from '@/lib/board'
import { short } from '@/lib/util'
import Thumb from './Thumb'
const ago = (t: number) => { const s = (Date.now() - t) / 1000; return s < 3600 ? `${Math.max(1, Math.round(s / 60))}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago` }
export default function Board({ rows, ready }: { rows: BoardRow[]; ready: boolean }) {
  if (!rows.length) return (
    <div className="empty">
      <div><h3>No coins yet. The first one is yours.</h3><p>{ready ? 'Every coin launched here shows up on this board straight from the chain, with its curve checked live.' : 'The board is being connected.'}</p></div>
      <Link href="/launch" className="btn solid big">Launch the first coin</Link>
    </div>
  )
  return (
    <div className="grid">{rows.map((r) => (
      <Link key={r.mint} href={`/coin/${r.mint}`} className="card">
        <div className="top">
          <Thumb src={r.image} size={48} />
          <div style={{ minWidth: 0 }}><b>{r.name}</b> <span className="dim">${r.symbol}</span><div className="mono dim">by {short(r.launcher, 4)} · {ago(r.at)}</div></div>
        </div>
        <div className="bar-prog"><i style={{ width: `${r.live?.progress ?? 0}%` }} /></div>
        <div className="meta"><span>{r.live?.mcapSol != null ? `${r.live.mcapSol.toFixed(1)} SOL mcap` : '–'}</span><span>{r.allHold == null ? 'checking' : r.allHold ? 'all checks hold' : 'check failed'}</span></div>
      </Link>
    ))}</div>
  )
}
