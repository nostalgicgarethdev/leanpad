<p align="center"><img src="public/bottle-dots.png" width="280" alt="LeanPad: a pint bottle of Lean-violet liquid drawn in halftone dots"></p>

# LeanPad

**Coins that come with a proof.** A Solana launchpad where the launch curve's rules are written as Lean 4 theorems, every coin page shows those theorems, and the page checks live mainnet state against them on each load.

Live: **https://leanpad.click**

Official coin: **$LeanPad** `J1tdafBszkNdWMgsFsoeqHKyp4UGVdJ8TDm3UBptpump` (Solana, launched on pump.fun; LeanPad is not affiliated with pump.fun).

The idea comes from a post by Toly (Anatoly Yakovenko): *"I can build the most complex defi products in lean and have it prove that my bug bounty is impossible to claim."* LeanPad turns that into a product: each coin carries an "unclaimable bounty", a payout for anyone who reaches a state where one of the curve's invariants breaks, next to a Lean theorem that says no such state is reachable.

## The proofs

[`lean/Curve.lean`](lean/Curve.lean) is a small, self-contained Lean 4 file (core only: no imports, no Mathlib, no `sorry`, no custom axioms). It models a virtual constant-product bonding curve and proves:

| Theorem | What it says |
| --- | --- |
| `fee_le_amount` | the fee never exceeds the amount it is taken from |
| `curve_buy_preserves_k` | a buy never lowers the curve's `k` |
| `buy_never_drains_tokens` | a buy can't take every token out of the curve |
| `curve_sell_bounded_by_reserve` | a sell never pays out more SOL than the curve holds |
| `step_safe`, `reachable_safe` | every instruction preserves the `Safe` invariant, so every reachable state is safe |
| `supply_capped` | supply never exceeds the max supply |
| `fee_immutable` | no instruction changes the fee |
| `bounty_unclaimable` | `¬ BountyClaimable`: no reachable state breaks the invariant |

The pricing formulas and the `curve_buy_preserves_k` / `curve_sell_bounded_by_reserve` proofs are adapted from `Examples/BondingCurve.lean` in **[aeyakovenko/lean-svm](https://github.com/aeyakovenko/lean-svm)** (Apache-2.0), Toly's Lean 4 to Solana sBPF toolchain. Credit for that work goes to its authors.

Check it yourself with Lean 4 (tested on 4.36.0):

```sh
lean lean/Curve.lean
```

[`lean/check.txt`](lean/check.txt) is the `#print axioms` output from the last check: only `propext` and `Quot.sound`, no `sorryAx`. `scripts/gen-lean.py` extracts the theorem statements into `lib/lean.json`, which the site renders.

## Honest notes: what is and isn't real

- **The proofs are about a model.** `Curve.lean` proves properties of a Lean model of the curve. It is *not* a proof about any deployed on-chain program.
- **Coins run on pump.fun's program.** Launches build a standard pump.fun create (and optional dev buy) transaction on Solana mainnet. The user's own wallet signs it; LeanPad never holds keys or funds. LeanPad did not write and has not verified pump.fun's program. **Not affiliated with pump.fun**, Solana Labs, Anza or Toly.
- **Live checks are real reads.** Coin pages read the bonding-curve and mint accounts from mainnet RPC and check the numbers against each theorem's statement (supply capped, reserves non-zero, mint authority revoked, fee within bounds, and so on).
- **The bounty vault is not deployed.** The "unclaimable bounty" is shown as a concept backed by `bounty_unclaimable`; no bounty program or funded vault exists on-chain yet. Neither does a curve program compiled from Lean via lean-svm.
- Memecoins are risky. Nothing here is financial advice.

## Running it

```sh
npm install
npm run dev        # http://localhost:3391
```

Environment variables (set them in your shell or hosting provider, never commit them):

| Variable | Use |
| --- | --- |
| `SOLANA_RPC_URL` | mainnet RPC used for chain reads and simulation (e.g. a Helius URL) |
| `NEXT_PUBLIC_SITE_URL` | canonical site URL |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for the launch board (optional; the board is empty without it) |
| `STORE_NS` | optional Blob namespace |

`npm run sim -- <launcherPubkey> [devBuySol]` builds the exact launch transaction the site builds and *simulates* it on mainnet. Nothing is signed or sent.

## Layout

```
app/            Next.js routes: home, /launch, /coin/[mint], /lean, /how, API routes
app/components/ UI, incl. BottleDots (the halftone hero) and HalftoneBg (dot texture)
lib/            chain reads (curve.ts), pump.fun tx building (pump.ts), launch records (store.ts)
lean/           Curve.lean and its axiom check
scripts/        brand and logo generators, Lean extraction, screenshots, launch simulation
```

The logo is an original parody of a pharmacy syrup bottle. It uses no real brand, logo, NDC number or drug name.
