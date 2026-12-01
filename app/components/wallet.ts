'use client'
import { b58encode } from '@/lib/b58'

// Phantom ONLY, via Wallet Standard (fallback: window.phantom.solana with isPhantom).
// Nothing runs until the user taps Connect: the Wallet Standard registry is loaded lazily inside connect().
// EVM wallets and MetaMask are filtered out completely (by name and by isMetaMask flags). window.ethereum is never read.
// Reused from SPYDERPAD / zsolvers (same rules as SPYDERNET / usefiat). PimpBags asks Phantom only for launch and trade transactions (
// sign the coin record) and, only when launching, the launch transaction(s) the creator pays for.

type Account = { address: string; chains?: readonly string[] }
type StdWallet = {
  name: string; chains: readonly string[]; accounts: readonly Account[]
  features: Record<string, any>
}
type Legacy = {
  isPhantom?: boolean; isMetaMask?: boolean; _metamask?: unknown
  connect(): Promise<{ publicKey: { toString(): string } }>
  disconnect?(): Promise<void>
  signMessage(msg: Uint8Array, display?: 'utf8'): Promise<{ signature: Uint8Array }>
  signAndSendTransaction?(tx: unknown): Promise<{ signature: string | Uint8Array }>
  signTransaction?(tx: unknown): Promise<{ serialize(): Uint8Array }>
  publicKey?: { toString(): string } | null
  isConnected?: boolean
}
export type Conn = { address: string; kind: 'standard' | 'legacy'; std?: StdWallet; account?: Account; legacy?: Legacy }

const BLOCKED = /metamask|meta mask|rabby|ethereum|evm|coinbase/i
const blocked = (name: unknown, obj: unknown) => {
  if (BLOCKED.test(String(name || ''))) return true
  try { const o = obj as { isMetaMask?: boolean; _metamask?: unknown }; return !!(o && (o.isMetaMask || o._metamask)) } catch { return true }
}
const isPhantomStd = (w: StdWallet) => !blocked(w.name, w) && /^phantom$/i.test(String(w.name || '').trim()) &&
  (w.chains || []).some((c) => String(c).startsWith('solana:')) && !!w.features?.['standard:connect'] && !!w.features?.['solana:signMessage']

let conn: Conn | null = null
const announce = () => { try { window.dispatchEvent(new Event('qp-wallet')) } catch { /* ssr */ } }
export const current = () => conn

async function findStandard(waitMs = 700): Promise<StdWallet | null> {
  const { getWallets } = await import('@wallet-standard/app')
  const reg = getWallets()
  // prefer a Phantom entry that can send or at least sign transactions; don't require it (sign-in only needs signMessage)
  const canTx = (w: StdWallet) => !!(w.features?.['solana:signAndSendTransaction'] || w.features?.['solana:signTransaction'])
  const pick = () => { const all = (reg.get() as unknown as StdWallet[]).filter(isPhantomStd); return all.find(canTx) || all[0] || null }
  const now = pick()
  if (now && canTx(now)) return now
  return new Promise((res) => {
    const off = reg.on('register', () => { const w = pick(); if (w && canTx(w)) { off(); clearTimeout(t); res(w) } })
    const t = setTimeout(() => { off(); res(pick()) }, waitMs)
  })
}

function legacyPhantom(): Legacy | null {
  if (typeof window === 'undefined') return null
  const p = (window as unknown as { phantom?: { solana?: Legacy } }).phantom?.solana
  return p && p.isPhantom && !blocked('', p) ? p : null
}

export const isMobile = () => typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
export const phantomBrowseUrl = () => (typeof window === 'undefined' ? '#' : `https://phantom.app/ul/browse/${encodeURIComponent(location.href)}?ref=${encodeURIComponent(location.origin)}`)

export class NoPhantom extends Error { constructor() { super('Phantom not found. Install Phantom, or open this page in the Phantom app.') } }

export async function connect(): Promise<Conn> {
  const std = await findStandard().catch(() => null)
  if (std) {
    const r = await std.features['standard:connect'].connect()
    const accts: Account[] = (r?.accounts || std.accounts || []) as Account[]
    const account = accts.find((a) => (a.chains || []).some((c) => String(c).startsWith('solana:'))) || accts[0]
    if (!account) throw new Error('Phantom did not share an account')
    conn = { address: account.address, kind: 'standard', std, account }
    announce(); return conn
  }
  const lp = legacyPhantom()
  if (!lp) throw new NoPhantom()
  const r = await lp.connect()
  conn = { address: r.publicKey.toString(), kind: 'legacy', legacy: lp }
  announce(); return conn
}

export async function signMessage(c: Conn, msg: Uint8Array): Promise<Uint8Array> {
  if (c.kind === 'standard') {
    const out = await c.std!.features['solana:signMessage'].signMessage({ account: c.account, message: msg })
    const first = Array.isArray(out) ? out[0] : out
    return first.signature as Uint8Array
  }
  return (await c.legacy!.signMessage(msg, 'utf8')).signature
}

