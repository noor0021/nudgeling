import { useEffect, useState } from 'react'
import { play, stop } from '../audio'

/** Rain while you work: the button across from the title on Focus and Study buddy. Stops on leaving. */
export function useRain() {
  const [on, setOn] = useState(false)
  useEffect(() => stop, [])
  return {
    label: on ? 'Stop the rain' : 'Add rain',
    onClick: () => {
      if (on) stop()
      else play('rain')
      setOn(!on)
    },
  }
}
