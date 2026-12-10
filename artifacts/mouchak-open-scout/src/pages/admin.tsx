import { useEffect, useMemo, useRef, useState, type ReactNode, type FormEvent } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown, ArrowUp, Archive, BookOpen, Camera, CheckCircle2, Compass, Eye, EyeOff, FileText, GalleryHorizontal, ImagePlus, Inbox,
  KeyRound, LayoutDashboard, Loader2, LogOut, Mail, Medal, Megaphone, Newspaper, Pencil, Plus, RotateCw, Search, Settings2, ShieldAlert, Trash2, Trophy,
  Upload, Users, X,
} from "lucide-react";
import {
  getGetAdminSiteQueryKey, getGetAdminSummaryQueryKey, getGetInboxQueryKey, getGetSiteQueryKey,
  getGetAdminSessionQueryKey, useGetAdminSession, useCompleteUpload, useCreateRecord, useDeleteRecord, useGetAdminSite, useGetAdminSummary, useGetInbox,
  useRequestUploadUrl, useRetryInboxEmail, useUpdateInboxEntry, useUpdateRecord, useUpdateSettings, useReorderRecords,
  type ContentRecord, type InboxEntry, type LocalizedText, type MediaItem, type RecordInput, type RecordKind, type SiteSettings,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { errorText, firstImage, useSeo, ABOUT_CATS, ACTIVITY_CATS, SECTION_CATS } from "@/lib/content";
import { Emblem, Topo } from "@/components/site";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { changeAdminCode, getAdminToken, requestAdminCodeSession, setAdminToken } from "@/lib/admin-session";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const inp = "w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none transition focus:border-scout focus:ring-4 focus:ring-scout/15";
const emptyText = (): LocalizedText => ({ en: "", bn: "" });
const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const MAX = 10 * 1024 * 1024;

type Tab = "overview" | "section-cards" | RecordKind | "inbox" | "settings" | "admin-code";
const KINDS: { kind: RecordKind; label: string; icon: typeof Users }[] = [
  { kind: "about", label: "About", icon: BookOpen },
  { kind: "leadership", label: "Leadership", icon: Users },
  { kind: "cub", label: "Cub Scout", icon: Compass },
  { kind: "scout", label: "Scout", icon: Compass },
  { kind: "rover", label: "Rover Scout", icon: Compass },
  { kind: "activities", label: "Activities", icon: Trophy },
  { kind: "gallery", label: "Gallery", icon: GalleryHorizontal },
  { kind: "awards", label: "Awards", icon: Medal },
  { kind: "notices", label: "Notices", icon: Megaphone },
  { kind: "news", label: "Scout News", icon: Newspaper },
  { kind: "learning", label: "Learning", icon: FileText },
];
const CAT_OPTIONS: Partial<Record<RecordKind, string[]>> = {
  about: ABOUT_CATS.map((c) => c.value),
  activities: ACTIVITY_CATS.map((c) => c.value),
  cub: [...SECTION_CATS.map((c) => c.value), "cover"],
  scout: [...SECTION_CATS.map((c) => c.value), "cover"],
  rover: [...SECTION_CATS.map((c) => c.value), "cover"],
};

function useInvalidate() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: getGetSiteQueryKey() }),
    qc.invalidateQueries({ queryKey: getGetAdminSiteQueryKey() }),
    qc.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() }),
  ]);
}

function toInput(r: ContentRecord): RecordInput {
  const { id: _id, createdAt: _c, ...rest } = r;
  return rest;
}

