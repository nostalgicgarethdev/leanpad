import Launch from '../components/Launch'
import { SITE } from '@/lib/config'
export const metadata = { title: 'Launch a coin · LeanPad' }
export default function Page() {
  return <div className="wrap">
    <div className="pagehead"><span className="label">Mainnet · your wallet signs</span><h1>Launch a coin.</h1><p>It goes live on pump.fun’s mainnet bonding curve, which uses the same virtual constant-product formula modelled in Curve.lean. From then on its page checks the live curve against the theorems.</p></div>
    <Launch site={SITE} />
  </div>
}
