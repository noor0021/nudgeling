import type { CSSProperties } from 'react'

export type Pose = 'sit' | 'laptop'

type Props = {
  pose?: Pose
  width?: number
  className?: string
  style?: CSSProperties
  /** show a tiny bone in the mouth-free pose is not needed; kept simple */
  wag?: boolean
}

/**
 * Biscuit, drawn once. Coordinates come from the PDF artwork (600x640 box).
 * Blink and wag are CSS animations (see styles.css) and stop for reduced motion.
 */
export function Biscuit({ pose = 'sit', width = 140, className = '', style, wag = true }: Props) {
  const laptop = pose === 'laptop'
  const viewBox = laptop ? '-190 10 920 920' : '50 15 500 590'
  const [, , vw, vh] = viewBox.split(' ').map(Number)
  return (
    <svg
      className={`biscuit ${className}`}
      width={width}
      height={(width * vh) / vw}
      viewBox={viewBox}
      role="img"
      aria-label="Biscuit the puppy"
      style={style}
    >
      <g className={wag ? 'biscuit-tail' : ''} style={{ transformOrigin: '395px 478px' }}>
        <path
          d="M 395 478 C 470 478 515 430 512 365 C 511 340 506 326 502 312"
          fill="none"
          stroke="#D9A97A"
          strokeWidth="52"
          strokeLinecap="round"
        />
      </g>
      <ellipse cx="277" cy="405" rx="143" ry="162" fill="#E6BC8E" />
      <ellipse cx="277" cy="442" rx="81" ry="108" fill="#FBF0E0" />
      <ellipse cx="205" cy="558" rx="58" ry="36" fill="#D9A97A" />
      <ellipse cx="349" cy="558" rx="58" ry="36" fill="#D9A97A" />
      <ellipse cx="277" cy="162" rx="146" ry="136" fill="#E6BC8E" />
      <ellipse cx="129" cy="180" rx="52" ry="113" fill="#B98560" transform="rotate(17 129 180)" />
      <ellipse cx="426" cy="180" rx="52" ry="113" fill="#B98560" transform="rotate(-20 426 180)" />
      <ellipse cx="277" cy="215" rx="85" ry="62" fill="#FBF0E0" />
      <g className="biscuit-eyes">
        <circle cx="224" cy="144" r="14" fill="#3D405B" />
        <circle cx="331" cy="144" r="14" fill="#3D405B" />
      </g>
      <ellipse cx="277" cy="188" rx="29" ry="20" fill="#3D405B" />
      <path d="M 261 248 L 294 248 Q 291 270 277 270 Q 264 270 261 248 Z" fill="#E8A5A0" />
      <path
        d="M 246 229 Q 262 245 277 230 Q 292 245 308 229"
        fill="none"
        stroke="#3D405B"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 177 287 Q 277 345 378 287"
        fill="none"
        stroke="#8FA8C8"
        strokeWidth="30"
        strokeLinecap="round"
      />
      <circle cx="277" cy="333" r="22" fill="#F8E3A1" />
      {laptop && (
        <g>
          <path d="M 120 333 H 435 L 480 531 H 75 Z" fill="#9D91C3" />
          <circle cx="277" cy="432" r="27" fill="#FFFDF8" />
          <rect x="-172" y="531" width="900" height="72" rx="36" fill="#C4A484" />
          <rect x="-96" y="600" width="45" height="320" fill="#C4A484" />
          <rect x="606" y="600" width="45" height="320" fill="#C4A484" />
        </g>
      )}
    </svg>
  )
}
