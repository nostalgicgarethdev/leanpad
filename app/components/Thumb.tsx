'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
// Coin image with a quiet fallback to the mark when IPFS is slow or the link is dead.
export default function Thumb({ src, size, radius = 10 }: { src: string | null; size: number; radius?: number }) {
  const [bad, setBad] = useState(!src), ref = useRef<HTMLImageElement>(null)
  // the image may fail before hydration, when onError is not attached yet
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setBad(true) }, [])
  if (bad) return <div className="thumb" style={{ width: size, height: size, display: 'grid', placeItems: 'center', borderRadius: radius }}><img src={'/mark-bottle.svg'} width={size * 0.6} height={size * 0.6} alt="" /></div>
  return <img ref={ref} className="thumb" src={src!} alt="" width={size} height={size} style={{ borderRadius: radius }} onError={() => setBad(true)} />
}
