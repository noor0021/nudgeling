import type { CSSProperties } from 'react'

type Props = {
  scale?: number
  rotate?: number
  /** saved: paper bone. earned: today's bone, filled with Biscuit's tag yellow. empty: dashed slot. */
  variant?: 'saved' | 'earned' | 'empty'
  className?: string
  style?: CSSProperties
}

/** The one bone shape in the PDF, centred on 0,0. */
const PATH =
  'M-18-6H18C19-16 33-14 30-4C29.3-2 28-.7 26 0C28 .7 29.3 2 30 4C33 14 19 16 18 6H-18C-19 16-33 14-30 4C-29.3 2-28 .7-26 0C-28-.7-29.3-2-30-4C-33-14-19-16-18-6Z'

export function Bone({ scale = 1, rotate = 0, variant = 'saved', className = '', style }: Props) {
  const h = rotate ? 60 : 32
  const empty = variant === 'empty'
  return (
    <svg
      className={`bone ${className}`}
      width={68 * scale}
      height={h * scale}
      viewBox={`-34 ${-h / 2} 68 ${h}`}
      aria-hidden="true"
      style={style}
    >
      <path
        d={PATH}
        transform={rotate ? `rotate(${rotate})` : undefined}
        fill={empty ? 'none' : variant === 'earned' ? '#F8E3A1' : '#FFFDF8'}
        stroke={empty ? '#9A8F7C' : '#CDB99A'}
        strokeWidth="2"
        strokeDasharray={empty ? '4 3' : undefined}
      />
    </svg>
  )
}
