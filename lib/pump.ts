import 'server-only'
import { PublicKey, VersionedTransaction, TransactionMessage, ComputeBudgetProgram } from '@solana/web3.js'
import { createV2Ix, PUMP } from './pumpcreate'
import { createAndBuyIxs } from './trade'
import { isPubkey } from './b58'
import { rpc } from './rpc'
import { HttpError } from './http'

// pump.fun launch (same flow as the owner's other launchpads):
//   meta  -> server uploads image + metadata to pump.fun IPFS
//   build -> server builds an UNSIGNED create_v2 tx; the creator's own Phantom signs and pays.
//            The coin's on-chain `creator` (who pump.fun pays creator fees to) is the creator's own wallet. No platform fee.
//   check -> verify on-chain that it landed and the bonding curve's creator is the creator's wallet
export const PUMP_PROGRAM = PUMP.toBase58()
const TOKEN_PROGRAMS = new Set(['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'])
const IMPERSONATE = /\b(pump\.?fun|pumpfun|phantom|binance|coinbase|jupiter|raydium|meteora|helius|vercel|openai|official|airdrop|giveaway)\b/i

export function cleanToken(x: { name?: unknown; symbol?: unknown }) {
  const name = String(x.name || '').replace(/[^\p{L}\p{N} ._'$-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 32)
  const symbol = String(x.symbol || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10)
  if (name.length < 2) throw new HttpError(400, 'name needs at least 2 characters')
  if (symbol.length < 2) throw new HttpError(400, 'ticker needs 2 to 10 letters or numbers')
  if (IMPERSONATE.test(name) || IMPERSONATE.test(symbol)) throw new HttpError(400, 'pick a name that does not look like another brand')
  return { name, symbol }
}
const link = (v: unknown, kind?: 'x' | 'tg') => {
  const s = String(v || '').trim(); if (!s) return ''
  if (kind === 'x' && /^@?\w{1,15}$/.test(s)) return `https://x.com/${s.replace('@', '')}`
  if (kind === 'tg' && /^@?\w{4,32}$/.test(s)) return `https://t.me/${s.replace('@', '')}`
  try { const u = new URL(s.startsWith('http') ? s : `https://${s}`); return u.protocol === 'https:' ? u.href.slice(0, 120) : '' } catch { return '' }
}
const TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
// pump.fun's public IPFS endpoint returns a metadata URI usable by both pump.fun and Metaplex (Meteora launches use it too)
export async function uploadMeta(b: any) {
  const { name, symbol } = cleanToken(b)
  const type = String(b.contentType || ''); if (!TYPES[type]) throw new HttpError(400, 'image must be PNG, JPEG, WebP or GIF')
  const img = Buffer.from(String(b.imageBase64 || ''), 'base64'); if (img.length < 64 || img.length > 1_000_000) throw new HttpError(400, 'image must be under 1 MB')
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(img)], { type }), `${symbol}.${TYPES[type]}`)
  form.append('name', name); form.append('symbol', symbol)
  form.append('description', String(b.description || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 400))
  const web = link(b.website), x = link(b.twitter, 'x'), tg = link(b.telegram, 'tg')
  if (web) form.append('website', web); if (x) form.append('twitter', x); if (tg) form.append('telegram', tg)
  form.append('showName', 'true')
  const r = await fetch('https://pump.fun/api/ipfs', { method: 'POST', body: form, signal: AbortSignal.timeout(25_000) })
  const j = await r.json().catch(() => null)
  const uri = j?.metadataUri
  if (!r.ok || typeof uri !== 'string' || !uri.startsWith('https://') || uri.length > 200) throw new HttpError(502, `image upload failed (${r.status}), try again`)
  return { uri, image: typeof j?.metadata?.image === 'string' ? j.metadata.image : null, name, symbol }
}

