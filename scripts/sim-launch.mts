// Mainnet SIMULATION of the exact launch transaction the site builds. Nothing is signed by a wallet and nothing is sent.
// usage: SOLANA_RPC_URL=... NODE_OPTIONS=--conditions=react-server npx tsx scripts/sim-launch.mts <launcherPubkey> [devBuySol]
import { Keypair } from '@solana/web3.js'
import { buildPumpTx, simulate } from '../lib/pump.ts'
const launcher = process.argv[2], dev = Number(process.argv[3] || 0)
const mint = Keypair.generate().publicKey.toBase58()
const tx = await buildPumpTx({ creator: launcher, feeCreator: launcher, mint, uri: 'https://ipfs.io/ipfs/QmTestUnclaimableMetadataPlaceholder000000000000', name: 'Unclaimable Test', symbol: 'UNCLTEST', devBuySol: dev })
const sim = await simulate(tx.toString('base64'), launcher)
console.log(JSON.stringify({ launcher, devBuySol: dev, bytes: tx.length, mint, quote: tx.quote, sim }, null, 1))
