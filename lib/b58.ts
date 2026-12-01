const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export function b58decode(s: string): Uint8Array {
  let n = 0n
  for (const ch of s) { const i = A.indexOf(ch); if (i < 0) throw new Error('bad base58'); n = n * 58n + BigInt(i) }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex
  const body = n === 0n ? [] : hex.match(/../g)!.map((h) => parseInt(h, 16))
  let z = 0; for (const ch of s) { if (ch === '1') z++; else break }
  return Uint8Array.from([...new Array(z).fill(0), ...body])
}
export function b58encode(b: Uint8Array): string {
  let n = 0n; for (const x of b) n = n * 256n + BigInt(x)
  let s = ''; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n }
  for (const x of b) { if (x === 0) s = '1' + s; else break }
  return s
}
export const isPubkey = (s: string) => { try { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && b58decode(s).length === 32 } catch { return false } }
