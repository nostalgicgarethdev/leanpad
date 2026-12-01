import 'server-only'
const RPCS = () => [process.env.SOLANA_RPC_URL, 'https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'].filter(Boolean) as string[]
export async function rpc<T = any>(method: string, params: unknown[], ms = 10_000): Promise<T> {
  let last: unknown = null
  for (const url of RPCS()) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(ms), cache: 'no-store' })
      const j = await r.json().catch(() => null)
      if (j?.error) { last = new Error(`rpc ${method}: ${j.error.message}`); continue }
      if (!r.ok || !j) { last = new Error(`rpc ${method}: ${r.status}`); continue }
      return j.result as T
    } catch (e) { last = e }
  }
  throw last instanceof Error ? last : new Error(`rpc ${method} failed`)
}
