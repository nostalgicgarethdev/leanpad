import { devBuyQuote } from '@/lib/trade'
import { fail, json } from '@/lib/http'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  try { const q = await devBuyQuote(Number(new URL(req.url).searchParams.get('sol')) || 0); return json({ sol: q.sol, tokens: q.tokens, pct: q.pct }, 30) } catch (e) { return fail(e) }
}
