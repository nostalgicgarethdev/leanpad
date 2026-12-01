import Link from 'next/link'
import BottleDots from './components/BottleDots'
import HalftoneBg from './components/HalftoneBg'
import CodeBlock from './components/Lean'
import Board from './components/Board'
import CheckCoin from './components/CheckCoin'
import { board } from '@/lib/board'
import { storeReady } from '@/lib/store'
import lean from '@/lib/lean.json'
export const dynamic = 'force-dynamic'
const pick = (n: string) => lean.items.find((x) => x.name === n)!.lean
export default async function Home() {
  const rows = await board().catch(() => [])
  return (
    <>
      <section className="hero"><HalftoneBg /><div className="wrap">
        <div>
          <span className="pill"><span className="dot" />Curve.lean checks: 0 sorry, {lean.items.filter((x) => x.kind === 'theorem').length} theorems</span>
          <h1>Coins that come<br />with a <em>proof.</em></h1>
          <p className="lede">Launch a Solana coin whose curve rules are written as Lean 4 theorems. Its page shows each theorem and checks the live chain against it. The bounty for breaking one is a theorem too, and it says nobody can claim it.</p>
          <div className="row"><Link href="/launch" className="btn solid big">Launch a coin</Link><Link href="/lean" className="btn big">Read the proof</Link></div>
        </div>
        <div className="field"><BottleDots /></div>
      </div></section>

      <section className="sec"><div className="wrap two">
        <div>
          <span className="label">The idea</span>
          <h2>A bug bounty you can prove is impossible to claim.</h2>
          <p className="sub">Here the rules of the launch curve are written as Lean 4 theorems and checked by Lean’s kernel: supply is capped, a buy can’t empty the curve, a sell can’t pay out more than the curve holds, and the fee can’t be changed. The bounty pays whoever reaches a state where any of that breaks. The last theorem shows that state can’t be reached.</p>
          <p className="sub" style={{ marginTop: 16 }}>Toly put it this way: <a href="https://x.com/toly/status/2126784075163967704" target="_blank" rel="noreferrer" style={{ borderBottom: '1px solid var(--line)' }}>“I can build the most complex defi products in lean and have it prove that my bug bounty is impossible to claim.”</a></p>
        </div>
        <div>
          <CodeBlock title="lean/Curve.lean" right={<span className="checked"><i />checked · {lean.lean.split(',')[0]}</span>} code={`${pick('BountyClaimable')}\n\n${pick('bounty_unclaimable')} := by\n  intro ⟨s, hr, hbad⟩\n  exact hbad (reachable_safe hr)`} />
        </div>
      </div>
      <div className="wrap"><div className="three">
        <div><span className="num">01</span><h3>Launch</h3><p>Name it, pick an image, sign once in Phantom. It goes live on pump.fun’s mainnet curve with you as the creator.</p></div>
        <div><span className="num">02</span><h3>Read the theorems</h3><p>Every coin page carries the Lean statements for its curve, from the same file Lean checks with zero sorry.</p></div>
        <div><span className="num">03</span><h3>Watch them hold</h3><p>On each load the page reads the curve from mainnet and checks the numbers against each theorem, in the open.</p></div>
      </div></div></section>

      <section className="sec texture" id="board"><HalftoneBg gap={18} strength={0.8} /><div className="wrap">
        <div className="board-h"><div><span className="label">Live board · mainnet</span><h2 style={{ margin: '10px 0 0' }}>Launched here.</h2></div><Link href="/launch" className="btn">Launch a coin</Link></div>
        <Board rows={rows} ready={storeReady()} />
      </div></section>

      <section className="sec"><div className="wrap">
        <span className="label">Try it on anything</span>
        <h2>Check any pump.fun coin against the theorems.</h2>
        <p className="sub">Paste a mint. We read its bonding curve and mint account from Solana mainnet and run the same checks a coin launched here gets.</p>
        <CheckCoin />
      </div></section>
    </>
  )
}
