import Render from './Render'
export const metadata = { title: 'render', robots: { index: false } }
export default async function Page({ searchParams }: { searchParams: Promise<{ bg?: string; a?: string }> }) {
  const s = await searchParams
  return <Render bg={s.bg ? `#${s.bg.replace(/[^0-9a-f]/gi, '').slice(0, 6)}` : null} angle={Number(s.a) || -0.42} />
}
