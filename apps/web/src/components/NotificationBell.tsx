/**
 * NotificationBell — real-time via Server-Sent Events (SSE).
 *
 * Opens an EventSource to /api/notifications/stream. The server pushes:
 *  - { type: 'init', data: { notifications, unreadCount } }        on connect
 *  - { type: 'notification', data: <row> }                         on new notification
 *  - { type: 'unread_count', data: { count } }                     after mark-read
 *  - { type: 'notifications_cleared', data: { ids: [...] | null } } after deletion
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

function notifIcon(type: string): string {
  if (type === 'report_late') return '⚠️';
  if (type === 'streak_milestone') return '🔥';
  if (type === 'streak_broken') return '💔';
  return '✅';
}

function notifBadgeStyle(type: string): string {
  if (type === 'report_late') return 'bg-amber-100 text-amber-700';
  if (type === 'streak_milestone') return 'bg-orange-100 text-orange-700';
  if (type === 'streak_broken') return 'bg-rose-100 text-rose-700';
  return 'bg-emerald-100 text-emerald-700';
}

function cleanTitle(title: string): string {
  return title.replace(/^[\p{Emoji}\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim() || title;
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [sseConnected, setSseConnected] = useState(false);
  const [busy, setBusy] = useState(false);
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
          } else if (msg.type === 'notifications_cleared') {
            const d = msg.data as { ids: string[] | null };
            if (!d.ids) {
              setNotifications([]);
              setUnread(0);
            } else {
              setNotifications((prev) => prev.filter((n) => !d.ids!.includes(n.id)));
            }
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
      const r = await api.notifications({ limit: 40 });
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

  // ── Close on Escape ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [open]);

  async function toggle() {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen) {
      await fetchNotifs();
    }
  }

  // ── Actions: Mark all read ────────────────────────────────────────────────
  async function handleMarkAllRead() {
    if (busy || unread === 0) return;
    setBusy(true);
    try {
      await api.markNotificationsRead();
      setUnread(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // silently ignore
    } finally {
      setBusy(false);
    }
  }

  // ── Actions: Clear all ────────────────────────────────────────────────────
  async function handleClearAll() {
    if (busy || notifications.length === 0) return;
    setBusy(true);
    try {
      await api.clearNotifications({ all: true });
      setNotifications([]);
      setUnread(0);
    } catch {
      // silently ignore
    } finally {
      setBusy(false);
    }
  }

  // ── Actions: Mark single item read ────────────────────────────────────────
  async function handleMarkOneRead(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    try {
      await api.markNotificationsRead([id]);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
      setUnread((c) => Math.max(0, c - 1));
    } catch {
      // silently ignore
    }
  }

  // ── Actions: Clear single item ────────────────────────────────────────────
  async function handleClearOne(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    try {
      await api.clearNotifications({ ids: [id] });
      const target = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (target && !target.is_read) {
        setUnread((c) => Math.max(0, c - 1));
      }
    } catch {
      // silently ignore
    }
  }

  // ── Notification row click ────────────────────────────────────────────────
  async function handleNotificationClick(n: AppNotification) {
    if (!n.is_read) {
      void handleMarkOneRead(n.id);
    }
    setOpen(false);
    if (n.team_id) {
      navigate(`/history?teamId=${encodeURIComponent(n.team_id)}`);
    } else {
      navigate('/history');
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => void toggle()}
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-xl text-ink-muted transition hover:bg-beige-200 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {/* SSE live indicator dot */}
        {sseConnected && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-green-500 ring-2 ring-white" aria-hidden title="Live real-time connected" />
        )}
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white shadow-sm">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-84 overflow-hidden rounded-2xl border border-beige-200 bg-white shadow-2xl sm:w-96 animate-in fade-in zoom-in-95 duration-100">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-beige-200 px-4 py-3 bg-white">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">Notifications</h3>
              {unread > 0 ? (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200/60">
                  {unread} unread
                </span>
              ) : sseConnected ? (
                <span className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
                  Live
                </span>
              ) : null}
            </div>
            <button
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 transition cursor-pointer"
              onClick={() => { setOpen(false); navigate('/history'); }}
            >
              View all history →
            </button>
          </div>

          {/* Action toolbar (Mark as read & Clear all) */}
          <div className="flex items-center justify-between border-b border-beige-200 bg-beige-50/70 px-4 py-2 text-xs">
            <span className="text-[11px] font-medium text-ink-muted">
              {notifications.length} {notifications.length === 1 ? 'notification' : 'notifications'}
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={busy || unread === 0}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Mark all as read"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="2.5 8.5 6 12 13.5 4.5" />
                </svg>
                <span>Mark as read</span>
              </button>

              <span className="h-3 w-px bg-beige-300" aria-hidden="true" />

              <button
                type="button"
                onClick={() => void handleClearAll()}
                disabled={busy || notifications.length === 0}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Clear all notifications"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 4.5h10M6 4.5V3a1 1 0 011-1h2a1 1 0 011 1v1.5m2 0V13a1.5 1.5 0 01-1.5 1.5h-7A1.5 1.5 0 014 13V4.5h8z" />
                </svg>
                <span>Clear all</span>
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <ul className="max-h-96 divide-y divide-beige-200 overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="px-6 py-10 text-center">
                <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-beige-100 text-ink-muted">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </div>
                <p className="text-xs font-semibold text-ink">No notifications</p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Reports submitted by teams will appear here in real-time.
                </p>
              </li>
            ) : (
              notifications.map((n) => (
                <li
                  key={n.id}
                  onClick={() => void handleNotificationClick(n)}
                  className={`group relative flex gap-3 px-4 py-3 transition cursor-pointer hover:bg-beige-50 ${
                    !n.is_read ? 'bg-brand-50/30' : 'bg-white'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    <div className={`grid h-8 w-8 place-items-center rounded-lg ${notifBadgeStyle(n.type)}`}>
                      <span className="text-sm" aria-hidden>{notifIcon(n.type)}</span>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-sm font-semibold text-ink leading-tight">
                        {cleanTitle(n.title)}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={(e) => void handleMarkOneRead(n.id, e)}
                            className="rounded p-1 text-ink-muted opacity-80 transition hover:bg-brand-100 hover:text-brand-700 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                            title="Mark as read"
                          >
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="2.5 8.5 6 12 13.5 4.5" />
                            </svg>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => void handleClearOne(n.id, e)}
                          className="rounded p-1 text-ink-muted opacity-80 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                          title="Dismiss notification"
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="4" y1="4" x2="12" y2="12" />
                            <line x1="12" y1="4" x2="4" y2="12" />
                          </svg>
                        </button>
                        {!n.is_read && (
                          <span className="h-2 w-2 rounded-full bg-brand-500 shrink-0" aria-hidden />
                        )}
                      </div>
                    </div>

                    {n.team_name && (
                      <p className="mt-0.5 text-xs font-semibold text-brand-600">{n.team_name}</p>
                    )}
                    {n.body && <p className="mt-0.5 text-xs text-ink-muted">{n.body}</p>}
                    <p className="mt-1 text-[11px] text-ink-muted">{formatDateTime(n.created_at)}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
