// The mark: the LeanPad bottle in halftone dots, white cap, white label with the orange L and a red end-of-proof square.
/* eslint-disable @next/next/no-img-element */
export default function Mark({ size = 28, dark = false }: { size?: number; dark?: boolean }) {
  const src = dark ? '/mark-bottle-tile.svg' : '/mark-bottle.svg'
  return <img className="mk" src={src} width={size} height={size} alt="" aria-hidden="true" />
}
