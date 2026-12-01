'use client'
import Mark3D from '../components/Mark3D'
// Still render of the 3D mark at 1024 px, used to export the PNG and the static fallback.
export default function Render({ bg, angle }: { bg: string | null; angle: number }) {
  return <><style>{'.bar,.foot{display:none!important} html,body{background:transparent!important}'}</style><div id="r" style={{ position: 'fixed', inset: 0, zIndex: 100, background: bg || 'transparent', display: 'grid', placeItems: 'center' }}><div style={{ width: 1024, height: 1024 }}><Mark3D still bg={bg} angle={angle} /></div></div></>
}
