import { useRef, type ReactNode } from 'react'
import { readBackup, restore } from '../files'
import { getState, replace } from '../store'
import { say, sayUndo } from '../toast'

/** Opens a backup file. Replacing what is here can be undone. */
export function RestoreButton({ className, children }: { className: string; children: ReactNode }) {
  const file = useRef<HTMLInputElement>(null)

  async function read(f: File | undefined) {
    if (!f) return
    const data = f.size < 5_000_000 ? readBackup(await f.text().catch(() => '')) : null
    if (!data) return say('That file is not a Nudgeling backup.')
    const before = getState()
    restore(data)
    sayUndo('Welcome back. Everything is here.', () => replace(before))
  }

  return (
    <>
      <button type="button" className={className} onClick={() => file.current?.click()}>
        {children}
      </button>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </>
  )
}
