import type { CSSProperties } from 'react'

export type Pose = 'sit' | 'laptop' | 'run'

/**
 * Biscuit, drawn once, with the exact shapes from docs/design.pdf (page 1 coordinates).
 * The run pose is not in the PDF: it is the same head on a body seen from the side, facing left.
 * Every screen uses this at a different scale. Blink and wag live in styles.css
 * and stop when the system asks for reduced motion.
 */
export const BOX: Record<Pose, { x: number; y: number; w: number; h: number }> = {
  sit: { x: 145, y: 342, w: 115, h: 130 },
  laptop: { x: 90, y: 342, w: 210, h: 200 },
  run: { x: 145, y: 342, w: 115, h: 130 }, // the head stays put; the body reaches past the right edge
}

/** Everything above the collar. `lively` adds the open mouth and the long tongue, shown by landing.css. */
function Head({ lively }: { lively?: boolean }) {
  return (
    <>
      <ellipse cx="195" cy="374" rx="34" ry="30" fill="#E6BC8E" />
      <ellipse className="biscuit-ear" cx="162" cy="378" rx="12" ry="25" fill="#B98560" transform="rotate(18 162 378)" />
      <ellipse className="biscuit-ear" cx="228" cy="378" rx="12" ry="25" fill="#B98560" transform="rotate(-18 228 378)" />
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
      {lively && (
        <g className="biscuit-bark">
          <path d="M186.5 389.5C190 392 193 392 195 389.5C197 392 200 392 203.5 389.5C204.5 399 200.5 404.5 195 404.5C189.5 404.5 185.5 399 186.5 389.5Z" fill="#3D405B" />
          <ellipse cx="195" cy="400.4" rx="5" ry="3.4" fill="#F0A3A0" />
        </g>
      )}
    </>
  )
}

/** Seen from the side at a run. Legs, ears and tail move in landing.css. */
function Running() {
  return (
    <>
      <path className="biscuit-tail" d="M281 404C296 400 305 390 304 376" fill="none" stroke="#D9A97A" strokeWidth="12" strokeLinecap="round" />
      <g stroke="#D9A97A" strokeWidth="13" strokeLinecap="round">
        <path className="leg leg-front far-leg" d="M226 424V461" />
        <path className="leg leg-back far-leg" d="M277 420V461" />
      </g>
      <ellipse cx="243" cy="412" rx="47" ry="25" fill="#E6BC8E" />
      <ellipse cx="240" cy="425" rx="31" ry="10" fill="#FBF0E0" />
      <g className="leg leg-front">
        <path d="M214 424V456" stroke="#E6BC8E" strokeWidth="14" strokeLinecap="round" />
        <ellipse cx="211" cy="463" rx="11" ry="7" fill="#D9A97A" />
      </g>
      <g className="leg leg-back">
        <path d="M268 420V456" stroke="#E6BC8E" strokeWidth="15" strokeLinecap="round" />
        <ellipse cx="265" cy="463" rx="11" ry="7" fill="#D9A97A" />
      </g>
    </>
  )
}

type Props = { pose?: Pose; lively?: boolean; scale?: number; className?: string; style?: CSSProperties }

export function Biscuit({ pose = 'sit', lively, scale = 1, className = '', style }: Props) {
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
      {pose === 'run' ? (
        <Running />
      ) : (
        <>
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
        </>
      )}
      <g className="biscuit-head">
        <Head lively={lively} />
      </g>
      <path
        d="M173 402C187.7 410 202.3 410 217 402"
        fill="none"
        stroke="#8FA8C8"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="195" cy="412" r="5" fill="#F8E3A1" />
      {pose !== 'run' && (
        <g fill="#D9A97A">
          <ellipse cx="179" cy="462" rx="13" ry="8" />
          <ellipse cx="211" cy="462" rx="13" ry="8" />
        </g>
      )}
      {lively && (
        <g className="biscuit-tongue">
          <path d="M190 392.5H200V406A5 5 0 0 1 190 406Z" fill="#F0A3A0" />
          <path d="M195 394V404" stroke="#DB8886" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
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
