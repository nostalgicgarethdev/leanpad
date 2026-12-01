import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { live } from '@/lib/curve'
import { launchOf, metaOf } from '@/lib/store'
import { isPubkey } from '@/lib/b58'
import { short } from '@/lib/util'
import CopyCA from '@/app/components/CopyCA'
import CodeBlock from '@/app/components/Lean'
import Thumb from '@/app/components/Thumb'
import lean from '@/lib/lean.json'
export const dynamic = 'force-dynamic'
const stmt = (n: string) => lean.items.find((x) => x.name === n)?.lean || ''
export async function generateMetadata({ params }: { params: Promise<{ mint: string }> }): Promise<Metadata> {
  const m = (await params).mint
  const rec = await launchOf(m).catch(() => null)
  return { title: rec ? `${rec.name} ($${rec.symbol}) · LeanPad` : `${short(m, 4)} · curve check · LeanPad` }
}
const sol = (n: number | null | undefined, d = 3) => (n == null ? '–' : `${n.toLocaleString('en-US', { maximumFractionDigits: d })} SOL`)
export default async function Page({ params }: { params: Promise<{ mint: string }> }) {
  const m = (await params).mint
  if (!isPubkey(m)) notFound()
  const [l, rec] = await Promise.all([live(m).catch(() => null), launchOf(m)])
  if (!l) notFound()
  const meta = rec ? rec : await metaOf(m).catch(() => null)
  const name = meta?.name || 'Unknown coin', symbol = (meta as any)?.symbol || '?', image = meta?.image || null
  const holds = l.checks.filter((c) => c.holds === true).length
  return (
    <div className="wrap">
      <section className="coin-head">
        <Thumb src={image} size={84} radius={18} />
        <div style={{ minWidth: 0 }}>
          <span className="label">{rec ? `Launched here ${new Date(rec.at).toISOString().slice(0, 10)}` : 'Not launched here · checked anyway'}</span>
          <h1 style={{ marginTop: 8 }}>{name} <span className="tk">${symbol}</span></h1>
        </div>
        <div className="row"><CopyCA mint={m} /></div>
      </section>
      <div className="coin-grid">
        <div>
          <section className="panel">
            <div className="ph"><h3>The theorems, checked against mainnet</h3><span className="pill"><span className={`dot ${holds === l.checks.length ? '' : 'acc'}`} />{holds} of {l.checks.length} hold</span></div>
            <p className="dim" style={{ marginTop: -6, fontSize: 14 }}>Read at slot {l.slot?.toLocaleString() ?? '–'} from Solana mainnet. Each row is a theorem from Curve.lean, and the numbers come straight from this coin’s bonding curve and mint accounts.</p>
            {l.complete && <div className="note"><b>Graduated.</b> This curve has finished and its liquidity has moved to a pool, so the curve checks no longer apply. Only the supply and mint checks still run.</div>}
            {!l.exists && <div className="note"><b>No pump.fun curve.</b> This mint does not have a pump.fun bonding curve, so only the supply and mint checks run.</div>}
            <div className="inv" style={{ marginTop: 16 }}>{l.checks.map((c) => (
              <div className="inv-row" key={c.id}>
                <span className={c.holds === true ? 'mark-ok' : c.holds === false ? 'mark-no' : 'mark-na'} />
                <div><span className="nm">{c.theorem}</span><p>{c.claim}{c.note ? `. ${c.note[0].toUpperCase()}${c.note.slice(1)}` : ''}.</p></div>
                <div className="v">{c.lhs}<br />{c.id === 'k' ? '≥ ' : c.id === 'cap' ? '≤ ' : c.id === 'auth' ? 'want ' : '< '}{c.rhs}</div>
              </div>
            ))}</div>
          </section>
          <section className="panel">
            <div className="ph"><h3>The Lean statements</h3><Link href="/lean" className="label">full file</Link></div>
            <CodeBlock title="lean/Curve.lean" right={<span className="checked"><i />kernel-checked, 0 sorry</span>} code={[stmt('curve_buy_preserves_k'), stmt('buy_never_drains_tokens'), stmt('curve_sell_bounded_by_reserve'), stmt('supply_capped'), stmt('fee_immutable')].join('\n\n')} />
            <div className="note">These theorems are about the curve model in Curve.lean, which uses the same virtual constant-product formula as pump.fun’s curve. The program this coin actually runs on is pump.fun’s, which is not written in Lean, so the live checks above are how its real state is held to the model.</div>
          </section>
        </div>
        <div>
          <section className="panel bounty">
            <div className="ph"><h3>The unclaimable bounty</h3><span className="pill"><span className="dot warn" />vault not deployed</span></div>
            <div className="amt">0 SOL</div>
            <span className="dim mono">held · 0 claims · nothing to claim yet</span>
            <CodeBlock title="claim condition" code={`${stmt('BountyClaimable')}\n\n${stmt('bounty_unclaimable')}`} />
            <div className="note"><b>Honest status:</b> the bounty vault is a program that has not been deployed to mainnet, so no SOL is held for this coin yet. The claim condition and the proof that it can’t be met are real and checked by Lean today.</div>
          </section>
          <section className="panel">
            <div className="ph"><h3>Curve</h3><span className="label">live</span></div>
            <div className="kv">
              <span>Progress</span><span>{l.progress == null ? '–' : `${l.progress.toFixed(2)}%`}</span>
              <span>Market cap</span><span>{sol(l.mcapSol, 2)}</span>
              <span>Real SOL in curve</span><span>{sol(l.rSol, 4)}</span>
              <span>Virtual SOL</span><span>{sol(l.vSol, 4)}</span>
              <span>Supply</span><span>{l.supply.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
              <span>Mint authority</span><span>{l.mintAuthorityKind === 'none' ? 'none' : l.mintAuthorityKind === 'pump-program' ? 'program PDA' : short(l.mintAuthority!, 4)}</span>
              <span>Creator</span><span>{l.creator ? short(l.creator, 4) : '–'}</span>
              <span>Token program</span><span>{l.program ?? '–'}</span>
            </div>
            <div className="row" style={{ marginTop: 18 }}>
              <a className="btn" href={`https://pump.fun/coin/${m}`} target="_blank" rel="noreferrer">Trade on pump.fun</a>
              <a className="btn" href={`https://solscan.io/token/${m}`} target="_blank" rel="noreferrer">Solscan</a>
            </div>
            <p className="mono dim" style={{ marginTop: 14 }}>Not affiliated with pump.fun.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
