import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { Newsreader, Geist, JetBrains_Mono } from 'next/font/google'
import Mark from './components/Mark'
import WalletButton from './components/WalletButton'
import { SITE, CA, TICKER } from '@/lib/config'
import CAStrip from './components/CAStrip'
import './globals.css'
const serif = Newsreader({ subsets: ['latin'], weight: ['400'], style: ['normal', 'italic'], variable: '--f-serif', display: 'swap' })
const sans = Geist({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--f-sans', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono', display: 'swap' })
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'LeanPad · coins that come with a proof',
  description: 'A Solana launchpad where every coin’s curve is specified in Lean 4, the theorems sit on its page, and the chain is checked against them live.',
  openGraph: { title: 'LeanPad', description: 'Coins that come with a proof. Every coin carries a bounty its own Lean proof says nobody can claim.', siteName: 'LeanPad' },
  twitter: { card: 'summary_large_image', title: 'LeanPad' },
  icons: { icon: '/icon.png', apple: '/icon.png' },
}
export const viewport: Viewport = { themeColor: '#f7f5fb', width: 'device-width', initialScale: 1 }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {CA ? <div className="cabar"><div className="wrap"><CAStrip ca={CA} ticker={TICKER} /></div></div> : null}
        <header className="bar"><div className="wrap">
          <Link href="/" className="brand"><Mark size={30} /><span>Lean<em>Pad</em></span></Link>
          <nav className="nav"><Link href="/#board">Board</Link><Link href="/lean">The proof</Link><Link href="/how">How it works</Link></nav>
          <div className="bar-r"><WalletButton /><Link href="/launch" className="btn solid">Launch</Link></div>
        </div></header>
        <main>{children}</main>
        <footer className="foot"><div className="wrap">
          <div><div className="brand" style={{ marginBottom: 10 }}><Mark size={26} /><span>Lean<em>Pad</em></span></div>
            <p style={{ maxWidth: 380, margin: 0 }}>A Solana launchpad where each coin’s curve is specified in Lean 4 and checked live against mainnet. Coins launch on pump.fun’s bonding curve. Not affiliated with pump.fun, Solana Labs or Anza.</p></div>
          <div><h4>Product</h4><Link href="/launch">Launch a coin</Link><Link href="/#board">Board</Link><Link href="/lean">Curve.lean</Link><Link href="/how">How it works</Link></div>
          <div><h4>Built on</h4><a href="https://github.com/aeyakovenko/lean-svm" target="_blank" rel="noreferrer">lean-svm</a><a href="https://lean-lang.org" target="_blank" rel="noreferrer">Lean 4</a><a href="https://solana.com" target="_blank" rel="noreferrer">Solana</a></div>
          {CA ? <div className="foot-ca"><CAStrip ca={CA} ticker={TICKER} compact /></div> : null}
          <div className="base"><span>© 2026 LeanPad</span><span>Your wallet signs every transaction. Memecoins are risky.</span></div>
        </div></footer>
      </body>
    </html>
  )
}
