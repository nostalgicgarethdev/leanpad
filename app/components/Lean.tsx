// Tiny Lean 4 highlighter for display. Server component, no runtime cost.
const KW = /^(theorem|def|structure|inductive|where|let|if|then|else|by|fun|match|with|namespace|end|deriving|intro|exact|show|have|cases|omega|simp|rw|apply|unfold|refine|obtain|induction|split|contradiction|some|none|∀|∃|¬)$/
const TY = /^(Nat|Prop|Option|State|Ix|Safe|Reachable|BountyClaimable|bps)$/
export function Lean({ code }: { code: string }) {
  const out: React.ReactNode[] = []
  code.split('\n').forEach((line, li) => {
    const ci = line.indexOf('--')
    const body = ci >= 0 ? line.slice(0, ci) : line, com = ci >= 0 ? line.slice(ci) : ''
    body.split(/(\s+|[()\[\]{}:,.⟨⟩])/).forEach((tok, ti) => {
      if (!tok) return
      const k = `${li}-${ti}`
      if (KW.test(tok)) out.push(<span key={k} className="k">{tok}</span>)
      else if (TY.test(tok)) out.push(<span key={k} className="t">{tok}</span>)
      else if (/^[≤≥∧∨→↔×]$|^:=$/.test(tok)) out.push(<span key={k} className="y">{tok}</span>)
      else if (/^\d+$/.test(tok)) out.push(<span key={k} className="s">{tok}</span>)
      else out.push(tok)
    })
    if (com) out.push(<span key={`${li}c`} className="c">{com}</span>)
    out.push('\n')
  })
  return <pre>{out}</pre>
}
export default function CodeBlock({ code, title, right }: { code: string; title: string; right?: React.ReactNode }) {
  return <div className="code"><div className="hd"><span>{title}</span>{right}</div><Lean code={code} /></div>
}
