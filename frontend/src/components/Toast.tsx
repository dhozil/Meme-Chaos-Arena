import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { useEffect } from 'react'
import type { ToastState } from '../types'

export default function Toast({
  toast,
  onClose,
}: {
  toast: ToastState | null
  onClose: () => void
}) {
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(onClose, toast.kind === 'error' ? 9000 : 6000)
    return () => window.clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  const Icon = toast.kind === 'success' ? Check : toast.kind === 'error' ? AlertTriangle : Info

  return (
    <div className={`toast toast--${toast.kind}`} role="status" aria-live="polite">
      <span className="toast__icon"><Icon size={16} /></span>
      <div className="toast__body">
        <strong>{toast.title}</strong>
        {toast.detail && <p>{toast.detail}</p>}
      </div>
      <button type="button" className="toast__close" onClick={onClose} aria-label="Dismiss message">
        <X size={14} />
      </button>
    </div>
  )
}
