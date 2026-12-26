import type { CSSProperties } from 'react'

type Props = {
  size?: number
  /** solid = paper bone with tan outline; ghost = pale outline only; dashed = empty slot */
  variant?: 'solid' | 'ghost' | 'dashed'
  rotate?: number
  className?: string
  style?: CSSProperties
}

const PATH =
  'M 22 30 C 12 20 -2 28 6 40 C -2 52 12 62 24 52 L 76 52 C 88 62 102 52 94 40 C 102 28 88 20 78 30 Z'

export function Bone({ size = 60, variant = 'solid', rotate = -15, className = '', style }: Props) {
  const fill = variant === 'solid' ? '#FFFDF8' : 'none'
  const stroke = variant === 'solid' ? '#C9B79C' : variant === 'ghost' ? '#E4D9BF' : '#9A9A9A'
  return (
    <svg
      className={className}
      width={size}
      height={size * 0.5}
      viewBox="0 10 100 60"
      aria-hidden="true"
      style={style}
    >
      <g transform={`rotate(${rotate} 50 40)`}>
        <path
          d={PATH}
          fill={fill}
          stroke={stroke}
          strokeWidth={variant === 'solid' ? 6 : 3}
          strokeLinejoin="round"
          strokeDasharray={variant === 'dashed' ? '4 4' : undefined}
        />
      </g>
    </svg>
  )
}
