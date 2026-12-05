import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setLiveAnnouncement(message);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Centralized Screen Reader Polite Live Region */}
      <div className="visually-hidden" aria-live="polite" role="status">
        {liveAnnouncement}
      </div>

      {/* Accessible Notifications Container */}
      <div className="toast-region" role="region" aria-label="Notifications">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-item ${
              toast.type === 'error'
                ? 'toast-error'
                : toast.type === 'success'
                ? 'toast-success'
                : ''
            }`}
          >
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
              {toast.type === 'success' && <CheckCircle2 size={18} color="#34D399" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
              {toast.type === 'error' && <AlertTriangle size={18} color="#FBBF24" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
              {toast.type === 'info' && <Info size={18} color="#38BDF8" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
              <span style={{ fontSize: '0.9rem' }}>{toast.message}</span>
            </div>
            <button
              type="button"
              aria-label="Close notification"
              onClick={() => dismissToast(toast.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#CBD5E1',
                cursor: 'pointer',
                padding: '0.15rem'
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
