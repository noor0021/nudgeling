type HillsProps = {
  /** y in the 844px phone where the back hill starts */
  top: number
  back?: string
  front?: string
  /** how far down the front hill starts, relative to the back hill */
  gap?: number
}

/** Two soft hills. Shapes are fixed, only their vertical position changes per screen. */
export function Hills({ top, back = '#DCEBD9', front = '#C9DFC8', gap = 70 }: HillsProps) {
  const h = 844 - top
  return (
    <svg className="hills" width="390" height={h} viewBox={`0 0 390 ${h}`} aria-hidden="true" style={{ top }}>
      <path
        d={`M0 36 C 60 0, 140 -6, 220 28 S 340 50, 390 4 V ${h} H0 Z`}
        fill={back}
      />
      <path
        d={`M0 ${gap + 30} C 80 ${gap - 4}, 170 ${gap - 6}, 250 ${gap + 20} S 350 ${gap + 44}, 390 ${gap + 2} V ${h} H0 Z`}
        fill={front}
      />
    </svg>
  )
}

/** Sun with a pale halo, positioned by its centre. */
export function Sun({ x, y, className = '' }: { x: number; y: number; className?: string }) {
  return (
    <svg
      className={`sun ${className}`}
      width="96"
      height="96"
      viewBox="0 0 96 96"
      aria-hidden="true"
      style={{ left: x - 48, top: y - 48 }}
    >
      <circle cx="48" cy="48" r="43" fill="#F8E3A1" fillOpacity="0.2" />
      <circle cx="48" cy="48" r="26" fill="#F8E3A1" />
    </svg>
  )
}
