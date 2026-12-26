import { createContext, useContext, type ReactNode } from 'react'
import { Biscuit, BOX, type Pose } from './Biscuit'

/**
 * Scenery is placed with the y values of the 390x844 PDF pages. A Stage is the free
 * space between the content above and below it. It stretches with the phone, and
 * everything on it keeps its relative place, so 844px is exact and other heights still work.
 */
const Range = createContext<[number, number]>([0, 844])

export function Stage({
  from, to, min, grow = true, children,
}: { from: number; to: number; min: number; grow?: boolean; children?: ReactNode }) {
  return (
    <Range.Provider value={[from, to]}>
      <div className="stage" style={{ flexBasis: min, flexGrow: grow ? 1 : 0 }}>
        {children}
      </div>
    </Range.Provider>
  )
}

function useTop() {
  const [from, to] = useContext(Range)
  return (y: number) => `${((y - from) / (to - from)) * 100}%`
}

/** Offset from the horizontal centre of the phone, so scenes stay centred at any width. */
const fromCentre = (x: number) => `calc(50% + ${x - 195}px)`

/** One hill. `y` is the top of its curve in the PDF; the shape never changes. */
export function Hill({ y, color = 'var(--hill-light)' }: { y: number; color?: string }) {
  const top = useTop()
  return (
    <div className="hill" style={{ top: top(y) }} aria-hidden="true">
      <svg viewBox="0 0 390 72" preserveAspectRatio="none">
        <path d="M0 52C90 0 170 20 240 44C310 68 350 40 390 18V72H0Z" fill={color} />
      </svg>
      <div style={{ background: color }} />
    </div>
  )
}

/** Biscuit standing at `y` (bottom of the paws, or of the desk legs), centred on `x`. */
export function Puppy({
  x = 195, y, scale, pose = 'sit', className, children,
}: { x?: number; y: number; scale: number; pose?: Pose; className?: string; children?: ReactNode }) {
  const top = useTop()
  const b = BOX[pose]
  const pad = pose === 'sit' ? 2 * scale : 0
  return (
    <div
      className={`puppy ${className ?? ''}`}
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

/** Sun, 62px in from the right edge on most pages. x,y are its centre. */
export function Sun({ x, y, className = '' }: { x: number; y: number; className?: string }) {
  return (
    <svg
      className={`sun ${className}`}
      width="84"
      height="84"
      viewBox="0 0 84 84"
      aria-hidden="true"
      style={{ right: 390 - x - 42, top: y - 42 }}
    >
      <circle cx="42" cy="42" r="42" fill="#FBF0CC" opacity="0.6" />
      <circle cx="42" cy="42" r="26" fill="#F8E3A1" />
    </svg>
  )
}
