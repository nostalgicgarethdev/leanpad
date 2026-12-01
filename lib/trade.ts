import 'server-only'
import { Connection, PublicKey, TransactionMessage, VersionedTransaction, ComputeBudgetProgram } from '@solana/web3.js'
import BN from 'bn.js'
import { OnlinePumpSdk, PUMP_SDK, getBuyTokenAmountFromSolAmount, getSellSolAmountFromTokenAmount, bondingCurveMarketCap, bondingCurvePda } from '@pump-fun/pump-sdk'
import { isPubkey } from './b58'
import { HttpError } from './http'
import { rpc } from './rpc'

// Buy / sell on the pump.fun bonding curve with the official @pump-fun/pump-sdk (2.0.0) instruction builders.
// The server only BUILDS an unsigned tx for the user's own wallet (user = fee payer = signer); Phantom signs.
// No platform fee: nothing in the tx pays PimpBags. pump.fun's own protocol + creator fees apply as on pump.fun.
const conn = () => new Connection(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com', 'confirmed')
const TOKEN_2022 = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb')
export const TRADE_CU = 260_000, TRADE_PRICE = 120_000

let ctx: { at: number; global: any; feeConfig: any } | null = null
async function context(online: OnlinePumpSdk) {
  if (ctx && Date.now() - ctx.at < 60_000) return ctx
  const [global, feeConfig] = await Promise.all([online.fetchGlobal(), online.fetchFeeConfig()])
  ctx = { at: Date.now(), global, feeConfig }
  return ctx
}
async function tokenProgramOf(c: Connection, mint: PublicKey) {
  const a = await c.getAccountInfo(mint, 'confirmed'); if (!a) throw new HttpError(404, 'coin not found')
  return a.owner
}

export async function curveState(mintS: string) {
  if (!isPubkey(mintS)) throw new HttpError(400, 'bad mint')
  const c = conn(), mint = new PublicKey(mintS)
  const info = await c.getAccountInfo(bondingCurvePda(mint), 'confirmed')
  if (!info) return null
  const bc: any = PUMP_SDK.decodeBondingCurve(info)
  const online = new OnlinePumpSdk(c); const { global } = await context(online)
  const initReal = BigInt(global.initialRealTokenReserves.toString()), real = BigInt(bc.realTokenReserves.toString())
  const progress = bc.complete ? 1 : initReal > 0n ? Math.max(0, Math.min(1, Number(initReal - real) / Number(initReal))) : 0
  const supply = BigInt(bc.tokenTotalSupply.toString())
  const mcapSol = Number(bondingCurveMarketCap({ mintSupply: new BN(supply.toString()), virtualQuoteReserves: (bc as any).virtualQuoteReserves, virtualTokenReserves: bc.virtualTokenReserves } as any).toString()) / 1e9
  const q = bc.quoteMint?.toBase58?.() || '11111111111111111111111111111111'
  const solQuote = q === '11111111111111111111111111111111' || q === 'So11111111111111111111111111111111111111112'
  return { solQuote, quoteMint: q, complete: bc.complete, creator: bc.creator.toBase58(), progress, realSol: Number((bc as any).realQuoteReserves.toString()) / 1e9, mcapSol, supply: Number(supply) / 1e6 }
}

const isSolQuote = (bc: any) => { const q = bc.quoteMint?.toBase58?.() || '11111111111111111111111111111111'; return q === '11111111111111111111111111111111' || q === 'So11111111111111111111111111111111111111112' }
export async function buildTrade(b: { mint: string; user: string; side: 'buy' | 'sell'; sol?: number; pct?: number; slippage?: number }) {
  if (!isPubkey(b.mint) || !isPubkey(b.user)) throw new HttpError(400, 'bad key')
  const slippage = Math.min(30, Math.max(1, Number(b.slippage) || 10))
  const c = conn(), online = new OnlinePumpSdk(c), mint = new PublicKey(b.mint), user = new PublicKey(b.user)
  const tokenProgram = await tokenProgramOf(c, mint)
  const { global, feeConfig } = await context(online)
  let ixs: any[], quote: { sol: number; tokens: number }
  if (b.side === 'buy') {
    const sol = Number(b.sol); if (!(sol >= 0.001 && sol <= 50)) throw new HttpError(400, 'buy between 0.001 and 50 SOL')
    const st = await online.fetchBuyState(mint, user, tokenProgram)
    if (!isSolQuote(st.bondingCurve)) throw new HttpError(409, 'this curve is not priced in SOL')
    if (st.bondingCurve.complete) throw new HttpError(409, 'this coin graduated: trade it on PumpSwap')
    const lamports = new BN(Math.round(sol * 1e9))
    const mintSupply = new BN(st.bondingCurve.tokenTotalSupply.toString())
    const tokens = getBuyTokenAmountFromSolAmount({ global, feeConfig, mintSupply, bondingCurve: st.bondingCurve, amount: lamports } as any)
    if (tokens.isZero()) throw new HttpError(400, 'amount too small')
    ixs = await PUMP_SDK.buyV2Instructions({ global, bondingCurveAccountInfo: st.bondingCurveAccountInfo, bondingCurve: st.bondingCurve, associatedUserAccountInfo: st.associatedUserAccountInfo, mint, user, amount: tokens, quoteAmount: lamports, slippage, tokenProgram, quoteTokenProgram: st.quoteTokenProgram })
    quote = { sol, tokens: Number(tokens.toString()) / 1e6 }
  } else {
    const pct = Number(b.pct); if (!(pct > 0 && pct <= 100)) throw new HttpError(400, 'sell 1 to 100%')
    const ata = PublicKey.findProgramAddressSync([user.toBuffer(), tokenProgram.toBuffer(), mint.toBuffer()], new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'))[0]
    const bal = await c.getTokenAccountBalance(ata, 'confirmed').catch(() => null)
    const held = BigInt(bal?.value?.amount || '0'); if (held <= 0n) throw new HttpError(400, 'you hold none of this coin')
    const st = await online.fetchSellState(mint, user, tokenProgram)
    if (st.bondingCurve.complete) throw new HttpError(409, 'this coin graduated: trade it on PumpSwap')
    const amount = new BN(((held * BigInt(Math.round(pct * 100))) / 10000n).toString())
    const mintSupply = new BN(st.bondingCurve.tokenTotalSupply.toString())
    const out = getSellSolAmountFromTokenAmount({ global, feeConfig, mintSupply, bondingCurve: st.bondingCurve, amount } as any)
    if (out.isZero()) throw new HttpError(400, 'the sell would return no SOL')
    ixs = await PUMP_SDK.sellV2Instructions({ global, bondingCurveAccountInfo: st.bondingCurveAccountInfo, bondingCurve: st.bondingCurve, mint, user, amount, quoteAmount: out, slippage, tokenProgram, quoteTokenProgram: st.quoteTokenProgram })
    quote = { sol: Number(out.toString()) / 1e9, tokens: Number(amount.toString()) / 1e6 }
  }
  const bh = await rpc<{ value: { blockhash: string } }>('getLatestBlockhash', [{ commitment: 'confirmed' }])
  const msg = new TransactionMessage({ payerKey: user, recentBlockhash: bh.value.blockhash, instructions: [ComputeBudgetProgram.setComputeUnitLimit({ units: TRADE_CU }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: TRADE_PRICE }), ...ixs] }).compileToV0Message()
  const tx = new VersionedTransaction(msg)
  return { tx: Buffer.from(tx.serialize()).toString('base64'), quote, slippage, programs: [...new Set(msg.compiledInstructions.map((i) => msg.staticAccountKeys[i.programIdIndex].toBase58()))] }
}
export { TOKEN_2022 }

// ---------- launch dev buy (create_v2 + first buy_v2 in ONE tx, signed once by the creator)
import { NATIVE_MINT } from '@solana/spl-token'
export const MAX_DEV_BUY = 20
export async function devBuyQuote(sol: number) {
  if (!(sol > 0)) return { sol: 0, tokens: 0, pct: 0 }
  if (sol > MAX_DEV_BUY) throw new HttpError(400, `dev buy is capped at ${MAX_DEV_BUY} SOL`)
  const online = new OnlinePumpSdk(conn()); const { global, feeConfig } = await context(online)
  const t = getBuyTokenAmountFromSolAmount({ global, feeConfig, mintSupply: null, bondingCurve: null, amount: new BN(Math.round(sol * 1e9)), quoteMint: NATIVE_MINT } as any)
  const tokens = Number(t.toString()) / 1e6, supply = Number(global.tokenTotalSupply.toString()) / 1e6
  return { sol, tokens, pct: (tokens / supply) * 100, raw: t }
}
export async function createAndBuyIxs(a: { mint: PublicKey; user: PublicKey; creator: PublicKey; name: string; symbol: string; uri: string; sol: number }) {
  const q = await devBuyQuote(a.sol)
  const { global } = await context(new OnlinePumpSdk(conn()))
  const tokens = (q.raw as BN).muln(99).divn(100) // 1% headroom: the first buy has no competition, this just absorbs rounding
  // create_v2 + legacy SOL buy (no wSOL account needed) keeps the tx under Solana's 1,232-byte limit without a lookup table
  const ixs = await PUMP_SDK.createV2AndBuyInstructions({ global, mint: a.mint, name: a.name, symbol: a.symbol, uri: a.uri, creator: a.creator, user: a.user, amount: tokens, solAmount: new BN(Math.round(a.sol * 1e9)), mayhemMode: false } as any)
  return { ixs, quote: { sol: q.sol, tokens: q.tokens, pct: q.pct } }
}
