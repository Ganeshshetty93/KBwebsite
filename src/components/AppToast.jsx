import { useEffect } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';

export default function AppToast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(onClose, toast.duration || 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`app-toast ${isError ? 'is-error' : 'is-success'}`} role={isError ? 'alert' : 'status'} aria-live="polite">
      {isError ? <CircleAlert size={21} /> : <CheckCircle2 size={21} />}
      <div><strong>{toast.title}</strong><span>{toast.message}</span></div>
      <button type="button" onClick={onClose} aria-label="Dismiss message"><X size={16} /></button>
    </div>
  );
}
