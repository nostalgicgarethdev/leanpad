import 'server-only'
import { isPubkey } from './b58'
import { HttpError } from './http'
import { getJson, putJson, putOnce, listPaths } from './blob'
import { verifyPumpLaunch } from './pump'
import { live } from './curve'
import { rpc } from './rpc'

// A coin is listed only after on-chain checks: the launcher's wallet signed and paid the pump.fun create,
// the mint was built here (pending note), and the bonding curve's creator is the launcher.
export type Launch = { mint: string; launcher: string; signature: string; name: string; symbol: string; image: string | null; description: string; at: number; slot: number | null }
export const BLOCKED = new Set(['Ao9D9xuKxhHfTGCd3ZeBPJ3aBRUAicKKnXZ3feH6uuGC'])
async function metaOf(mint: string) {
  // Metaplex metadata PDA -> uri -> json
  const { PublicKey } = await import('@solana/web3.js')
  const MPL = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')
  const pda = PublicKey.findProgramAddressSync([Buffer.from('metadata'), MPL.toBuffer(), new PublicKey(mint).toBuffer()], MPL)[0].toBase58()
  const a = await rpc<{ value: { data: [string, string] } | null }>('getAccountInfo', [pda, { encoding: 'base64' }]).catch(() => null)
  let name = '', symbol = '', uri = ''
  // Token-2022 pump coins keep metadata in the mint's metadata extension; Helius DAS reads both kinds
  const das = await rpc<any>('getAsset', { id: mint } as unknown as unknown[]).catch(() => null) as any
  if (das?.content) { name = String(das.content.metadata?.name || ''); symbol = String(das.content.metadata?.symbol || ''); uri = String(das.content.json_uri || '') }
  if (!name && a?.value) {
    const b = Buffer.from(a.value.data[0], 'base64'); let o = 65
    const rd = () => { const n = b.readUInt32LE(o); const s = b.subarray(o + 4, o + 4 + n).toString('utf8').replace(/\0/g, '').trim(); o += 4 + n; return s }
    try { name = rd(); symbol = rd(); uri = rd() } catch { /* odd metadata */ }
  }
  let image: string | null = typeof das?.content?.links?.image === 'string' && /^https:\/\//.test(das.content.links.image) ? das.content.links.image.slice(0, 300) : null, description = ''
  if (/^https:\/\//.test(uri)) {
    const j = await fetch(uri, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null)
    if (!image && typeof j?.image === 'string' && /^https:\/\//.test(j.image)) image = j.image.slice(0, 300)
    if (typeof j?.description === 'string') description = j.description.slice(0, 400)
  }
  return { name: name.slice(0, 40), symbol: symbol.slice(0, 12), image, description }
}
export const notePending = (mint: string, launcher: string) => putJson(`pending/${mint}.json`, { launcher, at: Date.now() }, true)
export async function recordLaunch(b: any): Promise<Launch> {
  const mint = String(b?.mint || ''), launcher = String(b?.launcher || ''), signature = String(b?.signature || '')
  if (!isPubkey(mint) || !isPubkey(launcher) || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(signature)) throw new HttpError(400, 'bad launch')
  const prev = await getJson<Launch>(`launch/${mint}.json`); if (prev) return prev
  const pend = await getJson<{ launcher: string }>(`pending/${mint}.json`)
  if (!pend || pend.launcher !== launcher) throw new HttpError(409, 'this coin was not built here')
  const v = await verifyPumpLaunch({ signature, mint, creator: launcher })
  if (!v.ok) throw new HttpError(v.error === 'transaction failed on-chain' ? 422 : 409, v.error)
  const l = await live(mint)
  if (!l?.exists || l.creator !== launcher) throw new HttpError(409, 'the coin’s creator is not the launching wallet')
  const m = await metaOf(mint)
  const rec: Launch = { mint, launcher, signature, name: m.name || 'Unnamed', symbol: m.symbol || '?', image: m.image, description: m.description, at: Date.now(), slot: v.slot ?? null }
  await putOnce(`launch/${mint}.json`, rec)
  return rec
}
let lc: { at: number; v: Launch[] } | null = null
export async function launches(): Promise<Launch[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return []
  if (lc && Date.now() - lc.at < 10_000) return lc.v
  const ps = await listPaths('launch/', 2000).catch(() => [])
  const v = (await Promise.all(ps.map((x) => getJson<Launch>(x.pathname).catch(() => null)))).filter((x): x is Launch => !!x && isPubkey(x.mint))
  v.sort((a, b) => b.at - a.at)
  lc = { at: Date.now(), v }; return v
}
export const launchOf = async (mint: string) => (isPubkey(mint) && process.env.BLOB_READ_WRITE_TOKEN ? getJson<Launch>(`launch/${mint}.json`).catch(() => null) : null)
export const storeReady = () => !!process.env.BLOB_READ_WRITE_TOKEN
export { metaOf }
