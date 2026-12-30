import { FormEvent, useEffect, useRef, useState } from "react";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import type { Actor, Ticket } from "./App";
import { request, ticketSessionEpoch } from "./App";
import { statusAllowed } from "./ticketPolicy";
import { useTicketRead } from "./ticketRead";
import type { TicketTag } from "./ticketIntake";
import { ticketFilterStorageKey } from "./workspaceState";
import { TicketComposer } from "./TicketComposer";
import { TicketDetailPro } from "./TicketDetailPro";
import { Button, ConfirmDialog, EmptyState, PageHeader } from "./ui";

type Queue = { items: Ticket[]; total: number; page: number; pageSize: number };
type View = {
  id: string;
  name: string;
  filters: Record<string, string>;
  is_shared: boolean;
};
type Filters = {
  unassigned?: boolean;
  status: string;
  priority: string;
  tag: string;
  query: string;
  sort: string;
};
type Tag = TicketTag & { id: string; status?: string };
const statusLabels: Record<string, string> = {
  OPEN: "باز",
  IN_PROGRESS: "در حال رسیدگی",
  WAITING_FOR_REQUESTER: "منتظر پاسخ",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};
const priorityLabels: Record<string, string> = {
  LOW: "کم",
  NORMAL: "عادی",
  HIGH: "بالا",
  URGENT: "فوری",
};

export function TicketWorkspacePro({actor,staff}:{actor:Actor;staff:boolean}) {
  return <ScopedTicketWorkspace key={JSON.stringify([actor.session.user.id,ticketSessionEpoch(),actor.organizationId,actor.membership.role_codes,staff])} actor={actor} staff={staff}/>;
}

