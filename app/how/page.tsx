import Link from 'next/link'
export const metadata = { title: 'How it works · LeanPad' }
const faq: [string, React.ReactNode][] = [
  ['What does Lean actually prove here?', <>That the curve model in Curve.lean can never reach a bad state. A buy never lowers k = vSol × vTok and never empties the token side. A sell never pays out more SOL than the curve holds. Supply never passes the cap set at launch, and there is no instruction that mints, withdraws or changes the fee. The bounty condition, “some reachable state breaks these rules”, is then proven false.</>],
  ['Is the program my coin runs on written in Lean?', <>Not yet. Coins launch on pump.fun’s bonding-curve program, which is written in Rust. It uses the same virtual constant-product formula as the model, and each coin page reads the real curve from mainnet and checks it against the theorems. Compiling Curve.lean into its own on-chain program with lean-svm is the next step, and it is not deployed.</>],
  ['Is the bounty real money?', <>Not yet. The bounty vault is a program that has not been deployed, so it holds 0 SOL and the site says so on every coin. The claim condition and the proof that it can’t be met are real today.</>],
  ['Who signs and who gets the fees?', <>You do. The site builds an unsigned transaction, simulates it on mainnet, and Phantom asks you to sign. You are the coin’s on-chain creator, so pump.fun’s creator fees go to your wallet. The site takes no fee and never holds a key.</>],
  ['What is lean-svm?', <>An open-source compiler by Anatoly Yakovenko that turns Lean 4 programs into Solana sBPF bytecode, so the code you prove is the code that runs. Its repo includes a bonding-curve example with proofs, and this site’s formulas follow it. <a href="https://github.com/aeyakovenko/lean-svm" target="_blank" rel="noreferrer" style={{ borderBottom: '1px solid var(--line)' }}>github.com/aeyakovenko/lean-svm</a>. This site is not affiliated with him, Solana Labs or Anza.</>],
  ['Can I check a coin that wasn’t launched here?', <>Yes. Paste any pump.fun mint on the home page and you get the same live checks. Its page says plainly that it was not launched here.</>],
]
export default function Page() {
  return <div className="wrap">
    <div className="pagehead"><span className="label">How it works</span><h1>Proof first, then the coin.</h1><p>Every coin here shares one launch curve. Its rules are written as Lean 4 theorems, Lean checks them, and each coin’s page checks the live chain against them on every load.</p></div>
    <div className="rt" style={{ marginBottom: 56 }}>
      <section className="panel"><div className="ph"><h3>Real today</h3><span className="pill"><span className="dot" />mainnet</span></div><ul>
        <li>Launches are real pump.fun mainnet coins, signed and paid for by your own wallet.</li>
        <li>Every launch is simulated on mainnet before your wallet opens.</li>
        <li>The board lists coins only after their create transaction is verified on-chain.</li>
        <li>Curve, supply and mint-authority numbers are live mainnet reads.</li>
        <li>Curve.lean is a real Lean 4 file. It type-checks with no errors and no sorry.</li>
      </ul></section>
      <section className="panel"><div className="ph"><h3>Not live yet</h3><span className="pill"><span className="dot warn" />planned</span></div><ul>
        <li>The bounty vault program is not deployed, so each coin’s bounty holds 0 SOL.</li>
        <li>The curve program compiled from Lean with lean-svm is not deployed. Coins run on pump.fun’s Rust program.</li>
        <li>The theorems are about the model of the curve, and the live checks compare the real curve to it.</li>
      </ul></section>
    </div>
    <div className="faq" style={{ marginBottom: 90 }}>{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    <div className="row" style={{ marginBottom: 90 }}><Link href="/launch" className="btn solid big">Launch a coin</Link><Link href="/lean" className="btn big">Read Curve.lean</Link></div>
    <p className="mono dim" style={{ marginBottom: 60 }}>Not affiliated with pump.fun. Memecoins are risky; only use money you can afford to lose.</p>
  </div>
}
