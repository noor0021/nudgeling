import { createContext, useContext, type CSSProperties } from 'react'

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

/**
 * What the app tells every Biscuit: what he is wearing, and what happens when he is petted.
 * A context and not the store, because the landing page draws him too.
 */
export const PuppyLife = createContext<{ wearing: string | null; onPet?: () => void }>({ wearing: null })

/** One little flower, for behind the ear and for the crown. */
function Flower({ x, y, r = 4, fill = '#FFFDF8' }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx="0" cy={-r} r={r * 0.82} fill={fill} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.75} fill="#F8E3A1" />
    </g>
  )
}

/** On the head, so it moves with it. Eyes are at y 370. Not in the PDF: drawn with its colors. */
function Hat({ id }: { id: string }) {
  switch (id) {
    case 'flower':
      return <Flower x={169} y={353} r={5.4} />
    case 'glasses':
      return (
        <g fill="none" stroke="#3D405B" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="181.5" cy="369.4" r="8.6" />
          <circle cx="208.5" cy="369.4" r="8.6" />
          <path d="M190.1 368Q195 364.5 199.9 368M172.9 368.4L166 366M217.1 368.4L224 366" />
        </g>
      )
    case 'beanie':
      return (
        <>
          <path d="M166 359C166 327 224 327 224 359Z" fill="#8FA8C8" />
          <rect x="162" y="352" width="66" height="12" rx="6" fill="#DDEAF3" />
          <circle cx="195" cy="334" r="7" fill="#FFFDF8" />
        </>
      )
    case 'crown':
      return (
        <>
          <path d="M166 360C172 340 218 340 224 360" fill="none" stroke="#6E9479" strokeWidth="4" strokeLinecap="round" />
          <Flower x={168} y={356} r={4} />
          <Flower x={180} y={347.5} r={4.4} fill="#F0A3A0" />
          <Flower x={195} y={344.5} r={5} />
          <Flower x={210} y={347.5} r={4.4} fill="#9C8FC4" />
          <Flower x={222} y={356} r={4} />
        </>
      )
    case 'cap':
      return (
        <>
          <path d="M174 346V357Q195 367 216 357V346Z" fill="#565A7A" />
          <path d="M195 328L236 342L195 356L154 342Z" fill="#3D405B" strokeLinejoin="round" stroke="#3D405B" strokeWidth="2" />
          <path d="M195 342L225 348V361" fill="none" stroke="#F8E3A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="225" cy="364" rx="3" ry="4.6" fill="#F8E3A1" />
        </>
      )
    case 'gold':
      return (
        <>
          <path
            d="M174 356L170 334L184 344L195 329L206 344L220 334L216 356Q195 350 174 356Z"
            fill="#F8E3A1"
            stroke="#CDB99A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="195" cy="345" r="2.6" fill="#F0A3A0" />
        </>
      )
  }
  return null
}

/** At the collar. Everything but the bandana leaves the collar in place. */
function Neck({ id }: { id: string | null }) {
  if (id === 'bandana')
    return (
      <g>
        <path d="M170 399C187 409 203 409 220 399L216 410C210 424 202 432 195 436C188 432 180 424 174 410Z" fill="#9C8FC4" />
        <g fill="#FFFDF8">
          <circle cx="185" cy="412" r="1.8" />
          <circle cx="195" cy="416" r="1.8" />
          <circle cx="205" cy="412" r="1.8" />
          <circle cx="190" cy="423" r="1.8" />
          <circle cx="200" cy="423" r="1.8" />
        </g>
      </g>
    )
  return (
    <>
      <path d="M173 402C187.7 410 202.3 410 217 402" fill="none" stroke="#8FA8C8" strokeWidth="7" strokeLinecap="round" />
      {id === 'bowtie' ? (
        <g fill="#F0A3A0">
          <path d="M195 411L179 402.5C175.5 408 175.5 416 179 421.5ZM195 411L211 402.5C214.5 408 214.5 416 211 421.5Z" strokeLinejoin="round" stroke="#F0A3A0" strokeWidth="2" />
          <circle cx="195" cy="412" r="4.6" fill="#DB8886" />
        </g>
      ) : (
        <circle cx="195" cy="412" r="5" fill="#F8E3A1" />
      )}
    </>
  )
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

type Props = {
  pose?: Pose; lively?: boolean; scale?: number; className?: string; style?: CSSProperties
  /** a thing from GIFTS. Left out: whatever he is wearing in the app. */
  wearing?: string | null
}

export function Biscuit({ pose = 'sit', lively, scale = 1, className = '', style, wearing }: Props) {
  const b = BOX[pose]
  const life = useContext(PuppyLife)
  const on = wearing === undefined ? life.wearing : wearing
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
          {on === 'cape' && <path d="M178 402C160 424 151 444 149 459C168 465 222 465 241 459C239 444 230 424 212 402Z" fill="#9C8FC4" />}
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
        {on && <Hat id={on} />}
      </g>
      <Neck id={on} />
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
