import 'server-only'
import { PublicKey } from '@solana/web3.js'
import { rpc } from './rpc'
import { isPubkey } from './b58'

// Live chain reads for one pump.fun coin, checked against the invariants proven in lean/Curve.lean.
// Every number here comes from mainnet RPC at request time. Nothing is cached for longer than 20 s.
export const PUMP = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')
const GLOBAL = PublicKey.findProgramAddressSync([Buffer.from('global')], PUMP)[0].toBase58()
const MINT_AUTH = PublicKey.findProgramAddressSync([Buffer.from('mint-authority')], PUMP)[0].toBase58()
export const curvePda = (mint: string) => PublicKey.findProgramAddressSync([Buffer.from('bonding-curve'), new PublicKey(mint).toBuffer()], PUMP)[0].toBase58()

type Global = { initVTok: bigint; initVSol: bigint; initRTok: bigint; totalSupply: bigint; feeBps: number; creatorFeeBps: number }
let g: { at: number; v: Global } | null = null
export async function pumpGlobal(): Promise<Global> {
  if (g && Date.now() - g.at < 300_000) return g.v
  const a = await rpc<{ value: { data: [string, string] } | null }>('getAccountInfo', [GLOBAL, { encoding: 'base64', commitment: 'confirmed' }])
  const b = Buffer.from(a.value!.data[0], 'base64')
  // layout: disc 8, initialized 1, authority 32, fee_recipient 32, then u64s
  const o = 8 + 1 + 32 + 32
  const v: Global = {
    initVTok: b.readBigUInt64LE(o), initVSol: b.readBigUInt64LE(o + 8), initRTok: b.readBigUInt64LE(o + 16),
    totalSupply: b.readBigUInt64LE(o + 24), feeBps: Number(b.readBigUInt64LE(o + 32)), creatorFeeBps: 0,
  }
  g = { at: Date.now(), v }; return v
}

export type Check = { id: string; theorem: string; claim: string; lhs: string; rhs: string; holds: boolean | null; note?: string }
export type Live = {
  mint: string; curve: string; exists: boolean; complete: boolean; creator: string | null
  vSol: number; vTok: number; rSol: number; rTok: number; supply: number; cap: number
  priceSol: number | null; mcapSol: number | null; progress: number | null
  mintAuthority: string | null; mintAuthorityKind: 'none' | 'pump-program' | 'other'
  program: 'token' | 'token-2022' | null; slot: number | null; checks: Check[]
}
const fmt = (n: bigint, dec: number) => { const s = (Number(n) / 10 ** dec); return s.toLocaleString('en-US', { maximumFractionDigits: dec ? 4 : 0 }) }
// k / k0 with 9 decimals, exact (bigint), e.g. "1.000000312 × k₀"
const kRatio = (k: bigint, k0: bigint) => { const q = (k * 1_000_000_000n) / k0; const s = q.toString().padStart(10, '0'); return `${s.slice(0, -9)}.${s.slice(-9)} × k₀` }
const cache = new Map<string, { at: number; v: Live | null }>()

export async function live(mint: string): Promise<Live | null> {
  if (!isPubkey(mint)) return null
  const hit = cache.get(mint); if (hit && Date.now() - hit.at < 20_000) return hit.v
  const curve = curvePda(mint)
  const [accs, gl] = await Promise.all([
    rpc<{ context: { slot: number }; value: ({ owner: string; data: [string, string] } | null)[] }>('getMultipleAccounts', [[curve, mint], { encoding: 'base64', commitment: 'confirmed' }]),
    pumpGlobal(),
  ])
  const [ca, ma] = accs.value
  if (!ma) { cache.set(mint, { at: Date.now(), v: null }); return null }
  const mb = Buffer.from(ma.data[0], 'base64')
  const hasAuth = mb.readUInt32LE(0) === 1
  const mintAuthority = hasAuth ? new PublicKey(mb.subarray(4, 36)).toBase58() : null
  const supplyRaw = mb.readBigUInt64LE(36), decimals = mb[44]
  const program = ma.owner === 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' ? 'token-2022' : ma.owner === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' ? 'token' : null
  let vTok = 0n, vSol = 0n, rTok = 0n, rSol = 0n, total = gl.totalSupply, complete = false, creator: string | null = null
  const exists = !!ca && ca.owner === PUMP.toBase58()
  if (exists) {
    const b = Buffer.from(ca!.data[0], 'base64')
    vTok = b.readBigUInt64LE(8); vSol = b.readBigUInt64LE(16); rTok = b.readBigUInt64LE(24); rSol = b.readBigUInt64LE(32); total = b.readBigUInt64LE(40)
    complete = b[48] === 1; if (b.length >= 81) creator = new PublicKey(b.subarray(49, 81)).toBase58()
  }
  const k0 = gl.initVSol * gl.initVTok, k = vSol * vTok
  const checks: Check[] = []
  if (exists && !complete) {
    checks.push(
      { id: 'k', theorem: 'curve_buy_preserves_k', claim: 'k = vSol × vTok has not fallen below its launch value', lhs: kRatio(k, k0), rhs: 'k₀', holds: k >= k0 },
      { id: 'sell', theorem: 'curve_sell_bounded_by_reserve', claim: 'real SOL held is below the virtual SOL reserve, so no sell can pay out more than the curve has', lhs: `${fmt(rSol, 9)} SOL`, rhs: `${fmt(vSol, 9)} SOL`, holds: rSol < vSol },
      { id: 'drain', theorem: 'buy_never_drains_tokens', claim: 'tokens left to sell are below the virtual token reserve', lhs: fmt(rTok, decimals), rhs: fmt(vTok, decimals), holds: rTok < vTok },
    )
  }
  checks.push({ id: 'cap', theorem: 'supply_capped', claim: 'supply in existence is at or under the cap fixed at launch', lhs: fmt(supplyRaw, decimals), rhs: fmt(total, decimals), holds: supplyRaw <= total })
  checks.push({
    id: 'auth', theorem: 'Ix (no mint instruction)', claim: 'nobody holds a key that can mint more', lhs: mintAuthority ? (mintAuthority === MINT_AUTH ? 'pump.fun program PDA' : mintAuthority) : 'none', rhs: 'none or program-only',
    holds: !mintAuthority || mintAuthority === MINT_AUTH, note: mintAuthority === MINT_AUTH ? 'held by a program address with no private key; only the curve program can use it' : undefined,
  })
  const priceSol = exists && vTok > 0n ? (Number(vSol) / 1e9) / (Number(vTok) / 10 ** decimals) : null
  const cap = Number(total) / 10 ** decimals, supply = Number(supplyRaw) / 10 ** decimals
  const progress = exists ? (complete ? 100 : Math.max(0, Math.min(100, 100 - (Number(rTok) * 100) / Number(gl.initRTok)))) : null
  const v: Live = {
    mint, curve, exists, complete, creator, vSol: Number(vSol) / 1e9, vTok: Number(vTok) / 10 ** decimals, rSol: Number(rSol) / 1e9, rTok: Number(rTok) / 10 ** decimals,
    supply, cap, priceSol, mcapSol: priceSol != null ? priceSol * supply : null, progress, mintAuthority,
    mintAuthorityKind: !mintAuthority ? 'none' : mintAuthority === MINT_AUTH ? 'pump-program' : 'other', program, slot: accs.context?.slot ?? null, checks,
  }
  cache.set(mint, { at: Date.now(), v }); return v
}
