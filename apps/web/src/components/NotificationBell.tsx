/**
 * NotificationBell — real-time via Server-Sent Events (SSE).
 *
 * Opens an EventSource to /api/notifications/stream. The server pushes:
 *  - { type: 'init', data: { notifications, unreadCount } }  on connect
 *  - { type: 'notification', data: <row> }                   on new notification
 *  - { type: 'unread_count', data: { count } }               after mark-read
 *
 * Falls back gracefully — if SSE is unavailable, the bell still works via
 * the REST /api/notifications endpoint on panel open.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { formatDateTime } from '../lib/date.js';
import type { AppNotification } from '../types/index.js';

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [sseConnected, setSseConnected] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const esRef = useRef<EventSource | null>(null);

  // ── SSE connection ─────────────────────────────────────────────────────────
  useEffect(() => {
    let es: EventSource;
    function connect() {
      // EventSource sends cookies automatically (same-origin / CORS with credentials)
      es = new EventSource(`${BASE}/api/notifications/stream`, { withCredentials: true });
      esRef.current = es;

      es.onopen = () => setSseConnected(true);

      es.onmessage = (event: MessageEvent) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            data: unknown;
          };

          if (msg.type === 'init') {
            const d = msg.data as { notifications: AppNotification[]; unreadCount: number };
            setNotifications(d.notifications);
            setUnread(d.unreadCount);
          } else if (msg.type === 'notification') {
            const n = msg.data as AppNotification;
            setNotifications((prev) => [n, ...prev].slice(0, 50));
            setUnread((c) => c + 1);
          } else if (msg.type === 'unread_count') {
            const d = msg.data as { count: number };
            setUnread(d.count);
          }
        } catch {
          // ignore malformed events
        }
      };

      es.onerror = () => {
        setSseConnected(false);
        es.close();
        // Reconnect after 5 seconds
        setTimeout(connect, 5_000);
      };
    }

    connect();
    return () => {
      esRef.current?.close();
    };
  }, []);

  // ── Fallback: fetch on panel open if SSE not connected ────────────────────
  const fetchNotifs = useCallback(async () => {
    try {
      const r = await api.notifications({ limit: 30 });
      setNotifications(r.notifications);
      setUnread(r.unreadCount);
    } catch { /* silently ignore */ }
  }, []);

  // ── Close on outside click ────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  async function toggle() {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen) {
      if (!sseConnected) await fetchNotifs();
      if (unread > 0) {
        await api.markNotificationsRead();
        setUnread(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
    }
  }

  function notifIcon(type: string): string {
    if (type === 'report_late') return '⚠️';
    if (type === 'streak_milestone') return '🔥';
    if (type === 'streak_broken') return '💔';
    return '✅';
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => void toggle()}
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
        className="relative grid h-9 w-9 place-items-center rounded-xl text-ink-muted transition hover:bg-beige-200 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {/* SSE live indicator dot */}
        {sseConnected && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-green-500 ring-2 ring-white" aria-hidden title="Live" />
        )}
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-beige-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-beige-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">Notifications</h3>
              {sseConnected && (
                <span className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
                  Live
                </span>
              )}
            </div>
            <button
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
              onClick={() => { setOpen(false); navigate('/history'); }}
            >
              View all history →
            </button>
          </div>

          <ul className="max-h-96 divide-y divide-beige-200 overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-ink-muted">
                No notifications yet. Reports submitted by teams will appear here in real-time.
              </li>
            ) : (
              notifications.map((n) => (
                <li key={n.id} className={`flex gap-3 px-4 py-3 transition ${!n.is_read ? 'bg-brand-50/40' : ''}`}>
                  <span className="mt-0.5 shrink-0 text-base" aria-hidden>{notifIcon(n.type)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink leading-tight">{n.title}</p>
                    {n.team_name && (
                      <p className="mt-0.5 text-xs text-brand-600 font-medium">{n.team_name}</p>
                    )}
                    {n.body && <p className="mt-0.5 text-xs text-ink-muted">{n.body}</p>}
                    <p className="mt-1 text-[11px] text-ink-muted">{formatDateTime(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500 animate-pulse" aria-hidden />
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
