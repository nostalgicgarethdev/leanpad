'use client'
import { useEffect, useState } from 'react'
import { short } from '@/lib/util'
import { post, signAndSend, current, connect } from './wallet'
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const rejected = (e: unknown) => /reject|denied|declin|cancel/i.test(String((e as Error)?.message || e))
async function confirmed(sig: string, ms = 75_000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    const r = await fetch(`/api/tx/status?sig=${sig}`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null)
    if (r?.status === 'failed') throw new Error('The transaction failed on-chain. Nothing was created; only the network fee was used.')
    if (r?.status === 'confirmed') return
    await sleep(1500)
  }
  throw new Error(`Sent (tx ${short(sig, 6)}) but not confirmed yet. Do not launch again: check Solscan in a minute.`)
}
export default function Launch({ site }: { site: string }) {
  const [f, setF] = useState({ name: '', symbol: '', description: '', twitter: '', telegram: '' })
  const [img, setImg] = useState<{ type: string; b64: string; name: string; url: string } | null>(null)
  const [dev, setDev] = useState('0'), devSol = Math.max(0, Number(dev) || 0)
  const [q, setQ] = useState<{ tokens: number; pct: number } | null>(null)
  const [log, setLog] = useState<string[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState<{ mint: string; sig: string } | null>(null)
  const say = (m: string) => setLog((l) => [...l, m])
  useEffect(() => { setQ(null); if (!(devSol > 0)) return; const t = setTimeout(() => fetch(`/api/launch/quote?sol=${devSol}`).then((r) => r.json()).then((j) => j.ok && setQ(j)).catch(() => {}), 350); return () => clearTimeout(t) }, [devSol])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: k === 'symbol' ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) : e.target.value })
  const pick = (file?: File | null) => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 1_000_000) { setErr('Image must be PNG, JPEG, WebP or GIF, under 1 MB.'); return }
    setErr(''); const r = new FileReader(); r.onload = () => setImg({ type: file.type, b64: String(r.result).split(',')[1], name: file.name, url: String(r.result) }); r.readAsDataURL(file)
  }
  const can = f.name.trim().length >= 2 && f.symbol.length >= 2 && !!img && !busy
  async function launch() {
    setErr(''); setLog([]); setBusy(true)
    try {
      const c = current() || (await connect())
      const { Keypair, VersionedTransaction } = await import('@solana/web3.js')
      const mintKp = Keypair.generate(), mint = mintKp.publicKey.toBase58()
      say('uploading image and metadata')
      const meta = await post<{ uri: string }>('/api/launch/meta', { name: f.name, symbol: f.symbol, description: f.description || `${f.name} launched on LeanPad. Its curve is specified in Lean 4: ${site}/coin/${mint}`, website: `${site}/coin/${mint}`, twitter: f.twitter, telegram: f.telegram, contentType: img!.type, imageBase64: img!.b64 })
      say('building the create transaction')
      const b = await post<any>('/api/launch/build', { creator: c.address, mint, uri: meta.uri, name: f.name, symbol: f.symbol, devBuySol: devSol })
      say(`mainnet simulation: ${b.sim.ok === true ? `ok, ${b.sim.units?.toLocaleString()} compute units${b.sim.costSol != null ? `, about ${b.sim.costSol} SOL` : ''}` : b.sim.ok === false ? 'failed' : 'unavailable'}`)
      if (b.sim.ok === false) throw new Error('The simulation says this launch would fail, usually because the wallet is short on SOL. Nothing was sent.')
      const tx = VersionedTransaction.deserialize(fromB64(b.transaction)); tx.sign([mintKp])
      say('approve in Phantom')
      const sig = await signAndSend(c, tx)
      say(`sent ${short(sig, 6)}, confirming`); await confirmed(sig)
      say('checking it on-chain and adding it to the board')
      for (let i = 0; ; i++) { try { await post('/api/launch/record', { mint, launcher: c.address, signature: sig }); break } catch (e) { if (i > 10 || (e as { status?: number }).status === 422) throw e; await sleep(2500) } }
      setDone({ mint, sig })
    } catch (e) { setErr(rejected(e) ? 'Cancelled in Phantom. Nothing was launched and no SOL moved.' : (e as Error).message) } finally { setBusy(false) }
  }
  if (done) return (
    <section className="panel" style={{ maxWidth: 640 }}>
      <span className="label">Launched</span>
      <h2 className="serif" style={{ fontWeight: 400, fontSize: 40, margin: '10px 0' }}>Your coin is live.</h2>
      <p className="dim">The curve checks run against it from now on, on every page load.</p>
      <div className="row" style={{ marginTop: 18 }}><a className="btn solid big" href={`/coin/${done.mint}`}>Open the coin page</a><a className="btn big" href={`https://solscan.io/tx/${done.sig}`} target="_blank" rel="noreferrer">View on Solscan</a></div>
    </section>
  )
  return (
    <div className="launch-grid">
      <section className="panel">
        <div className="ph"><h3>The coin</h3><span className="label">Step 1 of 2</span></div>
        <div className="two-in">
          <label className="fld"><span>Name</span><input className="input" value={f.name} onChange={set('name')} maxLength={32} placeholder="Golden Age" /></label>
          <label className="fld"><span>Ticker</span><input className="input" value={f.symbol} onChange={set('symbol')} placeholder="GOLD" /></label>
        </div>
        <label className="fld"><span>Description <i className="dim">(optional)</i></span><textarea value={f.description} onChange={set('description')} maxLength={400} rows={3} /></label>
        <div className="two-in">
          <label className="fld"><span>X <i className="dim">(optional)</i></span><input className="input" value={f.twitter} onChange={set('twitter')} placeholder="@handle" /></label>
          <label className="fld"><span>Telegram <i className="dim">(optional)</i></span><input className="input" value={f.telegram} onChange={set('telegram')} placeholder="t.me/…" /></label>
        </div>
        <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]) }}>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img ? <><img className="thumb" src={img.url} alt="" width={56} height={56} /><span>{img.name}</span></> : <span>Choose an image<br /><i className="dim mono">png, jpg, webp or gif, up to 1 MB</i></span>}
        </label>
        <div className="fld" style={{ marginTop: 18 }}><span>First buy <i className="dim">(optional, same transaction)</i></span>
          <div className="seg">{['0', '0.1', '0.5', '1'].map((v) => <button key={v} type="button" className={dev === v ? 'on' : ''} onClick={() => setDev(v)}>{v === '0' ? 'None' : `${v} SOL`}</button>)}</div>
          {q && <span className="mono dim">about {Math.round(q.tokens).toLocaleString()} tokens, {q.pct.toFixed(2)}% of supply</span>}
        </div>
      </section>
      <section className="panel">
        <div className="ph"><h3>Sign and launch</h3><span className="label">Step 2 of 2</span></div>
        <ul className="plain">
          <li>Your wallet signs and pays. This site never holds a key and cannot send anything for you.</li>
          <li>The coin launches on pump.fun’s mainnet bonding curve, and you are its on-chain creator, so its creator fees go to you.</li>
          <li>About <b>0.006 SOL</b> in network and rent costs{devSol > 0 ? <>, plus your <b>{devSol} SOL</b> first buy</> : null}. Every launch is simulated on mainnet before Phantom opens.</li>
          <li>Its page then checks the live curve against the Lean theorems on every load.</li>
        </ul>
        <button className="btn solid big full" disabled={!can} onClick={launch}>{busy ? 'Launching…' : 'Launch coin'}</button>
        {log.length > 0 && <div className="log">{log.map((l, i) => <div key={i}>{l}</div>)}</div>}
        {err && <p className="err">{err}</p>}
        <p className="mono dim" style={{ marginTop: 16 }}>Not affiliated with pump.fun. Memecoins are risky; only use money you can afford to lose.</p>
      </section>
    </div>
  )
}
