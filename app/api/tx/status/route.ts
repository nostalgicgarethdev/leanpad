import { rpc } from '@/lib/rpc'
import { fail, json, HttpError } from '@/lib/http'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  try {
    const sig = new URL(req.url).searchParams.get('sig') || ''
    if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(sig)) throw new HttpError(400, 'bad signature')
    const r = await rpc<{ value: ({ err: unknown; confirmationStatus?: string } | null)[] }>('getSignatureStatuses', [[sig], { searchTransactionHistory: true }])
    const v = r.value?.[0]
    return json({ status: !v ? 'unknown' : v.err ? 'failed' : v.confirmationStatus === 'processed' ? 'processed' : 'confirmed' })
  } catch (e) { return fail(e) }
}
