// pump.fun create_v2 instruction, built by hand from pump.fun's public IDL (pump-public-docs COIN_CREATION.md +
// @pump-fun/pump-sdk 2.0.0). Kept dependency-free on purpose; scripts/check-create.cjs proves the bytes are identical
// to the official SDK's createV2Instruction for the same inputs. SOL-paired, no mayhem, no cashback, no holder rewards.
import { PublicKey, TransactionInstruction, SystemProgram } from '@solana/web3.js'

export const PUMP = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')
const TOKEN_2022 = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb')
const ATA = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const MAYHEM = new PublicKey('MAyhSmzXzV1pTf7LsNkrNwkWKTo4ougAJ1PPg47MD4e')
const DISC = Buffer.from([214, 144, 76, 236, 95, 139, 49, 180])
const pda = (seeds: (Buffer | Uint8Array)[], program: PublicKey) => PublicKey.findProgramAddressSync(seeds, program)[0]
const ata = (owner: PublicKey, mint: PublicKey) => pda([owner.toBuffer(), TOKEN_2022.toBuffer(), mint.toBuffer()], ATA)
const str = (s: string) => { const b = Buffer.from(s, 'utf8'); const l = Buffer.alloc(4); l.writeUInt32LE(b.length); return Buffer.concat([l, b]) }

export function createV2Ix(a: { mint: PublicKey; user: PublicKey; creator: PublicKey; name: string; symbol: string; uri: string }) {
  const curve = pda([Buffer.from('bonding-curve'), a.mint.toBuffer()], PUMP)
  const solVault = pda([Buffer.from('sol-vault')], MAYHEM)
  const keys = [
    { pubkey: a.mint, isSigner: true, isWritable: true },
    { pubkey: pda([Buffer.from('mint-authority')], PUMP), isSigner: false, isWritable: false },
    { pubkey: curve, isSigner: false, isWritable: true },
    { pubkey: ata(curve, a.mint), isSigner: false, isWritable: true },
    { pubkey: pda([Buffer.from('global')], PUMP), isSigner: false, isWritable: false },
    { pubkey: a.user, isSigner: true, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: TOKEN_2022, isSigner: false, isWritable: false },
    { pubkey: ATA, isSigner: false, isWritable: false },
    { pubkey: MAYHEM, isSigner: false, isWritable: true },
    { pubkey: pda([Buffer.from('global-params')], MAYHEM), isSigner: false, isWritable: false },
    { pubkey: solVault, isSigner: false, isWritable: true },
    { pubkey: pda([Buffer.from('mayhem-state'), a.mint.toBuffer()], MAYHEM), isSigner: false, isWritable: true },
    { pubkey: ata(solVault, a.mint), isSigner: false, isWritable: true },
    { pubkey: pda([Buffer.from('__event_authority')], PUMP), isSigner: false, isWritable: false },
    { pubkey: PUMP, isSigner: false, isWritable: false },
  ]
  // name, symbol, uri, creator, is_mayhem_mode=false, is_cashback_enabled=[false], creator_fee_bps=0, is_holder_reward=[false]
  const data = Buffer.concat([DISC, str(a.name), str(a.symbol), str(a.uri), a.creator.toBuffer(), Buffer.from([0, 0]), Buffer.alloc(8), Buffer.from([0])])
  return new TransactionInstruction({ programId: PUMP, keys, data })
}
