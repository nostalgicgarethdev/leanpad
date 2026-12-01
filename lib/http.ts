import 'server-only'
export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg) } }
export function fail(e: unknown) {
  const known = e instanceof HttpError
  if (!known) console.error('api error', (e as Error)?.message)
  return Response.json({ ok: false, error: known ? (e as Error).message : 'server error' }, { status: known ? (e as HttpError).status : 500, headers: { 'cache-control': 'no-store' } })
}
export function sameOrigin(req: Request) {
  const o = req.headers.get('origin'), h = req.headers.get('host')
  if (!o || !h) throw new HttpError(403, 'origin required')
  try { if (new URL(o).host !== h) throw new HttpError(403, 'cross-origin') } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(403, 'bad origin') }
  if (!(req.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, 'json only')
}
const hits = new Map<string, number[]>()
export function limit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'anon', k = `${bucket}:${ip}`, now = Date.now()
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs); arr.push(now); hits.set(k, arr)
  if (hits.size > 5000) for (const [kk, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(kk)
  if (arr.length > max) throw new HttpError(429, 'too many requests, wait a minute')
}
export const json = (data: unknown, maxAge = 0) => Response.json({ ok: true, ...(data as object) }, { headers: { 'cache-control': maxAge ? `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 4}` : 'no-store' } })
