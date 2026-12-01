import { live } from '@/lib/curve'
import { launchOf } from '@/lib/store'
import { fail, json, HttpError } from '@/lib/http'
export const dynamic = 'force-dynamic'
export async function GET(_: Request, { params }: { params: Promise<{ mint: string }> }) {
  try {
    const { mint } = await params
    const [l, rec] = await Promise.all([live(mint), launchOf(mint)])
    if (!l) throw new HttpError(404, 'no such mint on Solana mainnet')
    return json({ live: l, launch: rec }, 15)
  } catch (e) { return fail(e) }
}
