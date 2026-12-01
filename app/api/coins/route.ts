import { board } from '@/lib/board'
import { fail, json } from '@/lib/http'
export const dynamic = 'force-dynamic'
export async function GET() { try { return json({ coins: await board() }, 15) } catch (e) { return fail(e) } }
