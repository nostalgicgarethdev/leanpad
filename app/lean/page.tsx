import { readFile } from 'node:fs/promises'
import path from 'node:path'
import CodeBlock from '../components/Lean'
import lean from '@/lib/lean.json'
export const metadata = { title: 'Curve.lean · LeanPad' }
export default async function Page() {
  const src = await readFile(path.join(process.cwd(), 'public', 'Curve.lean'), 'utf8')
  return <div className="wrap">
    <div className="pagehead"><span className="label">The proof</span><h1>Curve.lean</h1>
      <p>The whole file: {lean.lines} lines of plain Lean 4, no imports and no Mathlib. It was checked with {lean.lean.split(',')[0]} on {lean.checked.slice(0, 10)}: no errors, no sorry, and the only axioms used are Lean’s standard {lean.axioms.join(' and ')}. The pricing formulas follow the BondingCurve example in <a href="https://github.com/aeyakovenko/lean-svm" target="_blank" rel="noreferrer" style={{ borderBottom: '1px solid var(--line)' }}>lean-svm</a>.</p>
      <div className="row" style={{ marginTop: 22 }}><a className="btn solid" href="/Curve.lean" download>Download Curve.lean</a><span className="mono dim">run it yourself: lean Curve.lean</span></div>
    </div>
    <div style={{ paddingBottom: 90 }}><CodeBlock title="lean/Curve.lean" right={<span className="checked"><i />{lean.ok ? 'checked, 0 errors, 0 sorry' : 'not checked'}</span>} code={src} /></div>
  </div>
}
