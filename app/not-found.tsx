import Link from 'next/link'
export default function NotFound() { return <div className="wrap"><div className="pagehead"><span className="label">404</span><h1>Nothing here.</h1><p>That page or mint was not found on Solana mainnet.</p><div className="row" style={{ marginTop: 20 }}><Link href="/" className="btn solid">Home</Link></div></div></div> }