// measured by mainnet simulation (tests/sim.mts): ~96k CU, ~0.0056 SOL total
export const CU_LIMIT = 150_000, CU_PRICE = 150_000
export async function buildPumpTx(a: { creator: string; feeCreator: string; mint: string; uri: string; name: string; symbol: string; devBuySol?: number }) {
  if (!isPubkey(a.creator) || !isPubkey(a.mint) || !isPubkey(a.feeCreator)) throw new HttpError(400, 'bad key')
  if (!/^https:\/\//.test(a.uri) || a.uri.length > 200) throw new HttpError(400, 'metadata uri must be an https link')
  const user = new PublicKey(a.creator), mint = new PublicKey(a.mint), feeCreator = new PublicKey(a.feeCreator)
  const dev = Number(a.devBuySol) || 0
  // create + buy is ~1,258 bytes with compute-budget ixs, over Solana's 1,232 limit; without them it fits (default 200k CU per ix is plenty)
  // creator == user: the launching wallet keeps every pump.fun creator fee. With a dev buy, create + first buy share ONE tx (atomic).
  let ixs, quote = { sol: 0, tokens: 0, pct: 0 }, cu = CU_LIMIT
  if (dev > 0) { const r = await createAndBuyIxs({ mint, user, creator: feeCreator, name: a.name, symbol: a.symbol, uri: a.uri, sol: dev }); ixs = r.ixs; quote = r.quote; cu = 400_000 }
  else ixs = [createV2Ix({ mint, name: a.name, symbol: a.symbol, uri: a.uri, creator: feeCreator, user })]
  const bh = await rpc<{ value: { blockhash: string } }>('getLatestBlockhash', [{ commitment: 'confirmed' }])
  const msg = new TransactionMessage({ payerKey: user, recentBlockhash: bh.value.blockhash, instructions: dev > 0 ? ixs : [ComputeBudgetProgram.setComputeUnitLimit({ units: cu }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: CU_PRICE }), ...ixs] }).compileToV0Message()
  let raw: Uint8Array
  try { raw = new VersionedTransaction(msg).serialize() } catch { throw new HttpError(400, 'This launch is too big for one Solana transaction. Shorten the name or ticker and try again.') }
  return Object.assign(Buffer.from(raw), { quote })
}
export function createArgCreator(data: Uint8Array): string | null {
  try { const b = Buffer.from(data); let o = 8; for (let i = 0; i < 3; i++) { const n = b.readUInt32LE(o); o += 4 + n } return new PublicKey(b.subarray(o, o + 32)).toBase58() } catch { return null }
}

export async function simulate(b64: string, payer: string) {
  try {
    const [sim, bal] = await Promise.all([
      rpc('simulateTransaction', [b64, { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed', accounts: { addresses: [payer], encoding: 'base64' } }], 12_000),
      rpc('getBalance', [payer, { commitment: 'confirmed' }]),
    ])
    const v = sim?.value || {}, pre = bal?.value ?? null, post = v.accounts?.[0]?.lamports ?? null
    return { ok: !v.err, err: v.err || null, units: v.unitsConsumed ?? null, costSol: pre != null && post != null && !v.err ? +((pre - post) / 1e9).toFixed(6) : null, logs: v.err ? (v.logs || []).slice(-6) : [] }
  } catch (e) { return { ok: null, err: null, units: null, costSol: null, logs: [], note: `simulation unavailable: ${(e as Error).message}`.slice(0, 160) } }
}

// the landed create tx: signed and paid by `creator`, creates `mint` on pump.fun, curve creator == creator
export async function verifyPumpLaunch(a: { signature: string; mint: string; creator: string }) {
  const tx = await rpc('getTransaction', [a.signature, { encoding: 'json', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }], 12_000).catch(() => null)
  if (!tx) return { ok: false as const, error: 'transaction not found yet' }
  if (tx.meta?.err) return { ok: false as const, error: 'transaction failed on-chain' }
  const keys: string[] = [...(tx.transaction?.message?.accountKeys || []), ...(tx.meta?.loadedAddresses?.writable || []), ...(tx.meta?.loadedAddresses?.readonly || [])].map((k: any) => (typeof k === 'string' ? k : k.pubkey))
  if (keys[0] !== a.creator) return { ok: false as const, error: 'your wallet did not sign and pay this transaction' }
  const signers = tx.transaction?.message?.header?.numRequiredSignatures || 1
  const created = (tx.meta?.logMessages || []).some((l: string) => /Instruction: Create/.test(l))
  if (!keys.includes(a.mint) || !keys.includes(PUMP_PROGRAM) || keys.indexOf(a.mint) >= signers || !created) return { ok: false as const, error: 'not a pump.fun create for that mint' }
  return { ok: true as const, slot: tx.slot as number }
}
export const isTokenProgram = (o: string) => TOKEN_PROGRAMS.has(o)
