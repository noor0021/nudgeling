import { hideToast, hold, letGo, useToast } from '../toast'

export function Toast() {
  const toast = useToast()
  return (
    <div className="toast-place" role="status">
      {toast && (
        <div key={toast.id} className="toast" onMouseEnter={hold} onMouseLeave={letGo} onFocus={hold} onBlur={letGo}>
          <span>{toast.text}</span>
          <button type="button" className="link" onClick={toast.action?.run ?? hideToast}>
            {toast.action?.label ?? 'Okay'}
          </button>
        </div>
      )}
    </div>
  )
}
