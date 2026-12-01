import 'server-only'
import { launches } from './store'
import { live, type Live } from './curve'
export type BoardRow = { mint: string; name: string; symbol: string; image: string | null; launcher: string; at: number; live: Live | null; allHold: boolean | null }
export async function board(): Promise<BoardRow[]> {
  const ls = (await launches()).slice(0, 60)
  const lv = await Promise.all(ls.map((l) => live(l.mint).catch(() => null)))
  return ls.map((l, i) => ({ mint: l.mint, name: l.name, symbol: l.symbol, image: l.image, launcher: l.launcher, at: l.at, live: lv[i], allHold: lv[i] ? lv[i]!.checks.every((c) => c.holds !== false) : null }))
}