/* ---------- Upload ---------- */
function useImageUpload() {
  const req = useRequestUploadUrl();
  const done = useCompleteUpload();
  const reqRef = useRef(req.mutateAsync); reqRef.current = req.mutateAsync;
  const doneRef = useRef(done.mutateAsync); doneRef.current = done.mutateAsync;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File): Promise<string | null> {
    setError("");
    if (!(ACCEPT as readonly string[]).includes(file.type)) { setError("Use a JPG, PNG, WebP or GIF image."); return null; }
    if (file.size > MAX) { setError("Image must be 10 MB or smaller."); return null; }
    setBusy(true);
    try {
      let target;
      try {
        target = await reqRef.current({ data: { name: file.name.slice(0, 255), size: file.size, contentType: file.type as (typeof ACCEPT)[number] } });
      } catch (e) {
        const status = (e as { status?: number }).status;
        throw new Error(status === 503 ? "Image storage is not available yet (503). Your current image was kept." : errorText(e) || "Upload could not be started.");
      }
      const put = await fetch(target.uploadURL, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) throw new Error(`Storage rejected the file (HTTP ${put.status}).`);
      const stored = await doneRef.current({ data: { objectPath: target.objectPath } });
      if (!stored.url || stored.url.startsWith("blob:") || stored.url.startsWith("data:")) throw new Error("Storage did not return a stable image URL.");
      return stored.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { upload, busy, error, setError };
}

/* ---------- Small UI ---------- */
function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{children}</span>
      {hint && <span className="text-[11px] text-muted-foreground/70">{hint}</span>}
    </span>
  );
}
function BiField({ label, value, onChange, multiline, rows = 3, testId }: { label: string; value?: LocalizedText; onChange: (v: LocalizedText) => void; multiline?: boolean; rows?: number; testId: string }) {
  const v = value || emptyText();
  return (
    <div>
      <Label>{label}</Label>
      <div className="grid gap-2 md:grid-cols-2">
        {(["en", "bn"] as const).map((l) => (
          <div key={l} className="relative">
            <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-muted px-1.5 font-mono text-[9px] font-bold uppercase text-muted-foreground">{l === "en" ? "EN" : "বাং"}</span>
            {multiline ? (
              <textarea className={cn(inp, "pr-12")} rows={rows} lang={l} value={v[l]} onChange={(e) => onChange({ ...v, [l]: e.target.value })} data-testid={`${testId}-${l}`} />
            ) : (
              <input className={cn(inp, "pr-12")} lang={l} value={v[l]} onChange={(e) => onChange({ ...v, [l]: e.target.value })} data-testid={`${testId}-${l}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
function Btn({ children, variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "yellow" | "ghost" | "danger" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" && "bg-forest text-signal hover:-translate-y-0.5 dark:bg-scout dark:text-paper",
        variant === "yellow" && "bg-signal text-forest hover:-translate-y-0.5",
        variant === "ghost" && "border hover:border-scout hover:text-scout",
        variant === "danger" && "border border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}
function Panel({ title, description, actions, children, className }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 md:p-6", className)}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="font-display text-lg font-bold">{title}</h3>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
function StorageNotice({ ready }: { ready?: boolean }) {
  if (ready !== false) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-signal bg-signal/10 p-4 text-sm" data-testid="status-storage">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-scout" />
      <p><span className="font-semibold">Image storage is not ready.</span> Uploads will be refused with a clear error until the storage service is provisioned. Existing images stay unchanged.</p>
    </div>
  );
}

/* ---------- Media editor ---------- */
function MediaEditor({ media, onChange }: { media: MediaItem[]; onChange: (m: MediaItem[]) => void }) {
  const up = useImageUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [type, setType] = useState<MediaItem["type"]>("video");
  const update = (i: number, patch: Partial<MediaItem>) => onChange(media.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= media.length) return;
    const n = [...media];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className="space-y-3">
      <Label hint="First image is the cover">Media</Label>
      {media.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No media yet.</p>}
      {media.map((m, i) => (
        <div key={m.url + i} className="grid gap-3 rounded-xl border p-3 md:grid-cols-[96px_1fr]" data-testid={`media-row-${i}`}>
          <div className="relative h-24 w-24 overflow-hidden rounded-lg bg-forest">
            {m.type === "image" ? <img src={m.url} alt="" className="h-full w-full object-cover" /> : (
              <span className="flex h-full items-center justify-center font-mono text-xs uppercase text-signal">{m.type}</span>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">{m.url}</span>
              <button type="button" onClick={() => move(i, -1)} className="rounded-full border p-1.5" aria-label="Move up" data-testid={`button-media-up-${i}`}><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => move(i, 1)} className="rounded-full border p-1.5" aria-label="Move down" data-testid={`button-media-down-${i}`}><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(media.filter((_, j) => j !== i))} className="rounded-full border border-destructive/40 p-1.5 text-destructive" aria-label="Remove" data-testid={`button-media-remove-${i}`}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
            <BiField label="Title" value={m.title} onChange={(v) => update(i, { title: v })} testId={`input-media-title-${i}`} />
            <BiField label="Description" value={m.description} onChange={(v) => update(i, { description: v })} testId={`input-media-desc-${i}`} />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3">
        <input ref={fileRef} type="file" accept={ACCEPT.join(",")} className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const u = await up.upload(f);
          if (u) onChange([...media, { url: u, type: "image", title: emptyText(), description: emptyText() }]);
        }} data-testid="input-media-file" />
        <Btn type="button" variant="yellow" disabled={up.busy} onClick={() => fileRef.current?.click()} data-testid="button-media-upload">
          {up.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Upload image
        </Btn>
        <span className="text-xs text-muted-foreground">or link</span>
        <select className={cn(inp, "w-auto")} value={type} onChange={(e) => setType(e.target.value as MediaItem["type"])} data-testid="select-media-type">
          <option value="video">Video / YouTube</option><option value="pdf">PDF</option><option value="image">Image</option>
        </select>
        <input className={cn(inp, "min-w-[200px] flex-1")} placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} data-testid="input-media-url" />
        <Btn type="button" variant="ghost" disabled={!/^(https?:\/\/|\/)/.test(url.trim())} onClick={() => { onChange([...media, { url: url.trim(), type, title: emptyText(), description: emptyText() }]); setUrl(""); }} data-testid="button-media-add-link">
          <Plus className="h-4 w-4" />Add
        </Btn>
      </div>
      {up.error && <p className="text-sm text-destructive" data-testid="status-upload-error">{up.error}</p>}
    </div>
  );
}

/* ---------- Record editor ---------- */
function blank(kind: RecordKind, order: number): RecordInput {
  return { kind, title: emptyText(), description: emptyText(), subtitle: emptyText(), details: emptyText(), category: "", published: true, sortOrder: order, media: [] };
}

function RecordEditor({ open, onClose, kind, record, nextOrder }: { open: boolean; onClose: () => void; kind: RecordKind; record?: ContentRecord; nextOrder: number }) {
  const { toast } = useToast();
  const invalidate = useInvalidate();
  const create = useCreateRecord();
  const update = useUpdateRecord();
  const [v, setV] = useState<RecordInput>(() => (record ? toInput(record) : blank(kind, nextOrder)));
  useEffect(() => { if (open) setV(record ? toInput(record) : blank(kind, nextOrder)); }, [open, record, kind, nextOrder]);
  const set = <K extends keyof RecordInput>(k: K, val: RecordInput[K]) => setV((o) => ({ ...o, [k]: val }));
  const pending = create.isPending || update.isPending;
  const err = create.error || update.error;
  const save = () => {
    const clean = (s?: string) => (s && s.trim() ? s.trim() : undefined);
    const data: RecordInput = {
      ...v,
      category: clean(v.category),
      slug: clean(v.slug),
      date: clean(v.date),
      location: clean(v.location),
      tenure: clean(v.tenure),
      ageRange: clean(v.ageRange),
      sourceUrl: clean(v.sourceUrl),
      sortOrder: Number(v.sortOrder) || 0,
    };
    const done = () => { invalidate(); toast({ title: "Saved", description: data.title.en || "Record saved." }); onClose(); };
    if (record) update.mutate({ id: record.id, data }, { onSuccess: done });
    else create.mutate({ data }, { onSuccess: done });
  };
  const cats = CAT_OPTIONS[kind];
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">{record ? "Edit record" : "New record"} <span className="font-mono text-xs uppercase text-muted-foreground">{kind}</span></DialogTitle></DialogHeader>
        <div className="space-y-5">
          <BiField label="Title" value={v.title} onChange={(x) => set("title", x)} testId="input-title" />
          <BiField label="Subtitle / role" value={v.subtitle} onChange={(x) => set("subtitle", x)} testId="input-subtitle" />
          <BiField label="Description" value={v.description} onChange={(x) => set("description", x)} multiline testId="input-description" />
          <BiField label="Details" value={v.details} onChange={(x) => set("details", x)} multiline rows={6} testId="input-details" />
          <div className="grid gap-4 md:grid-cols-3">
            <label><Label>Category</Label>
              <input className={inp} list={`cats-${kind}`} value={v.category || ""} onChange={(e) => set("category", e.target.value)} data-testid="input-category" />
              {cats && <datalist id={`cats-${kind}`}>{cats.map((c) => <option key={c} value={c} />)}</datalist>}
            </label>
            <label><Label>Date</Label><input type="date" className={inp} value={(v.date || "").slice(0, 10)} onChange={(e) => set("date", e.target.value)} data-testid="input-date" /></label>
            <label><Label>Location</Label><input className={inp} value={v.location || ""} onChange={(e) => set("location", e.target.value)} data-testid="input-location" /></label>
            <label><Label>Tenure</Label><input className={inp} value={v.tenure || ""} onChange={(e) => set("tenure", e.target.value)} data-testid="input-tenure" /></label>
            <label><Label>Age range</Label><input className={inp} value={v.ageRange || ""} onChange={(e) => set("ageRange", e.target.value)} data-testid="input-age-range" /></label>
            <label><Label>Sort order</Label><input type="number" className={inp} value={v.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} data-testid="input-sort-order" /></label>
          </div>
          {(kind === "news" || Boolean(v.sourceUrl)) && (
            <label className="block">
              <Label hint="Official article or notice URL">Source link</Label>
              <input
                type="url"
                className={inp}
                placeholder="https://scouts.gov.bd/..."
                value={v.sourceUrl || ""}
                onChange={(e) => set("sourceUrl", e.target.value)}
                data-testid="input-source-url"
              />
            </label>
          )}
          <label className="flex items-center gap-3 rounded-xl border p-3">
            <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} className="h-4 w-4 accent-[#087a43]" data-testid="checkbox-published" />
            <span className="text-sm font-semibold">{v.published ? "Published - visible on the website" : "Draft - hidden from visitors"}</span>
          </label>
          <MediaEditor media={v.media} onChange={(m) => set("media", m)} />
          {err && <p className="text-sm text-destructive" data-testid="status-save-error">{errorText(err)}</p>}
          <div className="flex justify-end gap-2 border-t pt-4">
            <Btn variant="ghost" type="button" onClick={onClose} data-testid="button-cancel">Cancel</Btn>
            <Btn type="button" onClick={save} disabled={pending || (!v.title.en.trim() && !v.title.bn.trim())} data-testid="button-save-record">
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}Save
            </Btn>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Records panel ---------- */
function RecordsPanel({ kind, label, records }: { kind: RecordKind; label: string; records: ContentRecord[] }) {
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const del = useDeleteRecord();
  const upd = useUpdateRecord();
  const reorder = useReorderRecords();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const [edit, setEdit] = useState<{ open: boolean; rec?: ContentRecord }>({ open: false });
  const [confirm, setConfirm] = useState<ContentRecord | null>(null);
  const ordered = records.filter((r) => r.kind === kind)
    .sort((a, b) => a.sortOrder - b.sortOrder || (b.createdAt || "").localeCompare(a.createdAt || "") || a.id.localeCompare(b.id));
  const list = ordered
    .filter((r) => (status === "all" ? true : status === "published" ? r.published : !r.published))
    .filter((r) => !q || `${r.title.en} ${r.title.bn} ${r.subtitle.en} ${r.category || ""}`.toLowerCase().includes(q.toLowerCase()))
    ;
  const move = (index: number, direction: -1 | 1) => {
    const item = list[index], neighbor = list[index + direction];
    if (!item || !neighbor || reorder.isPending) return;
    const recordIds = ordered.map((r) => r.id);
    const from = recordIds.indexOf(item.id), to = recordIds.indexOf(neighbor.id);
    [recordIds[from], recordIds[to]] = [recordIds[to]!, recordIds[from]!];
    reorder.mutate({ data: { kind, recordIds } }, {
      onSuccess: (data) => {
        qc.setQueryData(getGetAdminSiteQueryKey(), data);
        invalidate();
        toast({ title: "Order saved" });
      },
      onError: (e) => {
        toast({ title: "Could not save order", description: errorText(e), variant: "destructive" });
        invalidate();
      },
    });
  };
  const nextOrder = Math.max(0, ...records.filter((r) => r.kind === kind).map((r) => r.sortOrder)) + 1;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-scout dark:text-signal">Content</p>
          <h2 className="font-display text-3xl font-extrabold">{label}</h2>
        </div>
        <Btn variant="yellow" onClick={() => setEdit({ open: true })} data-testid="button-new-record"><Plus className="h-4 w-4" />New record</Btn>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className={cn(inp, "pl-9")} placeholder="Search records" value={q} onChange={(e) => setQ(e.target.value)} data-testid="input-search-records" />
        </div>
        {(["all", "published", "draft"] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold capitalize", status === s ? "border-forest bg-forest text-signal" : "hover:border-scout")} data-testid={`button-status-${s}`}>{s}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No records match. Create the first one with New record.</div>
      ) : (
        <div className="divide-y overflow-hidden rounded-2xl border bg-card">
          {list.map((r, index) => {
            const img = firstImage(r);
            return (
              <div key={r.id} className="flex items-center gap-4 p-3 md:p-4" data-testid={`row-record-${r.id}`}>
                <div className="flex shrink-0 flex-col gap-1" role="group" aria-label={`Reorder ${r.title.en || r.title.bn}`}>
                  <button type="button" title="Move up" aria-label={`Move ${r.title.en || r.title.bn} up`} disabled={index === 0 || reorder.isPending} onClick={() => move(index, -1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-scout/40 bg-scout/10 text-scout hover:bg-scout/20 disabled:cursor-not-allowed disabled:opacity-35 dark:text-signal" data-testid={`button-record-up-${r.id}`}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" title="Move down" aria-label={`Move ${r.title.en || r.title.bn} down`} disabled={index === list.length - 1 || reorder.isPending} onClick={() => move(index, 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-scout/40 bg-scout/10 text-scout hover:bg-scout/20 disabled:cursor-not-allowed disabled:opacity-35 dark:text-signal" data-testid={`button-record-down-${r.id}`}><ArrowDown className="h-4 w-4" /></button>
                </div>
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-forest">
                  {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center font-display font-bold text-signal">{(r.title.en || r.title.bn).slice(0, 2).toUpperCase()}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.title.en || r.title.bn}</p>
                  <p className="truncate text-xs text-muted-foreground">{[r.subtitle.en, r.category, r.date?.slice(0, 10), `#${r.sortOrder}`, `${r.media.length} media`].filter(Boolean).join(" · ")}</p>
                </div>
                <span className={cn("hidden rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase sm:inline", r.published ? "bg-scout/15 text-scout dark:text-signal" : "bg-muted text-muted-foreground")}>{r.published ? "live" : "draft"}</span>
                <button title={r.published ? "Unpublish" : "Publish"} disabled={upd.isPending} onClick={() => upd.mutate({ id: r.id, data: { ...toInput(r), published: !r.published } }, { onSuccess: () => { invalidate(); toast({ title: r.published ? "Moved to draft" : "Published" }); } })} className="rounded-full border p-2 hover:border-scout" data-testid={`button-toggle-${r.id}`}>
                  {r.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button title="Edit" onClick={() => setEdit({ open: true, rec: r })} className="rounded-full border p-2 hover:border-scout" data-testid={`button-edit-${r.id}`}><Pencil className="h-4 w-4" /></button>
                <button title="Delete" onClick={() => setConfirm(r)} className="rounded-full border border-destructive/30 p-2 text-destructive" data-testid={`button-delete-${r.id}`}><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}
      <RecordEditor open={edit.open} record={edit.rec} kind={kind} nextOrder={nextOrder} onClose={() => setEdit({ open: false })} />
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>"{confirm?.title.en || confirm?.title.bn}" will be removed from the website permanently.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => confirm && del.mutate({ id: confirm.id }, { onSuccess: () => { invalidate(); toast({ title: "Deleted" }); setConfirm(null); }, onError: (e) => toast({ title: "Delete failed", description: errorText(e), variant: "destructive" }) })} data-testid="button-confirm-delete">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------- Scout Section Cards ---------- */
function SectionCardEditor({ rec }: { rec: ContentRecord }) {
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const update = useUpdateRecord();
  const up = useImageUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(rec.title);
  const [subtitle, setSubtitle] = useState(rec.subtitle);
  const [preview, setPreview] = useState<string | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  useEffect(() => { setTitle(rec.title); setSubtitle(rec.subtitle); }, [rec.id, rec.title, rec.subtitle]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const current = firstImage(rec);
  const shown = pendingUrl || preview || current;
  const saveWith = (media: MediaItem[], msg: string) =>
    update.mutate({ id: rec.id, data: { ...toInput(rec), title, subtitle, media } }, {
      onSuccess: () => { invalidate(); setPendingUrl(null); setPreview(null); toast({ title: msg }); },
      onError: (e) => toast({ title: "Save failed", description: errorText(e), variant: "destructive" }),
    });
  const onFile = async (f: File) => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(f));
    const url = await up.upload(f);
    if (url) setPendingUrl(url);
    else setPreview(null);
  };
  const others = rec.media.filter((m) => m.type !== "image" || m.url !== current);
  const save = () => {
    const media = pendingUrl ? [{ url: pendingUrl, type: "image" as const, title, description: emptyText() }, ...others] : rec.media;
    saveWith(media, "Section card saved");
  };
  return (
    <div className="overflow-hidden rounded-2xl border bg-card" data-testid={`card-section-editor-${rec.slug}`}>
      <div className="relative aspect-[4/3] bg-forest">
        {shown ? <img src={shown} alt="" className="h-full w-full object-cover" data-testid={`img-section-preview-${rec.slug}`} /> : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-paper/60"><Camera className="h-8 w-8" /><span className="text-sm">No image - default card style</span></div>
        )}
        {up.busy && <div className="absolute inset-0 flex items-center justify-center bg-forest/70 text-signal"><Loader2 className="h-8 w-8 animate-spin" /></div>}
        {pendingUrl && <span className="absolute left-3 top-3 rounded-full bg-signal px-3 py-1 font-mono text-[10px] font-bold uppercase text-forest">Uploaded - not saved</span>}
        <span className="absolute right-3 top-3 rounded-full bg-forest/80 px3 px-3 py-1 font-mono text-[10px] uppercase text-signal">/sections/{rec.slug}</span>
      </div>
      <div className="space-y-4 p-5">
        <BiField label="Card title" value={title} onChange={setTitle} testId={`input-section-title-${rec.slug}`} />
        <BiField label="Motto (subtitle)" value={subtitle} onChange={setSubtitle} testId={`input-section-motto-${rec.slug}`} />
        <input ref={fileRef} type="file" accept={ACCEPT.join(",")} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} data-testid={`input-section-file-${rec.slug}`} />
        {up.error && <p className="text-sm text-destructive" data-testid={`status-section-error-${rec.slug}`}>{up.error}</p>}
        {update.isError && <p className="text-sm text-destructive">{errorText(update.error)}</p>}
        <div className="flex flex-wrap gap-2">
          <Btn variant="yellow" type="button" disabled={up.busy} onClick={() => fileRef.current?.click()} data-testid={`button-section-upload-${rec.slug}`}>
            <ImagePlus className="h-4 w-4" />{current ? "Replace image" : "Upload image"}
          </Btn>
          {current && !pendingUrl && (
            <Btn variant="danger" type="button" disabled={update.isPending} onClick={() => saveWith(others, "Image removed")} data-testid={`button-section-remove-${rec.slug}`}><Trash2 className="h-4 w-4" />Remove</Btn>
          )}
          {pendingUrl && <Btn variant="ghost" type="button" onClick={() => { setPendingUrl(null); setPreview(null); }} data-testid={`button-section-discard-${rec.slug}`}><X className="h-4 w-4" />Discard</Btn>}
          <Btn type="button" className="ml-auto" disabled={update.isPending || up.busy} onClick={save} data-testid={`button-section-save-${rec.slug}`}>
            {update.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Save card
          </Btn>
        </div>
      </div>
    </div>
  );
}

function SectionCardsPanel({ records, storageReady }: { records: ContentRecord[]; storageReady?: boolean }) {
  const cards = ["cub", "scout", "rover"].map((s) => records.find((r) => r.kind === "sections" && r.slug === s));
  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-scout dark:text-signal">Home and /sections</p>
        <h2 className="font-display text-3xl font-extrabold">Scout Section Cards</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">These three cards appear on the home page and the Scout Sections page. The first image also becomes the cover on each section page. JPG, PNG, WebP or GIF up to 10 MB.</p>
      </div>
      <StorageNotice ready={storageReady} />
      <div className="grid gap-5 lg:grid-cols-3">
        {cards.map((c, i) => c ? <SectionCardEditor key={c.id} rec={c} /> : (
          <div key={i} className="rounded-2xl border border-dashed p-8 text-sm text-muted-foreground">Section card record "{["cub", "scout", "rover"][i]}" is missing on the server.</div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Inbox ---------- */
const EMAIL_STYLE: Record<string, string> = {
  sent: "bg-scout/15 text-scout dark:text-signal", failed: "bg-destructive/15 text-destructive", pending: "bg-muted text-muted-foreground",
  sending: "bg-muted text-muted-foreground", uncertain: "bg-signal/30 text-forest dark:text-signal",
};
const EMAIL_HELP: Record<string, string> = {
  pending: "Not sent yet. You can retry now.",
  sending: "Sending is in progress. Wait for it to finish.",
  sent: "Delivered to the group's destination mailbox.",
  failed: "Sending failed. The submission is saved; you can retry.",
  uncertain: "Delivery outcome unknown.",
};
function InboxPanel() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const inbox = useGetInbox({ query: { queryKey: getGetInboxQueryKey(), refetchInterval: 30000 } });
  const upd = useUpdateInboxEntry();
  const retry = useRetryInboxEmail();
  const [type, setType] = useState<"join" | "contact">("join");
  const [view, setView] = useState<"active" | "archived">("active");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: getGetInboxQueryKey() }); qc.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() }); };
  const all = inbox.data || [];
  const list = all
    .filter((e) => e.type === type)
    .filter((e) => (view === "archived" ? e.status === "archived" : e.status !== "archived"))
    .filter((e) => !q || `${e.name} ${e.email} ${e.phone} ${e.subject || ""} ${e.message}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const cur = all.find((e) => e.id === sel);
  const setStatus = (e: InboxEntry, status: InboxEntry["status"]) => upd.mutate({ id: e.id, data: { status } }, { onSuccess: refresh, onError: (x) => toast({ title: "Update failed", description: errorText(x), variant: "destructive" }) });
  const open = (e: InboxEntry) => { setSel(e.id); if (e.status === "unread") setStatus(e, "read"); };
  const count = (t: string) => all.filter((e) => e.type === t && e.status === "unread").length;
  return (
    <div className="space-y-5">
      <div><p className="font-mono text-[11px] uppercase tracking-[0.3em] text-scout dark:text-signal">Submissions</p><h2 className="font-display text-3xl font-extrabold">Inbox</h2></div>
      <div className="flex flex-wrap gap-2">
        {(["join", "contact"] as const).map((t) => (
          <button key={t} onClick={() => { setType(t); setSel(null); }} className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold", type === t ? "border-forest bg-forest text-signal" : "hover:border-scout")} data-testid={`tab-inbox-${t}`}>
            {t === "join" ? "Join applications" : "Contact messages"}
            {count(t) > 0 && <span className="rounded-full bg-signal px-2 text-xs text-forest">{count(t)}</span>}
          </button>
        ))}
        <button onClick={() => setView(view === "active" ? "archived" : "active")} className="rounded-full border px-4 py-2 text-sm font-semibold hover:border-scout" data-testid="button-toggle-archived">{view === "active" ? "Show archived" : "Show active"}</button>
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className={cn(inp, "pl-9")} placeholder="Search name, email, message" value={q} onChange={(e) => setQ(e.target.value)} data-testid="input-search-inbox" />
        </div>
      </div>
      {inbox.isLoading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}</div>
      ) : inbox.isError ? (
        <div className="rounded-2xl border border-destructive/30 p-6 text-sm">Could not load the inbox. {errorText(inbox.error)} <Btn variant="ghost" className="ml-2" onClick={() => inbox.refetch()}>Retry</Btn></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
          <div className="max-h-[70vh] divide-y overflow-y-auto rounded-2xl border bg-card">
            {list.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Nothing here yet.</p>}
            {list.map((e) => (
              <button key={e.id} onClick={() => open(e)} className={cn("block w-full p-4 text-left transition hover:bg-muted/60", sel === e.id && "bg-muted")} data-testid={`row-inbox-${e.id}`}>
                <div className="flex items-center gap-2">
                  {e.status === "unread" && <span className="h-2 w-2 shrink-0 rounded-full bg-scout dark:bg-signal" />}
                  <span className={cn("truncate", e.status === "unread" ? "font-bold" : "font-medium")}>{e.name}</span>
                  <span className={cn("ml-auto shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase", EMAIL_STYLE[e.emailStatus])}>{e.emailStatus}</span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{e.type === "join" ? `${e.section || ""} · age ${e.age ?? "-"}` : e.subject} · {new Date(e.createdAt).toLocaleString()}</p>
              </button>
            ))}
          </div>
          <div className="rounded-2xl border bg-card p-6">
            {!cur ? <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 text-muted-foreground"><Inbox className="h-8 w-8" />Select a submission to read it.</div> : (
              <div className="space-y-5" data-testid="panel-inbox-detail">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-bold">{cur.name}</h3>
                    <p className="text-sm text-muted-foreground">{new Date(cur.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Btn variant="ghost" onClick={() => setStatus(cur, cur.status === "unread" ? "read" : "unread")} data-testid="button-mark-read">{cur.status === "unread" ? "Mark read" : "Mark unread"}</Btn>
                    <Btn variant="ghost" onClick={() => setStatus(cur, cur.status === "archived" ? "read" : "archived")} data-testid="button-archive"><Archive className="h-4 w-4" />{cur.status === "archived" ? "Restore" : "Archive"}</Btn>
                  </div>
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {([["Email", cur.email ? <a className="underline" href={`mailto:${cur.email}`}>{cur.email}</a> : "-"], ["Phone", cur.phone ? <a className="underline" href={`tel:${cur.phone}`}>{cur.phone}</a> : "-"],
                    ...(cur.type === "join" ? [["Section", cur.section], ["Age", cur.age], ["Address", cur.address]] : [["Subject", cur.subject]])] as [string, ReactNode][]).map(([k, val]) => (
                    <div key={k} className="rounded-xl bg-muted/50 p-3"><dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{k}</dt><dd className="mt-1 break-words font-medium capitalize-first">{val || "-"}</dd></div>
                  ))}
                </dl>
                <div><Label>Message</Label><p className="whitespace-pre-line rounded-xl border p-4 text-sm leading-relaxed">{cur.message || "-"}</p></div>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
                  <Mail className="h-4 w-4" /><span className="text-sm">Email notification:</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase", EMAIL_STYLE[cur.emailStatus])} data-testid="status-email-delivery">{cur.emailStatus}</span>
                  <Btn variant="primary" className="ml-auto" disabled={retry.isPending || !(cur.emailStatus === "failed" || cur.emailStatus === "pending")} title={cur.emailStatus === "failed" || cur.emailStatus === "pending" ? "Send the notification again" : "Retry is only available for failed or pending emails"} onClick={() => retry.mutate({ id: cur.id }, { onSuccess: () => { refresh(); toast({ title: "Retry requested" }); }, onError: (x) => toast({ title: "Retry failed", description: errorText(x), variant: "destructive" }) })} data-testid="button-retry-email">
                      {retry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}Retry email
                  </Btn>
                  <p className="w-full text-xs text-muted-foreground" data-testid="text-email-status-help">{EMAIL_HELP[cur.emailStatus]}</p>
                  {cur.emailStatus === "uncertain" && (
                    <div className="flex w-full items-start gap-2 rounded-lg border border-signal bg-signal/15 p-3 text-sm" data-testid="status-email-uncertain">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-scout" />
                      <p>Gmail did not confirm whether this email was delivered. It may already be in the group's destination mailbox. Check that inbox (and spam) first. Retry is turned off so the group is not sent a duplicate.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Settings ---------- */
function SettingsPanel({ settings }: { settings: SiteSettings }) {
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const save = useUpdateSettings();
  const [s, setS] = useState<SiteSettings>(settings);
  const [json, setJson] = useState("");
  const [jsonErr, setJsonErr] = useState("");
  useEffect(() => { setS(settings); }, [settings]);
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((o) => ({ ...o, [k]: v }));
  const submit = (data: SiteSettings) => save.mutate({ data }, { onSuccess: () => { invalidate(); toast({ title: "Settings saved" }); }, onError: (e) => toast({ title: "Save failed", description: errorText(e), variant: "destructive" }) });
  const moveIn = <T,>(arr: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const n = [...arr]; [n[i], n[j]] = [n[j], n[i]]; return n; };
  const social = Object.entries(s.socialLinks || {});
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="font-mono text-[11px] uppercase tracking-[0.3em] text-scout dark:text-signal">Site</p><h2 className="font-display text-3xl font-extrabold">Settings</h2></div>
        <Btn onClick={() => submit(s)} disabled={save.isPending} data-testid="button-save-settings">{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save settings</Btn>
      </div>
      <Panel title="Identity">
        <div className="space-y-4">
          <BiField label="Group name" value={s.name} onChange={(v) => set("name", v)} testId="input-settings-name" />
          <BiField label="Address" value={s.address} onChange={(v) => set("address", v)} testId="input-settings-address" />
          <div className="grid gap-4 md:grid-cols-3">
            <label><Label>Email</Label><input className={inp} value={s.email} onChange={(e) => set("email", e.target.value)} data-testid="input-settings-email" /></label>
            <label><Label>Logo path</Label><input className={inp} value={s.logo} onChange={(e) => set("logo", e.target.value)} data-testid="input-settings-logo" /></label>
            <label><Label>Default theme</Label>
              <select className={inp} value={s.defaultTheme} onChange={(e) => set("defaultTheme", e.target.value as SiteSettings["defaultTheme"])} data-testid="select-settings-theme"><option value="light">Light</option><option value="dark">Dark</option></select>
            </label>
          </div>
        </div>
      </Panel>
      <Panel title="Hero">
        <div className="space-y-4">
          <BiField label="Hero title" value={s.heroTitle} onChange={(v) => set("heroTitle", v)} testId="input-settings-hero-title" />
          <BiField label="Hero description" value={s.heroDescription} onChange={(v) => set("heroDescription", v)} multiline testId="input-settings-hero-desc" />
          <label><Label hint="Optional image inside the compass">Hero image URL</Label><input className={inp} value={s.heroImage} onChange={(e) => set("heroImage", e.target.value)} data-testid="input-settings-hero-image" /></label>
        </div>
      </Panel>
      <Panel title="Statistics">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {(["activeScouts", "camps", "serviceEvents", "achievements"] as const).map((k) => (
            <label key={k}><Label>{k}</Label><input type="number" min={0} className={inp} value={s.stats[k]} onChange={(e) => set("stats", { ...s.stats, [k]: Math.max(0, Number(e.target.value) || 0) })} data-testid={`input-stat-${k}`} /></label>
          ))}
        </div>
      </Panel>
      <Panel title="Navigation" actions={<Btn variant="ghost" onClick={() => set("navigation", [...s.navigation, { path: "/", label: emptyText() }])} data-testid="button-add-nav"><Plus className="h-4 w-4" />Add link</Btn>}>
        <div className="space-y-2">
          {s.navigation.map((n, i) => (
            <div key={i} className="grid items-center gap-2 md:grid-cols-[140px_1fr_1fr_auto]">
              <input className={inp} value={n.path} onChange={(e) => set("navigation", s.navigation.map((x, j) => (j === i ? { ...x, path: e.target.value } : x)))} data-testid={`input-nav-path-${i}`} />
              <input className={inp} placeholder="English" value={n.label.en} onChange={(e) => set("navigation", s.navigation.map((x, j) => (j === i ? { ...x, label: { ...x.label, en: e.target.value } } : x)))} data-testid={`input-nav-en-${i}`} />
              <input className={inp} placeholder="বাংলা" value={n.label.bn} onChange={(e) => set("navigation", s.navigation.map((x, j) => (j === i ? { ...x, label: { ...x.label, bn: e.target.value } } : x)))} data-testid={`input-nav-bn-${i}`} />
              <div className="flex gap-1">
                <button onClick={() => set("navigation", moveIn(s.navigation, i, -1))} className="rounded-full border p-2" aria-label="Up"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button onClick={() => set("navigation", moveIn(s.navigation, i, 1))} className="rounded-full border p-2" aria-label="Down"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button onClick={() => set("navigation", s.navigation.filter((_, j) => j !== i))} className="rounded-full border p-2 text-destructive" aria-label="Remove" data-testid={`button-remove-nav-${i}`}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Home section order" description="Order of the blocks on the home page.">
        <div className="flex flex-wrap gap-2">
          {s.sectionOrder.map((k, i) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full border py-1 pl-3 pr-1 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{i + 1}</span> {k}
              <button onClick={() => set("sectionOrder", moveIn(s.sectionOrder, i, -1))} className="rounded-full p-1 hover:bg-muted" aria-label="Earlier" data-testid={`button-order-up-${k}`}><ArrowUp className="h-3 w-3 -rotate-90" /></button>
              <button onClick={() => set("sectionOrder", moveIn(s.sectionOrder, i, 1))} className="rounded-full p-1 hover:bg-muted" aria-label="Later" data-testid={`button-order-down-${k}`}><ArrowDown className="h-3 w-3 -rotate-90" /></button>
            </span>
          ))}
        </div>
      </Panel>
      <Panel title="Footer credit and social links">
        <div className="space-y-4">
          <BiField label="Credit label" value={s.creditLabel} onChange={(v) => set("creditLabel", v)} testId="input-credit-label" />
          <div className="grid gap-4 md:grid-cols-3">
            <label><Label>Credit name</Label><input className={inp} value={s.creditName} onChange={(e) => set("creditName", e.target.value)} data-testid="input-credit-name" /></label>
            <label><Label>Credit link</Label><input className={inp} value={s.creditLink} onChange={(e) => set("creditLink", e.target.value)} data-testid="input-credit-link" /></label>
            <label className="flex items-center gap-3 self-end rounded-xl border p-3"><input type="checkbox" checked={s.showCredit} onChange={(e) => set("showCredit", e.target.checked)} data-testid="checkbox-show-credit" /><span className="text-sm font-semibold">Show credit</span></label>
          </div>
          <div className="space-y-2">
            <Label>Social links</Label>
            {social.map(([k, v], i) => (
              <div key={i} className="grid gap-2 md:grid-cols-[180px_1fr_auto]">
                <input className={inp} value={k} onChange={(e) => { const n = [...social]; n[i] = [e.target.value, v]; set("socialLinks", Object.fromEntries(n)); }} data-testid={`input-social-key-${i}`} />
                <input className={inp} value={v} onChange={(e) => { const n = [...social]; n[i] = [k, e.target.value]; set("socialLinks", Object.fromEntries(n)); }} data-testid={`input-social-url-${i}`} />
                <button onClick={() => set("socialLinks", Object.fromEntries(social.filter((_, j) => j !== i)))} className="rounded-full border p-2 text-destructive" aria-label="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            <Btn variant="ghost" onClick={() => set("socialLinks", { ...s.socialLinks, [`link${social.length + 1}`]: "" })} data-testid="button-add-social"><Plus className="h-4 w-4" />Add social link</Btn>
          </div>
        </div>
      </Panel>
      <Panel title="Advanced JSON" description="Edit the full settings object. Saving validates on the server.">
        <textarea className={cn(inp, "font-mono text-xs")} rows={10} value={json || JSON.stringify(s, null, 2)} onChange={(e) => { setJson(e.target.value); setJsonErr(""); }} data-testid="input-settings-json" />
        {jsonErr && <p className="mt-2 text-sm text-destructive">{jsonErr}</p>}
        <div className="mt-3 flex gap-2">
          <Btn variant="ghost" onClick={() => { setJson(""); setJsonErr(""); }}>Reset</Btn>
          <Btn onClick={() => { try { const p = JSON.parse(json || JSON.stringify(s)) as SiteSettings; setS(p); setJson(""); submit(p); } catch { setJsonErr("This is not valid JSON."); } }} data-testid="button-save-json">Save JSON</Btn>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Overview ---------- */
function Overview({ records, go }: { records: ContentRecord[]; go: (t: Tab) => void }) {
  const summary = useGetAdminSummary({ query: { queryKey: getGetAdminSummaryQueryKey() } });
  const s = summary.data;
  const stat = (label: string, v: number | undefined, tab?: Tab, testId?: string) => (
    <button onClick={() => tab && go(tab)} className="rounded-2xl border bg-card p-5 text-left transition hover:border-scout" data-testid={testId}>
      <p className="font-display text-3xl font-extrabold">{summary.isLoading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-muted" /> : v ?? "-"}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </button>
  );
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-forest p-8 text-paper">
        <Topo className="absolute inset-0 h-full w-full text-scout/40" />
        <div className="relative">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-signal">Overview</p>
          <h2 className="font-display mt-2 text-4xl font-extrabold">Welcome back.</h2>
          <p className="mt-2 max-w-lg text-paper/70">{s ? `${s.records} records in total — ${s.published} published, ${s.records - s.published} drafts.` : "Loading the latest counts."}</p>
        </div>
      </div>
      {summary.isError && <p className="text-sm text-destructive">Summary unavailable: {errorText(summary.error)}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stat("records", s?.records, undefined, "stat-records")}
        {stat("submissions", s?.submissions, "inbox", "stat-submissions")}
        {stat("unread in inbox", s?.unread, "inbox", "stat-unread")}
        {stat("failed emails", s?.failedEmails, "inbox", "stat-failed")}
      </div>
      <div className={cn("rounded-2xl border p-5 text-sm", s?.storageReady ? "border-scout/40" : "border-signal bg-signal/10")} data-testid="status-storage-ready">
        <p className="font-semibold">{s?.storageReady ? "Image storage is ready." : "Image storage is not ready."}</p>
        {!s?.storageReady && <p className="mt-1 text-muted-foreground">Uploads return an explicit error until storage is provisioned. Everything else keeps working.</p>}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {KINDS.map((k) => {
          const list = records.filter((r) => r.kind === k.kind);
          return (
            <button key={k.kind} onClick={() => go(k.kind)} className="group rounded-2xl border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-scout" data-testid={`button-overview-${k.kind}`}>
              <k.icon className="h-4 w-4 text-muted-foreground group-hover:text-scout" />
              <p className="font-display mt-3 text-2xl font-extrabold">{list.length}</p>
              <p className="truncate text-xs text-muted-foreground">{k.label}</p>
              <p className="mt-1 font-mono text-[10px] text-scout dark:text-signal">{list.filter((r) => r.published).length} live</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Shell & gate ---------- */
function GateScreen({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-forest px-5 text-paper">
      <Topo className="absolute inset-0 h-full w-full text-scout/40" />
      <div className="relative w-full max-w-md rounded-[2rem] border border-paper/10 bg-forest-2/90 p-8 text-center backdrop-blur">
        <Emblem className="mx-auto h-20 w-20" />
        {children}
      </div>
    </div>
  );
}

export function AdminPage() {
  useSeo("Admin", "Content management for Mouchak Open Scout Group.");
  const qc = useQueryClient();
  const [token, setToken] = useState(getAdminToken);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const session = useGetAdminSession({
    query: { queryKey: getGetAdminSessionQueryKey(), enabled: !!token, retry: false, staleTime: 0, refetchOnMount: "always", refetchInterval: token ? 60_000 : false },
  });
  const updateSession = (next: string | null) => {
    setAdminToken(next);
    qc.clear();
    setToken(next);
  };
  useEffect(() => {
    if (token && session.data && !session.data.isAdmin) {
      setAdminToken(null);
      qc.clear();
      setToken(null);
    }
  }, [token, session.data, qc]);
  async function enter(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await requestAdminCodeSession(code);
      setCode("");
      updateSession(next);
    } catch (e) {
      setError(errorText(e));
    } finally { setBusy(false); }
  }
  if (token && session.isLoading)
    return <GateScreen><Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-signal" /><p className="mt-3 text-sm text-paper/60">Checking access</p></GateScreen>;
  if (!token || session.isError || !session.data?.isAdmin)
    return (
      <GateScreen>
        <h1 className="font-display mt-6 text-3xl font-extrabold">Admin</h1>
        <form onSubmit={enter} className="mt-7 space-y-4 text-left" data-testid="form-admin-code">
          <label htmlFor="admin-access-code" className="block text-sm font-semibold">Access code</label>
          <input id="admin-access-code" type="password" autoComplete="current-password" required minLength={4} value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} className="w-full rounded-xl border border-paper/20 bg-forest px-4 py-3 text-paper outline-none focus:border-signal focus:ring-2 focus:ring-signal/25" data-testid="input-admin-code" />
          {(error || session.isError) && <p role="alert" className="text-sm text-red-300">{error || "Unable to check access. Please try entering your code again."}</p>}
          <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-signal px-8 font-bold text-forest disabled:opacity-60" data-testid="button-admin-enter">Enter{busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}</button>
        </form>
      </GateScreen>
    );
  return <AdminShell name={session.data.name || "Administrator"} onSignOut={() => updateSession(null)} />;
}

function ChangeAdminCodePanel({ onChanged }: { onChanged: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (next !== confirm) { setError("The new access codes do not match."); return; }
    if (next === current) { setError("Choose a different access code."); return; }
    setBusy(true);
    try {
      await changeAdminCode(current, next);
      setCurrent(""); setNext(""); setConfirm("");
      toast({ title: "Admin code changed", description: "Enter your new access code to continue." });
      onChanged();
    } catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }
  return (
    <Panel title="Change Admin Code" description="Changing the code ends the current session. Enter the new code afterward.">
      <form onSubmit={submit} className="max-w-md space-y-4" data-testid="form-change-admin-code">
        <label className="block text-sm font-medium">Current access code<input type="password" autoComplete="current-password" required minLength={4} disabled={busy} value={current} onChange={(e) => setCurrent(e.target.value)} className={cn(inp, "mt-1.5")} data-testid="input-current-admin-code" /></label>
        <label className="block text-sm font-medium">New access code<input type="password" autoComplete="new-password" required minLength={4} disabled={busy} value={next} onChange={(e) => setNext(e.target.value)} className={cn(inp, "mt-1.5")} data-testid="input-new-admin-code" /></label>
        <label className="block text-sm font-medium">Confirm new access code<input type="password" autoComplete="new-password" required minLength={4} disabled={busy} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={cn(inp, "mt-1.5")} data-testid="input-confirm-admin-code" /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Btn type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Change Admin Code</Btn>
      </form>
    </Panel>
  );
}

function AdminShell({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const site = useGetAdminSite({ query: { queryKey: getGetAdminSiteQueryKey() } });
  const summary = useGetAdminSummary({ query: { queryKey: getGetAdminSummaryQueryKey() } });
  const records = useMemo(() => site.data?.records ?? [], [site.data]);
  const nav: { id: Tab; label: string; icon: typeof Users; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "section-cards", label: "Scout Section Cards", icon: Camera },
    ...KINDS.map((k) => ({ id: k.kind as Tab, label: k.label, icon: k.icon })),
    { id: "inbox", label: "Inbox", icon: Inbox, badge: summary.data?.unread },
    { id: "settings", label: "Settings", icon: Settings2 },
    { id: "admin-code", label: "Change Admin Code", icon: KeyRound },
  ];
  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);
  const kindMeta = KINDS.find((k) => k.kind === tab);
  return (
    <div className="min-h-[100dvh] bg-background lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-forest text-paper lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-y-auto">
        <div className="flex items-center gap-3 p-5">
          <Emblem className="h-10 w-10" animated={false} />
          <div className="min-w-0"><p className="font-display truncate font-bold">Mouchak Admin</p><p className="truncate text-xs text-paper/50" data-testid="text-admin-name">{name}</p></div>
        </div>
        <nav className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {nav.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)} className={cn("flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition", tab === n.id ? "bg-signal font-semibold text-forest" : "text-paper/75 hover:bg-paper/5 hover:text-paper")} data-testid={`nav-admin-${n.id}`}>
              <n.icon className="h-4 w-4 shrink-0" />{n.label}
              {!!n.badge && <span className={cn("ml-auto rounded-full px-2 text-xs", tab === n.id ? "bg-forest text-signal" : "bg-signal text-forest")}>{n.badge}</span>}
            </button>
          ))}
        </nav>
        <div className="hidden space-y-1 border-t border-paper/10 p-3 lg:block">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-paper/75 hover:text-signal" data-testid="link-view-site"><Eye className="h-4 w-4" />View website</Link>
          <button onClick={onSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-paper/75 hover:text-signal" data-testid="button-sign-out"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-5 md:p-8">
        <div className="mb-4 flex justify-end gap-2 lg:hidden">
          <Link href="/" className="rounded-full border px-4 py-2 text-sm">View website</Link>
          <button onClick={onSignOut} className="rounded-full border px-4 py-2 text-sm" data-testid="button-sign-out-mobile">Sign out</button>
        </div>
        {site.isLoading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />)}</div>
        ) : site.isError ? (
          <div className="rounded-2xl border border-destructive/30 p-8 text-center"><p className="font-semibold">Could not load admin content.</p><p className="mt-1 text-sm text-muted-foreground">{errorText(site.error)}</p><Btn className="mt-4" onClick={() => site.refetch()}>Retry</Btn></div>
        ) : tab === "overview" ? <Overview records={records} go={setTab} />
          : tab === "section-cards" ? <SectionCardsPanel records={records} storageReady={summary.data?.storageReady} />
          : tab === "inbox" ? <InboxPanel />
          : tab === "settings" ? (site.data ? <SettingsPanel settings={site.data.settings} /> : null)
          : tab === "admin-code" ? <ChangeAdminCodePanel onChanged={onSignOut} />
          : kindMeta ? <RecordsPanel kind={kindMeta.kind} label={kindMeta.label} records={records} /> : null}
      </main>
    </div>
  );
}