function ScopedTicketWorkspace({
  actor,
  staff,
}: {
  actor: Actor;
  staff: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const manager = actor.membership.role_codes.some((role) =>
    ["ORG_ADMIN", "SUPERVISOR"].includes(role),
  );
  const ticketId = location.pathname.match(/^\/tickets\/([^/]+)$/)?.[1];
  const currentTicketRoute=useRef(ticketId);
  currentTicketRoute.current=ticketId;
  const storageKey = ticketFilterStorageKey(actor.session.user.id, actor.organizationId, actor.membership.workspace_type, staff);
  const liveWorkspace=useRef(true);
  useEffect(()=>{
    liveWorkspace.current=true;
    return ()=>{liveWorkspace.current=false;};
  },[]);
  const savedFilters = () => {
    try {
      return JSON.parse(
        (storageKey ? sessionStorage.getItem(storageKey) : null) ?? "null",
      ) as Filters | null;
    } catch {
      return null;
    }
  };
  const view = new URLSearchParams(location.search).get("view");
  const preset: Record<string,string> = {
    all:"",waiting:"WAITING_FOR_REQUESTER",completed:"RESOLVED,CLOSED",working:"IN_PROGRESS",
    open:"OPEN,IN_PROGRESS",urgent:"OPEN,IN_PROGRESS",unassigned:"OPEN,IN_PROGRESS"
  };
  const initial:Filters|null = view && Object.hasOwn(preset,view)
    ? {status:preset[view],priority:view==="urgent"?"URGENT":"",query:"",tag:"",sort:"recent",unassigned:manager && view==="unassigned"} : null;
  const [filters, setFilters] = useState<Filters>(
    () =>
      initial ?? savedFilters() ?? { status: "", priority: "", tag: "", query: "", sort: "recent" },
  );
  const searchField = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState(filters.query);
  const [page, setPage] = useState(1);
  const [checked, setChecked] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<{id:string; number?:string; message:string; uploading?:boolean}>();
  const bulkPending = useRef(false);
  const [error, setError] = useState("");
  const [composerOpen, setComposerOpen] = useState((!staff && !initial) || new URLSearchParams(location.search).get("compose")==="1");
  useEffect(()=>{if(new URLSearchParams(location.search).get("compose")==="1")setComposerOpen(true);},[location.search]);
  const [notice, setNotice] = useState("");
  const [failedAttachment,setFailedAttachment]=useState<{ticketId:string;file:File}|null>(null);
  const [pendingBulk, setPendingBulk] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersCloseRef = useRef<HTMLButtonElement>(null);

  const query = new URLSearchParams({ page:String(page), pageSize:"20", sort:filters.sort });
  if (manager && filters.unassigned) query.set("unassigned","1");
  if (filters.status) query.set("status", filters.status);
  if (filters.priority) query.set("priority", filters.priority);
  if (filters.tag) query.set("tag", filters.tag);
  if (filters.query.trim()) query.set("q", filters.query.trim());
  const list = useTicketRead<Queue>(actor, "/tickets/queue?" + query, "صف تیکت‌ها");
  const savedViews = useTicketRead<View[]>(actor, staff ? "/tickets/views" : "", "نماها");
  const vocabulary = useTicketRead<Tag[]>(actor, "/tickets/tags", "برچسب‌ها");
  const detail = useTicketRead<Ticket>(actor, ticketId ? "/tickets/" + ticketId : "", "جزئیات تیکت");
  const queue = list.data;
  const loading = list.loading;
  const views = savedViews.data ?? [];
  const tags = vocabulary.data ?? [];
  useEffect(() => {
    if (!filters.tag || !vocabulary.data || vocabulary.failure || vocabulary.loading) return;
    if (!vocabulary.data.some(tag => tag.id === filters.tag)) {
      setPage(1);
      setFilters(current => ({ ...current, tag: "" }));
    }
  }, [filters.tag, vocabulary.data, vocabulary.failure, vocabulary.loading]);
  const selected = detail.data;
  const activeReceipt = receipt && receipt.id === ticketId ? receipt : undefined;
  useEffect(() => {
    if (!queue) return;
    setChecked(current => current.filter(id => queue.items.some(ticket => ticket.id === id)));
    if (storageKey) sessionStorage.setItem(storageKey, JSON.stringify(filters));
  }, [queue, storageKey]);
  useEffect(() => {
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [ticketId]);
  useEffect(() => {
    if (!filtersOpen) return;
    filtersCloseRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [filtersOpen]);

  const applySearch = (event?: FormEvent) => {
    event?.preventDefault();
    setPage(1);
    if (search === filters.query && page === 1) list.load();
    else setFilters({ ...filters, query: search });
  };
  const openTicket = (ticket: Ticket) => {
    navigate(`/tickets/${ticket.id}?tab=conversation`);
  };
  const back = () => {
    navigate("/tickets");
  };
  const onCreated = (id: string, message: string, number?:string, uploading?:Promise<File|undefined>) => {
    if(!liveWorkspace.current)return;
    setReceipt({id, number, message, uploading:!!uploading});
    setFailedAttachment(null);
    setComposerOpen(false);
    list.load();
    if(!currentTicketRoute.current)navigate(`/tickets/${id}?tab=conversation`);
    void uploading?.then(failedFile=>{
      if(!liveWorkspace.current)return;
      if(failedFile)setFailedAttachment({ticketId:id,file:failedFile});
      setReceipt(current=>current?.id===id?{...current,uploading:false}:current);
    });
  };
  const statusTabs = [
    { value: "", label: "همه" },
    { value: "OPEN,IN_PROGRESS", label: "باز" },
    { value: "WAITING_FOR_REQUESTER", label: "منتظر پاسخ" },
    { value: "RESOLVED,CLOSED", label: "حل‌شده" },
  ];
  const tagName = tags.find(tag => tag.id === filters.tag)?.name;
  const constraints = [
    ["واگذاری", manager && filters.unassigned ? "بدون مسئول" : ""],
    ["وضعیت", statusTabs.find(item => item.value === filters.status && filters.status)?.label || statusLabels[filters.status]],
    ["اولویت", priorityLabels[filters.priority]],
    ["برچسب", filters.tag && (tagName || (vocabulary.loading ? "در حال دریافت…" : "نام در دسترس نیست"))],
    ["جست‌وجو", filters.query.trim()],
  ].filter(([, value]) => value);
  const clearConstraints = () => {
    setFilters(current => ({...current, unassigned:false, status:"", priority:"", tag:"", query:""}));
    setSearch("");
    setPage(1);
    setChecked([]);
    searchField.current?.focus();
  };
  const setStatusTab = (value: string) => {
    setPage(1);
    setFilters({ ...filters, status: value });
  };
  const saveView = async () => {
    const name = window.prompt("نام نمای ذخیره‌شده را وارد کنید");
    if (!name?.trim()) return;
    try {
      await request("/tickets/views", actor.session, actor.organizationId, {
        method: "POST",
        body: JSON.stringify({ name, filters, isShared: false }),
      });
      setNotice("نمای صف ذخیره شد.");
      savedViews.load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "ذخیره نما ناموفق بود.",
      );
    }
  };
  const applyView = (id: string) => {
    const view = views.find((item) => item.id === id);
    if (!view) return;
    setPage(1);
    setSearch(view.filters.query ?? "");
    setFilters({
      status: view.filters.status ?? "",
      priority: view.filters.priority ?? "",
      tag: view.filters.tag ?? "",
      query: view.filters.query ?? "",
      sort: view.filters.sort ?? "recent",
    });
  };
  const canBulk = (to:string) => !!queue && !loading && !list.failure && checked.length > 0 &&
    checked.every(id => {
      const row = queue.items.find(item => item.id === id);
      return row?.requester_user_id && statusAllowed(row.status, to, row.requester_user_id === actor.session.user.id, staff);
    });
  const bulk = async () => {
    if (!canBulk(pendingBulk) || bulkPending.current) return;
    bulkPending.current = true;
    setNotice(""); setError("");
    try {
      const outcomes = await request("/tickets/bulk/status",actor.session,actor.organizationId,{
        method:"POST",body:JSON.stringify({ticketIds:checked,status:pendingBulk}),
      }) as {id:string;ok:boolean}[];
      if (checked.every(id=>outcomes.some(item=>item.id===id && item.ok))) {
        setNotice("وضعیت تیکت‌های انتخابی تغییر کرد.");
      } else setError("تغییر وضعیت همهٔ تیکت‌ها تأیید نشد. صف را بررسی کنید.");
      setChecked([]);
      list.load();
    } catch {
      setError("نتیجهٔ تغییر گروهی مشخص نیست. وضعیت تیکت‌ها را بررسی کنید.");
    } finally { bulkPending.current=false;setPendingBulk(""); }
  };

  if (ticketId)
    return (
      <section className="ticket-route-page">
        {activeReceipt && (
          <p role="status" className="ticket-notice">
            {activeReceipt.message} {activeReceipt.number && <bdi>#{activeReceipt.number}</bdi>}
            {" "}شناسهٔ تیکت <bdi dir="ltr" style={{overflowWrap:"anywhere"}}>{activeReceipt.id}</bdi>
            {activeReceipt.uploading && " ارسال پیوست ادامه دارد."}
            {failedAttachment?.ticketId===ticketId && " پیوست درخواست بارگذاری نشد."}
            {detail.failure && " نیازی به ثبت دوباره نیست."}
          </p>
        )}
        {detail.feedback}
        {selected?.id === ticketId ? (
          <TicketDetailPro
            key={ticketId}
            actor={actor}
            ticket={selected}
            staff={staff}
            manager={manager}
            stale={!!detail.failure || detail.loading}
            tags={tags}
            tagFeedback={vocabulary.feedback}
            reloadTags={vocabulary.load}
            onBack={back}
            onRefresh={() => {
              if(!liveWorkspace.current||currentTicketRoute.current!==ticketId)return;
              detail.load();
              list.load();
            }}
            uploading={!!activeReceipt?.uploading}
            initialFailedFile={failedAttachment?.ticketId===ticketId?failedAttachment.file:undefined}
            onClearInitialFailedFile={()=>setFailedAttachment(value=>value?.ticketId===ticketId?null:value)}
          />
        ) : detail.failure && <Button onClick={back}>بازگشت به تیکت‌ها</Button>}
      </section>
    );

  return (
    <section
      className={`tickets-landing ${staff ? "staff-queue" : "requester-history"}`}
    >
      <PageHeader
        eyebrow={staff ? "صف عملیاتی" : "مرکز درخواست‌ها"}
        title={staff ? "مدیریت تیکت‌ها" : "درخواست‌های من"}
        description={
          staff
            ? "تیکت‌های مجاز را اولویت‌بندی، واگذار و پیگیری کنید."
            : "درخواست جدید ثبت کنید و روند رسیدگی درخواست‌های قبلی را ببینید."
        }
        action={
          (staff || !composerOpen) ? (
            <Button
              type="button"
              onClick={() => {
                const params=new URLSearchParams(location.search);
                if(composerOpen)params.delete('compose');else params.set('compose','1');
                navigate({search:params.toString()},{replace:true});
                setComposerOpen(!composerOpen);
              }}
            >
              <Plus size={17} />
              {composerOpen ? "بستن فرم" : staff ? "تیکت جدید" : "درخواست جدید"}
            </Button>
          ) : undefined
        }
      />
      {receipt && <p className="ticket-notice" role="status">{receipt.message}{' '}
        <Button type="button" variant="secondary" onClick={()=>navigate('/tickets/'+receipt.id)}>
          مشاهدهٔ تیکت <bdi>{receipt.number?'#'+receipt.number:receipt.id}</bdi>
        </Button>
      </p>}
      {notice && (
        <p className="ticket-notice" role="status">
          {notice}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {composerOpen && <TicketComposer tagVocabulary={tags} actor={actor} onCreated={onCreated} onCancelled={()=>{navigate('/tickets',{replace:true});setComposerOpen(false);setNotice('پیش‌نویس درخواست حذف شد.');}} />}
      <section className="ticket-history-section">
        <div className="ticket-history-heading">
          <div>
            <p className="eyebrow">
              {staff ? "صف تیکت‌ها" : "تاریخچه درخواست‌ها"}
            </p>
            <h2>
              {staff ? "کارهای نیازمند رسیدگی" : "پیگیری وضعیت درخواست‌ها"}
            </h2>
          </div>
          {queue && <span>{queue.total.toLocaleString("fa-IR")} تیکت</span>}
        </div>
        {list.feedback}
        {savedViews.feedback}
        {vocabulary.feedback}
        <div
          className="ticket-status-tabs"
          role="group"
          aria-label="فیلتر وضعیت تیکت"
        >
          {statusTabs.map((item) => (
            <button
              key={item.value || "all"}
              type="button"
              aria-pressed={filters.status === item.value}
              onClick={() => setStatusTab(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <form className="ticket-filter-bar" onSubmit={applySearch}>
          <label className="ticket-search">
            <Search size={17} />
            <span className="sr-only">جست‌وجوی تیکت</span>
            <input dir="auto" ref={searchField}
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={staff?"جست‌وجو با شماره، عنوان یا شناسهٔ رخداد":"جست‌وجو با شماره یا عنوان"}
            />
          </label>
          <Button type="submit" variant="secondary">
            جست‌وجو
          </Button>
          <div className="advanced-ticket-filters">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal size={17} />
              فیلترها
            </button>
            {filtersOpen && (
              <div
                className="filter-sheet-layer"
                onMouseDown={() => setFiltersOpen(false)}
              >
                <section
                  className="filter-sheet"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="ticket-filter-title"
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <header>
                    <h3 id="ticket-filter-title">فیلتر و مرتب‌سازی</h3>
                    <button
                      ref={filtersCloseRef}
                      type="button"
                      aria-label="بستن فیلترها"
                      onClick={() => setFiltersOpen(false)}
                    >
                      <X size={18} />
                    </button>
                  </header>
                  <label>
                    اولویت
                    <select
                      value={filters.priority}
                      onChange={(event) => {
                        setPage(1);
                        setFilters({
                          ...filters,
                          priority: event.target.value,
                        });
                      }}
                    >
                      <option value="">همه اولویت‌ها</option>
                      {Object.entries(priorityLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    هشتگ
                    <select value={filters.tag} onChange={(event) => { setPage(1); setFilters({ ...filters, tag: event.target.value }); }}>
                      <option value="">همه هشتگ‌ها</option>
                      {tags.map((tag) => <option key={tag.id} value={tag.id}>#{tag.name}</option>)}
                    </select>
                  </label>
                  <label>
                    مرتب‌سازی
                    <select
                      value={filters.sort}
                      onChange={(event) => {
                        setPage(1);
                        setFilters({ ...filters, sort: event.target.value });
                      }}
                    >
                      <option value="recent">آخرین فعالیت</option>
                      <option value="newest">جدیدترین</option>
                      <option value="oldest">قدیمی‌ترین</option>
                      <option value="priority">اولویت</option>
                    </select>
                  </label>
                  {staff && (
                    <label>
                      نمای ذخیره‌شده
                      <select
                        defaultValue=""
                        onChange={(event) => applyView(event.target.value)}
                      >
                        <option value="">انتخاب نما</option>
                        {views.map((view) => (
                          <option key={view.id} value={view.id}>
                            {view.name}
                            {view.is_shared ? " · مشترک" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {staff && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void saveView()}
                    >
                      ذخیره این نما
                    </Button>
                  )}
                  <Button type="button" onClick={() => setFiltersOpen(false)}>
                    اعمال فیلترها
                  </Button>
                </section>
              </div>
            )}
          </div>
        </form>
        {constraints.length > 0 && (
          <section aria-label="فیلترهای فعال" className="active-ticket-filters">
            {constraints.map(([label, value]) => (
              <span key={label}>{label} <bdi>{value}</bdi></span>
            ))}
            <Button type="button" variant="ghost" onClick={clearConstraints}>پاک‌کردن همهٔ فیلترها</Button>
          </section>
        )}
        {manager && checked.length > 0 && (
          <div className="ticket-bulk-bar">
            <span>
              {checked.length.toLocaleString("fa-IR")} تیکت انتخاب شده
            </span>
            {(!canBulk("IN_PROGRESS") || !canBulk("RESOLVED")) && <span>وضعیت فعلی یا ثبت‌کننده بودن شما بعضی فرمان‌های گروهی را محدود می‌کند.</span>}
            <Button type="button" disabled={!canBulk("IN_PROGRESS")} onClick={() => setPendingBulk("IN_PROGRESS")}>
              شروع رسیدگی
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!canBulk("RESOLVED")}
              onClick={() => setPendingBulk("RESOLVED")}
            >
              حل‌شده
            </Button>
          </div>
        )}
        <div className="ticket-history-list" aria-busy={loading}>
          {loading && (
            <>
              <div className="ticket-row-skeleton" />
              <div className="ticket-row-skeleton" />
              <div className="ticket-row-skeleton" />
            </>
          )}
          {!loading &&
            queue?.items.map((ticket) => (
              <article className="history-ticket-row" key={ticket.id}>
                {manager && (
                  <input
                    type="checkbox"
                    aria-label={`انتخاب تیکت ${ticket.ticket_number}`}
                    checked={checked.includes(ticket.id)}
                    onChange={(event) =>
                      setChecked(
                        event.target.checked
                          ? [...checked, ticket.id]
                          : checked.filter((id) => id !== ticket.id),
                      )
                    }
                  />
                )}
                <button type="button" onClick={() => openTicket(ticket)}>
                  <div className="history-ticket-title">
                    <span className="ticket-number">
                      #{ticket.ticket_number}
                    </span>
                    <strong>{ticket.title}</strong>
                    {ticket.monitoring_origin&&<span className="platform-ticket-source">گزارش پایش J-Assist</span>}
                    {ticket.incident_summary ? <IncidentSummary summary={ticket.incident_summary}/> :
                      ticket.monitoring_origin && <span className="incident-summary" data-testid="incident-unavailable">
                        زمان ثبت تیکت <bdi>{new Date(ticket.created_at).toLocaleString("fa-IR")}</bdi>
                        <span>جزئیات پایش در دسترس نیست. وضعیت فنی نامشخص است.</span>
                      </span>}
                  </div>
                  <div className="history-ticket-meta">
                    <span
                      className={`status-badge ${ticket.status.toLowerCase()}`}
                    >
                      {statusLabels[ticket.status] ?? "نامشخص"}
                    </span>
                    <span
                      className={`priority-badge ${ticket.priority.toLowerCase()}`}
                    >
                      {priorityLabels[ticket.priority] ?? "نامشخص"}
                    </span>
                    {ticket.assignee_display_name && (
                      <span>{ticket.assignee_display_name}</span>
                    )}
                    <time>
                      آخرین فعالیت:{" "}
                      {new Date(
                        ticket.last_activity_at ?? ticket.created_at,
                      ).toLocaleString("fa-IR")}
                    </time>
                  </div>
                </button>
              </article>
            ))}
          {!loading && queue && !list.failure && !queue.items.length && (
            <EmptyState
              title="تیکتی پیدا نشد"
              body="فیلترها را تغییر دهید یا یک درخواست جدید ثبت کنید."
              action={
                !staff ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setComposerOpen(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    ثبت درخواست جدید
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
        {queue && queue.total > queue.pageSize && (
          <div className="ticket-pagination">
            <Button
              type="button"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              صفحه قبل
            </Button>
            <span>
              صفحه {page.toLocaleString("fa-IR")} از{" "}
              {Math.ceil(queue.total / queue.pageSize).toLocaleString("fa-IR")}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={page >= Math.ceil(queue.total / queue.pageSize)}
              onClick={() => setPage(page + 1)}
            >
              صفحه بعد
            </Button>
          </div>
        )}
      </section>
      <ConfirmDialog
        open={Boolean(pendingBulk)}
        title="تغییر وضعیت گروهی"
        body={`وضعیت ${checked.length.toLocaleString("fa-IR")} تیکت انتخابی تغییر کند؟ این تغییر در تاریخچه هر تیکت ثبت می‌شود.`}
        confirmLabel="تأیید تغییر"
        onConfirm={() => void bulk()}
        onClose={() => setPendingBulk("")}
      />
    </section>
  );
}

export function IncidentSummary({summary:s}:{summary:NonNullable<Ticket['incident_summary']>}) {
  const expiry=Date.parse(s.fresh_until || '');
  const [,tick]=useState(0);
  useEffect(()=>{
    if(!Number.isFinite(expiry) || expiry<=Date.now())return;
    const timer=setTimeout(()=>tick(x=>x+1),expiry-Date.now()+1);
    return ()=>clearTimeout(timer);
  },[expiry]);
  const stamp=s.occurred_at || s.observed_at;
  const fresh=s.status && expiry>Date.now() && Date.parse(s.observed_at || '')<=Date.now();
  return <span className="incident-summary" data-testid="incident-summary">
    <bdi>{s.service || 'سرویس تحت پایش'}</bdi> · <bdi>{s.site}</bdi> · پیام {s.sequence}
    <span>{s.occurred_at?'زمان رخداد':'زمان مشاهده'} {stamp ? new Date(stamp).toLocaleString('fa-IR'):'نامشخص'} · وضعیت فنی {fresh && s.status ? {up:'بازگشت سرویس',down:'قطعی',degraded:'اختلال'}[s.status] : 'نامشخص، شاهد تازه نداریم'}</span>
  </span>;
}