// signs AND sends from the user's own Phantom (used only for the coin create tx, live launch mode only). Phantom builds
// differ in what they expose, so this tries, in order, and stops at the first that works:
//   1. Wallet Standard solana:signAndSendTransaction
//   2. the injected window.phantom.solana provider's signAndSendTransaction (connects it first if needed, same account only)
//   3. sign only (Wallet Standard solana:signTransaction, else legacy signTransaction), then our server relays the signed
//      bytes to Solana (POST /api/tx/send). The relay cannot change the tx: it is already signed.
// A user rejection stops everything (no second prompt). Re-trying another path is safe: ed25519 signatures are
// deterministic, so the same tx gets the same signature and Solana drops duplicates; it can never create two coins.
export const SEND_FAIL = "Phantom couldn't send this. Update Phantom, or open this site in the Phantom app's browser."
const errMsg = (e: unknown) => String((e as { message?: unknown })?.message ?? e ?? '')
const isRejection = (e: unknown) => (e as { code?: unknown })?.code === 4001 || /reject|denied|declin|cancel/i.test(errMsg(e))
const toB64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) }
export class TxRejected extends Error { constructor(m: string) { super(m) } }
export async function signAndSend(c: Conn, tx: { serialize(): Uint8Array }): Promise<string> {
  const errs: string[] = []
  const attempt = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
    try { const v = await fn(); if (v) return v; errs.push(`${name}: empty result`) } catch (e) {
      if (isRejection(e) || e instanceof TxRejected) throw e
      errs.push(`${name}: ${errMsg(e)}`)
    }
    return null
  }
  const std = c.kind === 'standard' ? c.std! : null
  const chain = (std?.chains || []).find((x) => x === 'solana:mainnet') || 'solana:mainnet'
  // 1. Wallet Standard sign + send
  const stdSend = std?.features['solana:signAndSendTransaction']
  if (stdSend?.signAndSendTransaction) {
    const sig = await attempt('standard send', async () => {
      const out = await stdSend.signAndSendTransaction({ account: c.account, transaction: tx.serialize(), chain })
      const first = Array.isArray(out) ? out[0] : out
      return first?.signature ? b58encode(first.signature as Uint8Array) : ''
    })
    if (sig) return sig
  }
  // 2. injected Phantom provider (Phantom only; MetaMask and other EVM wallets are rejected by legacyPhantom())
  const lp = c.legacy || legacyPhantom()
  const ready = async (p: Legacy) => {
    if (!p.publicKey || p.isConnected === false) await p.connect() // the user already tapped Connect
    const pk = p.publicKey?.toString()
    if (pk !== c.address) throw new Error(`injected provider is on ${pk ? pk.slice(0, 4) + '…' : 'no account'}, not ${c.address.slice(0, 4)}…`)
    return p
  }
  if (lp?.signAndSendTransaction) {
    const sig = await attempt('legacy send', async () => {
      const r = await (await ready(lp)).signAndSendTransaction!(tx)
      return typeof r?.signature === 'string' ? r.signature : r?.signature ? b58encode(r.signature) : ''
    })
    if (sig) return sig
  }
  // 3. sign only, then relay through our server
  let signed: Uint8Array | null = null
  const stdSign = std?.features['solana:signTransaction']
  if (stdSign?.signTransaction) signed = await attempt('standard sign', async () => {
    const out = await stdSign.signTransaction({ account: c.account, transaction: tx.serialize(), chain })
    const first = Array.isArray(out) ? out[0] : out
    return (first?.signedTransaction as Uint8Array) || null
  })
  if (!signed && lp?.signTransaction) signed = await attempt('legacy sign', async () => (await (await ready(lp)).signTransaction!(tx)).serialize())
  if (signed) {
    const sig = await attempt('relay', async () => {
      try { return (await post<{ signature: string }>('/api/tx/send', { tx: toB64(signed!) })).signature }
      catch (e) { const st = (e as { status?: number }).status; if (st === 422) throw new TxRejected(`Solana rejected the transaction: ${errMsg(e)}`); throw e }
    })
    if (sig) return sig
  }
  console.warn('phantom send failed', errs)
  throw new Error(SEND_FAIL)
}

export async function disconnect() {
  const c = conn; conn = null; announce()
  try { if (c?.kind === 'standard') await c.std!.features['standard:disconnect']?.disconnect?.(); else await c?.legacy?.disconnect?.() } catch { /* ignore */ }
}

export async function post<T = any>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.ok) throw Object.assign(new Error(j.error || `request failed (${r.status})`), { status: r.status, body: j })
  return j as T
}


// Meteora launches are 2 transactions: ONE Phantom prompt signs both (Wallet Standard signTransaction with 2 inputs, else
// legacy signAllTransactions). They are then sent strictly in order through /api/tx/send.
export async function signAll(c: Conn, txs: { serialize(): Uint8Array }[]): Promise<Uint8Array[]> {
  const std = c.kind === 'standard' ? c.std! : null
  const f = std?.features['solana:signTransaction']
  if (f?.signTransaction) {
    const out = await f.signTransaction(...txs.map((t) => ({ account: c.account, transaction: t.serialize(), chain: 'solana:mainnet' })))
    return (Array.isArray(out) ? out : [out]).map((o: { signedTransaction: Uint8Array }) => o.signedTransaction)
  }
  const lp = c.legacy || legacyPhantom()
  if (lp && (lp as any).signAllTransactions) {
    if (!lp.publicKey || lp.isConnected === false) await lp.connect()
    if (lp.publicKey?.toString() !== c.address) throw new Error('Phantom switched accounts. Reconnect and try again.')
    return ((await (lp as any).signAllTransactions(txs)) as { serialize(): Uint8Array }[]).map((t) => t.serialize())
  }
  throw new Error(SEND_FAIL)
}
export const b64 = toB64
