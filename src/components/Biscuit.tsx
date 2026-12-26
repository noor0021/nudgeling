import type { CSSProperties } from 'react'

export type Pose = 'sit' | 'laptop'

/**
 * Biscuit, drawn once, with the exact shapes from docs/design.pdf (page 1 coordinates).
 * Every screen uses this at a different scale. Blink and wag live in styles.css
 * and stop when the system asks for reduced motion.
 */
export const BOX: Record<Pose, { x: number; y: number; w: number; h: number }> = {
  sit: { x: 145, y: 342, w: 115, h: 130 },
  laptop: { x: 90, y: 342, w: 210, h: 200 },
}

type Props = { pose?: Pose; scale?: number; className?: string; style?: CSSProperties }

export function Biscuit({ pose = 'sit', scale = 1, className = '', style }: Props) {
  const b = BOX[pose]
  return (
    <svg
      className={`biscuit ${className}`}
      width={b.w * scale}
      height={b.h * scale}
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      role="img"
      aria-label={pose === 'laptop' ? 'Biscuit the puppy, working at a laptop' : 'Biscuit the puppy'}
      style={style}
    >
      <path
        className="biscuit-tail"
        d="M221 444C247 440 251 418 245 408"
        fill="none"
        stroke="#D9A97A"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <ellipse cx="195" cy="428" rx="32" ry="36" fill="#E6BC8E" />
      <ellipse cx="195" cy="436" rx="18" ry="24" fill="#FBF0E0" />
      <ellipse cx="195" cy="374" rx="34" ry="30" fill="#E6BC8E" />
      <ellipse cx="162" cy="378" rx="12" ry="25" fill="#B98560" transform="rotate(18 162 378)" />
      <ellipse cx="228" cy="378" rx="12" ry="25" fill="#B98560" transform="rotate(-18 228 378)" />
      <ellipse cx="195" cy="386" rx="19" ry="14" fill="#FBF0E0" />
      <g className="biscuit-eyes" fill="#3D405B">
        <circle cx="183" cy="370" r="3.2" />
        <circle cx="207" cy="370" r="3.2" />
      </g>
      <ellipse cx="195" cy="380" rx="6.5" ry="4.5" fill="#3D405B" />
      <path
        d="M188 389C190.7 391.7 193 391.7 195 389C197 391.7 199.3 391.7 202 389"
        fill="none"
        stroke="#3D405B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M191 393C193.7 399.7 196.3 399.7 199 393Z" fill="#F0A3A0" />
      <path
        d="M173 402C187.7 410 202.3 410 217 402"
        fill="none"
        stroke="#8FA8C8"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="195" cy="412" r="5" fill="#F8E3A1" />
      <ellipse cx="179" cy="462" rx="13" ry="8" fill="#D9A97A" />
      <ellipse cx="211" cy="462" rx="13" ry="8" fill="#D9A97A" />
      {pose === 'laptop' && (
        <g>
          <rect x="95" y="456" width="200" height="16" rx="8" fill="#C9A581" />
          <rect x="112" y="472" width="10" height="70" fill="#C9A581" />
          <rect x="268" y="472" width="10" height="70" fill="#C9A581" />
          <path d="M150 456L160 412H230L240 456Z" fill="#9C8FC4" />
          <circle cx="195" cy="434" r="6" fill="#FFFDF8" />
        </g>
      )}
    </svg>
  )
}
