import { useCallback, useEffect, useRef, useState } from 'react';
import { request, type Actor } from './App';
import { retryAt, type RequestFailure } from './ticketPolicy';
import { Button } from './ui';

type State<T> = {
  path: string;
  data?: T;
  time?: number;
  loading?: boolean;
  failure?: RequestFailure;
  waiting?: boolean;
};

// Each mounted workspace owns its requests. A result can only update its original resource.
export function useTicketRead<T>(actor: Actor, path: string, label: string) {
  const [state, set] = useState<State<T>>({ path: '' });
  const current = useRef<AbortController | null>(null);
  const cooldown = useRef(0);
  const mountedPath = useRef('');
  const [now, tick] = useState(Date.now);
  const load = useCallback(() => {
    if (!path || mountedPath.current !== path) return;
    if (cooldown.current > Date.now()) {
      set(previous => previous.path === path ? previous : {path,waiting:true});
      return;
    }
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    set(previous => ({
      ...(previous.path === path && previous.data !== undefined
        ? { data: previous.data, time: previous.time } : {}),
      path, loading: true,
    }));
    request(path, actor.session, actor.organizationId, { signal })
      .then(data => {
        if (!signal.aborted) set({ path, data: data as T, time: Date.now() });
      })
      .catch((failure: RequestFailure) => {
        if (signal.aborted) return;
        const until = retryAt(failure);
        cooldown.current = until;
        tick(Date.now());
        set(previous => ({
          ...(failure.status === 401 || failure.status === 403 || failure.status === 404 ? {} : previous),
          path, failure, loading: false,
        }));
      });
    return () => controller.abort();
  }, [path, actor.organizationId, actor.session.accessToken]);
  useEffect(() => {
    mountedPath.current = path;
    load();
    return () => { mountedPath.current = ''; current.current?.abort(); };
  }, [load]);
  const remaining = Math.max(0, Math.ceil((cooldown.current - now) / 1000));
  useEffect(() => {
    if (!remaining) return;
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(timer);
  }, [remaining > 0]);
  const same = state.path === path;
  const data = same ? state.data : undefined;
  const failure = same ? state.failure : undefined;
  const loading = !!path && !failure && (!same || !!state.loading);
  const denied = failure?.status === 403 || failure?.status === 401;
  const message = denied ? 'اجازهٔ مشاهده ندارید.' :
    failure?.status === 429 ? 'تعداد درخواست‌ها بیش از حد مجاز است.' :
    failure?.status === 404 ? 'داده در دسترس نیست.' : 'دریافت اطلاعات ناموفق بود.';
  const feedback = !path ? null : same && state.waiting ?
    <div className="ticket-notice">
      <span role="status">{label} در انتظار پایان محدودیت درخواست‌هاست.</span>{' '}
      <Button type="button" variant="secondary" disabled={!!remaining} onClick={load}>
        دریافت {label}{remaining ? ' (' + remaining.toLocaleString('fa-IR') + ' ثانیه)' : ''}
      </Button>
    </div> : failure ?
    <div className="ticket-notice">
      <span role="alert">{label} — {message}{data !== undefined && state.time &&
        <> آخرین دریافت موفق <time>{new Date(state.time).toLocaleString('fa-IR')}</time></>}</span>{' '}
      {!denied && <Button type="button" variant="secondary" disabled={!!remaining} onClick={load}>
        تلاش دوباره برای {label}{remaining ? ' (' + remaining.toLocaleString('fa-IR') + ' ثانیه)' : ''}
      </Button>}
    </div> : loading ? <span role="status" className="hint">در حال دریافت {label}…</span> : null;
  return { data, failure, loading, feedback, load };
}
