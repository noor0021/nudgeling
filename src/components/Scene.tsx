import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Biscuit, BOX, PuppyLife, type Pose } from './Biscuit'

/**
 * Scenery is placed with the y values of the 390x844 PDF pages.
 *
 * Phones and tablets: a Stage is the free space between the content above and below it.
 * It stretches with the screen and everything keeps its relative place, so 844px is exact.
 *
 * Wide screens: the Stage fills the window behind the content. The hills run the full width
 * and the cast (Biscuit and props) stands beside the content, scaled up as one drawing.
 * `ground` is the y Biscuit stands on, `cx` the middle of the cast, and `boost` evens out
 * Biscuit's size where the phone page draws him small. See "wide" in styles.css.
 */
type Range = { from: number; to: number; ground: number }
const StageRange = createContext<Range>({ from: 0, to: 844, ground: 844 })

const vars = (v: Record<string, string | number>) => v as CSSProperties

export function Stage({
  from, to, min, ground, cx = 195, boost = 1, grow = true, className = '', hills, children,
}: {
  from: number; to: number; min: number; ground: number; cx?: number; boost?: number; grow?: boolean
  className?: string; hills: ReactNode; children?: ReactNode
}) {
  return (
    <StageRange.Provider value={{ from, to, ground }}>
      <div className={`stage ${className}`} style={{ flexBasis: min, flexGrow: grow ? 1 : 0 }}>
        {hills}
        <div className="cast" style={vars({ '--h': to - from, '--below': to - ground, '--off': cx - 195, '--boost': boost })}>
          {children}
        </div>
      </div>
    </StageRange.Provider>
  )
}

function useTop() {
  const { from, to } = useContext(StageRange)
  return (y: number) => `${((y - from) / (to - from)) * 100}%`
}

/** Offset from the horizontal centre of the phone, so scenes stay centred at any width. */
const fromCentre = (x: number) => `calc(50% + ${x - 195}px)`

/** The one hill shape in the PDF, 390x72. */
export const HILL = 'M0 52C90 0 170 20 240 44C310 68 350 40 390 18V72H0Z'

/** One hill. `y` is the top of its curve in the PDF; the shape never changes. */
export function Hill({ y, color = 'var(--hill-light)' }: { y: number; color?: string }) {
  const top = useTop()
  const { ground } = useContext(StageRange)
  return (
    <div className="hill" style={vars({ '--top': top(y), '--up': Math.max(ground - y, 40) })} aria-hidden="true">
      <svg viewBox="0 0 390 72" preserveAspectRatio="none">
        <path d={HILL} fill={color} />
      </svg>
      <div style={{ background: color }} />
    </div>
  )
}

/** Tap Biscuit: a heart floats up and his tail goes faster. It gives nothing, it is just nice. */
function Petting({ onPet, onChange }: { onPet: () => void; onChange: (on: boolean) => void }) {
  const [pets, setPets] = useState(0)
  useEffect(() => {
    if (!pets) return
    onChange(true)
    const t = setTimeout(() => {
      setPets(0)
      onChange(false)
    }, 1400)
    return () => clearTimeout(t)
  }, [pets])
  return (
    <>
      <button
        type="button"
        className="pet"
        aria-label="Pet Biscuit"
        onClick={() => {
          setPets((n) => n + 1)
          onPet()
        }}
      />
      {pets > 0 && (
        <svg key={pets} className={`heart heart-${pets % 3}`} viewBox="0 0 24 22" width="24" height="22" aria-hidden="true">
          <path d="M12 21C5 15.500 1 11.500 1 7A5.800 5.800 0 0 1 12 4.200A5.800 5.800 0 0 1 23 7C23 11.500 19 15.500 12 21Z" fill="#F0A3A0" />
        </svg>
      )}
    </>
  )
}

/** Biscuit standing at `y` (bottom of the paws, or of the desk legs), centred on `x`. */
export function Puppy({
  x = 195, y, scale, pose = 'sit', className, children,
}: { x?: number; y: number; scale: number; pose?: Pose; className?: string; children?: ReactNode }) {
  const top = useTop()
  const { onPet } = useContext(PuppyLife)
  const [happy, setHappy] = useState(false)
  const b = BOX[pose]
  const pad = pose === 'sit' ? 2 * scale : 0
  return (
    <div
      className={`puppy ${className ?? ''} ${happy ? 'is-happy' : ''}`}
      style={{
        left: fromCentre(x + (b.x - 195) * scale),
        top: top(y),
        marginTop: -b.h * scale + pad,
        width: b.w * scale,
        height: b.h * scale,
      }}
    >
      <Biscuit scale={scale} pose={pose} />
      {children}
      {onPet && <Petting onPet={onPet} onChange={setHappy} />}
    </div>
  )
}

/** Anything else on the stage, centred on x,y. */
export function Prop({ x, y, className = '', children }: { x: number; y: number; className?: string; children: ReactNode }) {
  const top = useTop()
  return (
    <div className={`prop ${className}`} style={{ left: fromCentre(x), top: top(y) }}>
      {children}
    </div>
  )
}

/** Sun with its pale halo. x,y are its centre. */
export function Sun({ x, y, className = '' }: { x: number; y: number; className?: string }) {
  return (
    <svg
      className={`sun ${className}`}
      width="84"
      height="84"
      viewBox="0 0 84 84"
      aria-hidden="true"
      style={vars({ '--right': `${390 - x - 42}px`, '--top': `${y - 42}px` })}
    >
      <circle cx="42" cy="42" r="42" fill="#FBF0CC" opacity="0.6" />
      <circle cx="42" cy="42" r="26" fill="#F8E3A1" />
    </svg>
  )
}
