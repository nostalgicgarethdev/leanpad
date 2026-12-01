import 'server-only'
import { get, list, put } from '@vercel/blob'
// Launch records live in this project's Vercel Blob store.
const NS = () => (process.env.STORE_NS || '').replace(/[^a-z0-9-]/g, '')
const P = (x: string) => `${NS() ? NS() + '/' : ''}${x}`
export async function getJson<T>(pathname: string): Promise<T | null> {
  try {
    const r = await get(P(pathname), { access: 'public', useCache: false })
    if (!r || r.statusCode !== 200) return null
    return JSON.parse(await new Response(r.stream).text()) as T
  } catch (e) { if ((e as Error)?.name === 'BlobNotFoundError' || /not found/i.test(String((e as Error)?.message))) return null; throw e }
}
export async function putJson(pathname: string, data: unknown, overwrite = true) {
  await put(P(pathname), JSON.stringify(data), { access: 'public', addRandomSuffix: false, allowOverwrite: overwrite, contentType: 'application/json', cacheControlMaxAge: 60 })
}
export async function putOnce(pathname: string, data: unknown): Promise<boolean> {
  try { await putJson(pathname, data, false); return true } catch (e) { if (/already exists/i.test(String((e as Error).message))) return false; throw e }
}
export async function listPaths(prefix: string, max = 5000) {
  const out: { pathname: string; uploadedAt: Date }[] = []
  let cursor: string | undefined
  do { const r = await list({ prefix: P(prefix), limit: 1000, cursor }); out.push(...r.blobs.map((b) => ({ pathname: NS() ? b.pathname.slice(NS().length + 1) : b.pathname, uploadedAt: b.uploadedAt }))); cursor = r.hasMore && out.length < max ? r.cursor : undefined } while (cursor)
  return out
}
