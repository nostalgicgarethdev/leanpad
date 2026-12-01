import { recordLaunch } from '@/lib/store'
import { fail, limit, sameOrigin } from '@/lib/http'
export const dynamic = 'force-dynamic'
export const maxDuration = 40
export async function POST(req: Request) {
  try { sameOrigin(req); limit(req, 'record', 30); return Response.json({ ok: true, launch: await recordLaunch(await req.json().catch(() => null)) }, { headers: { 'cache-control': 'no-store' } }) } catch (e) { return fail(e) }
}
