import { useId, useState } from 'react';
import { request, type Actor } from './App';
import { Button } from './ui';

type Pairing = {
  id: string; state: 'invited' | 'claimed' | 'approved' | 'active' | 'expired' | 'revoked';
  organization: string; organizationId: string; location: string; locationId: string;
  tenantId: string; tenant: string | null; site: string | null; siteId: string | null;
  service: string | null; resourceId: string | null;
  assist: string; jupiter: string; contract: string; revision: number | null;
  binding: string | null; expiresAt: string;
};
type Setup = { configured: boolean; locations: { id: string; name: string }[]; requests: Pairing[] };
const stateLabels = {
  invited: 'در انتظار مدیر J-Assist', claimed: 'در انتظار تأیید شما',
  approved: 'در انتظار بررسی نهایی در J-Assist', active: 'نگاشت فعال',
  expired: 'منقضی', revoked: 'قطع یا لغو شد',
};

export function PlatformPairing({ actor, onChange }: { actor: Actor; onChange: () => void }) {
  const field = useId();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [locationId, setLocationId] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [invitation, setInvitation] = useState<{ code: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const read = async () => {
    setSetup(await request('/platform-pairing', actor.session, actor.organizationId) as Setup);
  };
  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'درخواست انجام نشد. دوباره تلاش کنید.'); }
    finally { setBusy(false); }
  };
  const post = (path: string, value: object) => request('/platform-pairing' + path,
    actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify(value) });

  return <details onToggle={event => {
    if (event.currentTarget.open) void perform(read);
    else setInvitation(null);
  }}>
    <summary>مدیریت جفت‌سازی J-Assist</summary>
    <div aria-busy={busy}>
      {error && <p role="alert">{error}</p>}
      {setup && !setup.configured && <p>مقصد مجاز J-Assist در این نصب تنظیم نشده است. با مدیر زیرساخت هماهنگ کنید.</p>}
      {setup?.configured && <>
        <p>شناسهٔ مشتری را از بخش جفت‌سازی همان مشتری در J-Assist بگیرید.</p>
        <form onSubmit={event => {
          event.preventDefault();
          void perform(async () => {
            setInvitation(null);
            setInvitation(await post('/invitations', { locationId, tenantId: tenantId.trim() }) as { code: string; expiresAt: string });
            await read();
          });
        }}>
          <div className="platform-connection-facts">
            <label htmlFor={field+'location'}>محل ژوپیتر <select id={field+'location'} required value={locationId} onChange={event => setLocationId(event.target.value)}>
              <option value="">انتخاب محل</option>
              {setup.locations.map(location => <option key={location.id} value={location.id}>{location.name} · {location.id.slice(0,8)}</option>)}
            </select></label>
            <label htmlFor={field+'tenant'}>شناسهٔ مشتری J-Assist <input id={field+'tenant'} dir="ltr" autoComplete="off" maxLength={36} required value={tenantId} onChange={event => setTenantId(event.target.value)} /></label>
          </div>
          <Button type="submit" disabled={busy}>ساخت دعوت یک‌بارمصرف</Button>
        </form>
        {invitation && <div role="status">
          <label htmlFor={field+'code'}>کد دعوت <input id={field+'code'} dir="ltr" readOnly value={invitation.code} onFocus={event => event.currentTarget.select()} /></label>
          <p>کد را فقط به مدیر همان مشتری بدهید. مهلت {new Date(invitation.expiresAt).toLocaleString('fa-IR')}</p>
          <Button type="button" variant="secondary" onClick={() => setInvitation(null)}>پنهان کردن کد</Button>
        </div>}
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void perform(async () => { await read(); onChange(); })}>تازه‌سازی درخواست‌ها</Button>
        {setup.requests.length > 0 && <ul>
          {setup.requests.map(row => <li key={row.id}>
            <p><strong>{row.organization} / {row.location}</strong> · {stateLabels[row.state]}</p>
            <p>{row.tenant || 'مشتری مقصد'} · <bdi>{row.tenantId}</bdi></p>
            {row.site && <p>{row.site} · {row.service} · نگاشت {row.revision} · قرارداد <bdi>{row.contract}</bdi></p>}
            <p>نصب ژوپیتر <bdi>{row.jupiter}</bdi> · نصب J-Assist <bdi>{row.assist}</bdi></p>
            <details>
              <summary>شناسه‌های نگاشت</summary>
              <ul>
                <li>سازمان ژوپیتر <bdi>{row.organizationId}</bdi></li>
                <li>محل ژوپیتر <bdi>{row.locationId}</bdi></li>
                {row.siteId && <li>محل J-Assist <bdi>{row.siteId}</bdi></li>}
                {row.resourceId && <li>سرویس J-Assist <bdi>{row.resourceId}</bdi></li>}
              </ul>
            </details>
            {row.state === 'claimed' && <Button type="button" disabled={busy} onClick={() => void perform(async () => {
              await post('/'+row.id+'/approve', { binding: row.binding }); await read(); onChange();
            })}>تأیید همین نگاشت</Button>}
            {row.state !== 'revoked' && row.state !== 'expired' && <Button type="button" variant="secondary" disabled={busy} onClick={() => {
              if (!window.confirm('این درخواست یا اتصال قطع شود؟ سوابق رسیدگی حفظ می‌شوند.')) return;
              void perform(async () => { await post('/'+row.id+'/revoke', {}); setInvitation(null); await read(); onChange(); });
            }}>{row.state === 'active' ? 'قطع اتصال' : 'لغو درخواست'}</Button>}
          </li>)}
        </ul>}
      </>}
    </div>
  </details>;
}
