import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Download,
  ExternalLink, FileText, Mail, MapPin, Maximize2, Menu, Moon, Play, RotateCw, Sun, Tag, X,
} from "lucide-react";
import type { ContentRecord, MediaItem } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { DEFAULT_ADDRESS, DEFAULT_NAME, useLang, type DictKey } from "@/lib/i18n";
import {
  DEFAULT_NAV, firstImage, pick, recordHref, useCategoryLabel, useSite, useTheme, youtubeId,
} from "@/lib/content";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const FALLBACK_LOGO = `${base}/images/scout-emblem.png`;

export function Emblem({ src, className, animated = true }: { src?: string; className?: string; animated?: boolean }) {
  const resolved = src ? (src.startsWith("/images/") ? `${base}${src}` : src) : FALLBACK_LOGO;
  return (
    <span className={cn("relative inline-block", animated && "anim-sway", className)}>
      <img
        src={resolved}
        alt="Mouchak Open Scout Group emblem"
        className="h-full w-full object-contain drop-shadow-[0_8px_18px_rgba(7,26,18,0.35)]"
        draggable={false}
      />
    </span>
  );
}

export function Reveal({ children, delay = 0, className, y = 28 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Tri({ className, size = 10 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 10 9" aria-hidden className={className}>
      <path d="M0 0h10L5 9z" fill="currentColor" />
    </svg>
  );
}

export function Eyebrow({ children, className, tone = "green" }: { children: ReactNode; className?: string; tone?: "green" | "yellow" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.28em]",
        tone === "yellow" ? "text-signal" : "text-scout dark:text-signal",
        className,
      )}
    >
      <Tri />
      {children}
    </span>
  );
}

export function Topo({ className }: { className?: string }) {
  const paths = Array.from({ length: 9 }, (_, i) => {
    const o = i * 46;
    return `M-50 ${120 + o} C 200 ${40 + o}, 380 ${220 + o}, 620 ${120 + o} S 1000 ${20 + o}, 1300 ${140 + o}`;
  });
  return (
    <svg className={cn("topo pointer-events-none", className)} viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={i % 3 === 0 ? 1.4 : 0.7} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </svg>
  );
}

export function PageHero({ eyebrow, title, description, children }: { eyebrow: ReactNode; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <section
      className={cn(
        "relative overflow-hidden pb-16 pt-32 md:pb-20 md:pt-40",
        isDark
          ? "bg-forest text-paper md:pb-24 md:pt-44"
          : "border-b border-border bg-slate-50/70 text-foreground",
      )}
    >
      {isDark && <Topo className="absolute inset-0 h-full w-full text-scout/40" />}
      {isDark && (
        <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rotate-12 text-signal/[0.06]">
          <svg viewBox="0 0 100 90" className="h-full w-full"><path d="M0 0h100L50 90z" fill="currentColor" /></svg>
        </div>
      )}
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        <Reveal><Eyebrow tone={isDark ? "yellow" : "green"}>{eyebrow}</Eyebrow></Reveal>
        <Reveal delay={0.08}>
          <h1 className="font-display mt-5 max-w-4xl text-5xl font-extrabold leading-[0.95] md:text-7xl lg:text-8xl" data-testid="text-page-title">
            {title}
          </h1>
        </Reveal>
        {description && (
          <Reveal delay={0.16}>
            <p className={cn("mt-6 max-w-2xl text-lg", isDark ? "text-paper/70" : "text-muted-foreground")}>{description}</p>
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}

export function EmptyState({ title, body, className, dark }: { title?: string; body?: string; className?: string; dark?: boolean }) {
  const { t } = useLang();
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-dashed p-10 text-center md:p-16",
        dark ? "border-paper/15 text-paper" : "border-border bg-card",
        className,
      )}
      data-testid="empty-state"
    >
      <div className={cn("tri-pattern absolute inset-0 opacity-[0.05]", dark ? "text-signal" : "text-scout")} />
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
        <svg viewBox="0 0 100 90" className="anim-float absolute inset-0 h-full w-full text-signal">
          <path d="M4 3h92L50 86z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
        </svg>
        <span className="mt-[-10px] h-2 w-2 rounded-full bg-scout" />
      </div>
      <h3 className="font-display relative mt-6 text-2xl font-bold">{title || t("emptyTitle")}</h3>
      <p className={cn("relative mx-auto mt-2 max-w-md", dark ? "text-paper/60" : "text-muted-foreground")}>{body ?? t("emptyBody")}</p>
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-destructive/30 bg-card p-10 text-center" data-testid="error-state">
      <AlertTriangle className="mx-auto h-8 w-8 text-destructive" />
      <p className="mt-4 font-semibold">{t("loadError")}</p>
      {message && <p className="mt-1 text-sm text-muted-foreground">{message}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-signal transition hover:-translate-y-0.5"
          data-testid="button-retry"
        >
          <RotateCw className="h-4 w-4" /> {t("retry")}
        </button>
      )}
    </div>
  );
}

export function SkeletonGrid({ n = 6, className }: { n?: number; className?: string }) {
  return (
    <div className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border bg-card">
          <div className="aspect-[4/3] animate-pulse bg-muted" />
          <div className="space-y-3 p-6">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Counter({ value }: { value: number }) {
  const { num } = useLang();
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) { setV(value); return; }
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 1600);
        setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, reduce]);
  return <span ref={ref}>{num(v)}</span>;
}

function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

export function Placeholder({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-forest text-signal", className)}>
      <div className="tri-pattern absolute inset-0 text-scout/25" />
      <svg viewBox="0 0 100 90" className="absolute h-3/5 text-signal/10"><path d="M0 0h100L50 90z" fill="currentColor" /></svg>
      <span className="font-display relative text-4xl font-extrabold">{initials(label) || "MO"}</span>
    </div>
  );
}

function MediaThumb({ m, className }: { m: MediaItem; className?: string }) {
  const yt = youtubeId(m.url);
  if (yt) return <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" loading="lazy" className={cn("aspect-video w-full object-cover", className)} />;
  if (m.type === "video") return <video src={`${m.url}#t=0.5`} preload="metadata" muted className={cn("aspect-video w-full object-cover", className)} />;
  return <div className={cn("tri-pattern aspect-video w-full text-scout/40", className)} />;
}

function MediaPlayer({ m, autoPlay }: { m: MediaItem; autoPlay?: boolean }) {
  const { L } = useLang();
  const yt = youtubeId(m.url);
  if (yt)
    return (
      <iframe
        className="aspect-video w-full rounded-2xl bg-forest"
        src={`https://www.youtube-nocookie.com/embed/${yt}${autoPlay ? "?autoplay=1" : ""}`}
        title={L(m.title) || "Video"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  return <video src={m.url} controls autoPlay={autoPlay} playsInline preload="metadata" className="w-full rounded-2xl bg-forest" />;
}

export function RecordCard({ r, index = 0, variant = "default" }: { r: ContentRecord; index?: number; variant?: "default" | "portrait" }) {
  const { L, fmtDate } = useLang();
  const cat = useCategoryLabel();
  const img = firstImage(r);
  const vid = img ? undefined : r.media.find((m) => m.type === "video");
  const hasPdf = r.media.some((m) => m.type === "pdf");
  const title = L(r.title);
  return (
    <Reveal delay={(index % 3) * 0.08}>
      <Link
        href={recordHref(r)}
        className="group flex h-full flex-col overflow-hidden rounded-3xl border bg-card transition duration-500 hover:-translate-y-1.5 hover:border-scout/60 hover:shadow-[0_24px_60px_-30px_rgba(8,122,67,0.55)]"
        data-testid={`card-record-${r.id}`}
      >
        <div className={cn("relative overflow-hidden", variant === "portrait" ? "aspect-[4/5]" : "aspect-[4/3]")}>
          {img ? (
            <img src={img} alt={title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          ) : vid ? (
            <div className="relative h-full w-full">
              <MediaThumb m={vid} className="h-full" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-signal text-forest"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
              </span>
            </div>
          ) : (
            <Placeholder label={title} className="h-full w-full" />
          )}
          {r.category && (
            <span className="absolute left-4 top-4 rounded-full bg-forest/85 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-signal backdrop-blur">
              {cat(r.category)}
            </span>
          )}
          <span className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-3 items-center justify-center rounded-full bg-signal text-forest opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          {(r.date || hasPdf) && (
            <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {r.date && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{fmtDate(r.date)}</span>}
              {hasPdf && <span className="inline-flex items-center gap-1.5 text-scout dark:text-signal"><FileText className="h-3.5 w-3.5" />PDF</span>}
            </div>
          )}
          <h3 className="font-display text-xl font-bold leading-tight">{title}</h3>
          {L(r.subtitle) && <p className="mt-1 text-sm font-semibold text-scout dark:text-signal">{L(r.subtitle)}</p>}
          {L(r.description) && <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{L(r.description)}</p>}
          {r.location && (
            <p className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{r.location}</p>
          )}
        </div>
      </Link>
    </Reveal>
  );
}

/* Lightbox */
export function useLightbox() {
  const [index, setIndex] = useState<number | null>(null);
  return { index, open: setIndex, close: () => setIndex(null), setIndex };
}

export function Lightbox({ items, index, onClose, onIndex }: { items: MediaItem[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const { L } = useLang();
  const go = useCallback((d: number) => { if (index !== null) onIndex((index + d + items.length) % items.length); }, [index, items.length, onIndex]);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (index === null) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [index, go]);
  const f = index !== null ? items[index] : null;
  return (
    <AnimatePresence>
      {f && (
        <motion.div
          id="mosg-lightbox"
          className="fixed inset-0 z-[90] flex flex-col bg-forest/[0.97] text-paper backdrop-blur"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          role="dialog" aria-modal="true" data-testid="lightbox"
        >
          <div className="flex items-center justify-between px-4 py-3 md:px-8">
            <span className="font-mono text-xs tracking-[0.3em] text-signal">
              {String((index ?? 0) + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
            </span>
            <div className="flex gap-2">
              {f.type === "image" && (
                <button aria-label="Fullscreen" onClick={() => document.getElementById("mosg-lightbox")?.requestFullscreen?.()} className="rounded-full p-2.5 hover:bg-paper/10" data-testid="button-lightbox-fullscreen">
                  <Maximize2 className="h-5 w-5" />
                </button>
              )}
              {f.type === "image" && (
                <a aria-label="Open original" href={f.url} target="_blank" rel="noreferrer" className="rounded-full p-2.5 hover:bg-paper/10" data-testid="link-lightbox-original">
                  <ExternalLink className="h-5 w-5" />
                </a>
              )}
              <button aria-label="Close" onClick={onClose} className="rounded-full bg-signal p-2.5 text-forest transition hover:rotate-90" data-testid="button-lightbox-close">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20">
            <AnimatePresence mode="wait">
              <motion.div key={index} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.25 }} className="flex h-full w-full items-center justify-center">
                {f.type === "image" ? (
                  <img src={f.url} alt={L(f.title)} className="max-h-full max-w-full rounded-lg object-contain" />
                ) : f.type === "pdf" ? (
                  <iframe src={f.url} title={L(f.title) || "PDF"} className="h-full w-full max-w-4xl rounded-lg bg-paper" />
                ) : (
                  <div className="w-full max-w-5xl"><MediaPlayer m={f} autoPlay /></div>
                )}
              </motion.div>
            </AnimatePresence>
            {items.length > 1 && (
              <>
                <button aria-label="Previous" onClick={() => go(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-paper/20 p-3 hover:bg-paper/10 md:left-6" data-testid="button-lightbox-prev"><ChevronLeft className="h-5 w-5" /></button>
                <button aria-label="Next" onClick={() => go(1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-paper/20 p-3 hover:bg-paper/10 md:right-6" data-testid="button-lightbox-next"><ChevronRight className="h-5 w-5" /></button>
              </>
            )}
          </div>
          <div className="mx-auto w-full max-w-3xl px-6 py-5 text-center">
            {L(f.title) && <p className="font-display text-xl font-bold">{L(f.title)}</p>}
            {L(f.description) && <p className="mt-1 text-sm text-paper/70">{L(f.description)}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PdfList({ pdfs }: { pdfs: MediaItem[] }) {
  const { L, t } = useLang();
  return (
    <div className="grid gap-3">
      {pdfs.map((p, i) => (
        <div key={p.url + i} className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center" data-testid={`card-pdf-${i}`}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-forest text-signal"><FileText className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{L(p.title) || `Document ${i + 1}`}</p>
            {L(p.description) && <p className="text-sm text-muted-foreground">{L(p.description)}</p>}
          </div>
          <div className="flex gap-2">
            <a href={p.url} target="_blank" rel="noreferrer" className="rounded-full border px-4 py-2 text-sm font-semibold transition hover:border-scout" data-testid={`link-pdf-open-${i}`}>{t("openPdf")}</a>
            <a href={p.url} download className="inline-flex items-center gap-2 rounded-full bg-signal px-4 py-2 text-sm font-semibold text-forest transition hover:-translate-y-0.5" data-testid={`link-pdf-download-${i}`}>
              <Download className="h-4 w-4" />{t("download")}
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MediaGallery({ media }: { media: MediaItem[] }) {
  const { L, t } = useLang();
  const visual = media.filter((m) => m.type !== "pdf");
  const pdfs = media.filter((m) => m.type === "pdf");
  const lb = useLightbox();
  return (
    <div className="space-y-10">
      {pdfs.length > 0 && <PdfList pdfs={pdfs} />}
      {visual.length > 0 && (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
          {visual.map((m, i) => (
            <figure key={m.url + i} className="break-inside-avoid">
              <button onClick={() => lb.open(i)} className="group relative block w-full overflow-hidden rounded-2xl bg-forest text-left" data-testid={`button-media-${i}`}>
                {m.type === "image" ? (
                  <img src={m.url} alt={L(m.title)} loading="lazy" className="w-full transition duration-700 group-hover:scale-[1.04]" />
                ) : (
                  <MediaThumb m={m} />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-forest/70 via-transparent opacity-0 transition group-hover:opacity-100" />
                {m.type !== "image" && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-signal text-forest shadow-xl transition group-hover:scale-110">
                      <Play className="ml-1 h-6 w-6 fill-current" /><span className="sr-only">{t("play")}</span>
                    </span>
                  </span>
                )}
              </button>
              {(L(m.title) || L(m.description)) && (
                <figcaption className="px-1 pt-2">
                  {L(m.title) && <p className="font-semibold">{L(m.title)}</p>}
                  {L(m.description) && <p className="text-sm text-muted-foreground">{L(m.description)}</p>}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
      <Lightbox items={visual} index={lb.index} onClose={lb.close} onIndex={lb.setIndex} />
    </div>
  );
}

function MetaPill({ icon, children, isDark }: { icon: ReactNode; children: ReactNode; isDark: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-1.5",
        isDark ? "border-paper/20 text-paper/85" : "border-border bg-white text-foreground/80",
      )}
    >
      {icon}{children}
    </span>
  );
}

export function RecordDetail({ r, backHref, backLabel, eyebrow }: { r: ContentRecord; backHref?: string; backLabel?: string; eyebrow?: string }) {
  const { L, t, fmtDate } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const cat = useCategoryLabel();
  const img = firstImage(r);
  const portrait = r.kind === "leadership" || r.kind === "awards";
  const title = L(r.title);
  return (
    <article>
      <header
        className={cn(
          "relative overflow-hidden pb-14 pt-32 md:pt-40",
          isDark ? "bg-forest text-paper" : "border-b border-border bg-slate-50/70 text-foreground",
        )}
      >
        {isDark && <Topo className="absolute inset-0 h-full w-full text-scout/30" />}
        <div className={cn("relative mx-auto grid max-w-7xl gap-10 px-5 md:px-8", portrait && img && "md:grid-cols-[minmax(0,380px)_1fr] md:items-end")}>
          {portrait && img && (
            <Reveal>
              <div className="relative">
                {isDark && <div className="absolute -inset-3 rounded-[2rem] border border-signal/40" />}
                <img src={img} alt={title} className={cn("relative aspect-[4/5] w-full rounded-[1.6rem] object-cover", !isDark && "border border-border shadow-sm")} />
              </div>
            </Reveal>
          )}
          <div>
            {backHref && (
              <Link
                href={backHref}
                className={cn(
                  "mb-8 inline-flex items-center gap-2 text-sm transition",
                  isDark ? "text-paper/70 hover:text-signal" : "text-muted-foreground hover:text-scout",
                )}
                data-testid="link-back"
              >
                <ArrowLeft className="h-4 w-4" />{backLabel || t("back")}
              </Link>
            )}
            {eyebrow && <div><Eyebrow tone={isDark ? "yellow" : "green"}>{eyebrow}</Eyebrow></div>}
            <Reveal delay={0.05}>
              <h1 className="font-display mt-4 text-4xl font-extrabold leading-[0.98] md:text-6xl" data-testid="text-record-title">{title}</h1>
            </Reveal>
            {L(r.subtitle) && <p className={cn("mt-4 text-xl font-semibold", isDark ? "text-signal" : "text-scout")}>{L(r.subtitle)}</p>}
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              {r.date && <MetaPill isDark={isDark} icon={<CalendarDays className="h-4 w-4" />}>{fmtDate(r.date)}</MetaPill>}
              {r.location && <MetaPill isDark={isDark} icon={<MapPin className="h-4 w-4" />}>{r.location}</MetaPill>}
              {r.tenure && <MetaPill isDark={isDark} icon={<CalendarDays className="h-4 w-4" />}>{r.tenure}</MetaPill>}
              {r.category && <MetaPill isDark={isDark} icon={<Tag className="h-4 w-4" />}>{cat(r.category)}</MetaPill>}
            </div>
          </div>
        </div>
      </header>
      {!portrait && img && (
        <div className="relative mx-auto -mb-4 max-w-6xl px-5 pt-10 md:px-8">
          <img src={img} alt={title} className="max-h-[70vh] w-full rounded-3xl object-cover" />
        </div>
      )}
      <div className="mx-auto max-w-4xl px-5 py-14 md:px-8">
        {L(r.description) && <p className="whitespace-pre-line text-xl leading-relaxed md:text-2xl">{L(r.description)}</p>}
        {L(r.details) && (
          <div className={cn("mt-10 border-l-4 pl-6", isDark ? "border-signal" : "border-scout")}>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">{t("details")}</p>
            <div className="whitespace-pre-line leading-relaxed text-foreground/85">{L(r.details)}</div>
          </div>
        )}
        {r.sourceUrl && (
          <div className="mt-10">
            <a
              href={r.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition hover:-translate-y-0.5",
                isDark ? "bg-signal text-forest" : "bg-scout text-white hover:bg-scout/90",
              )}
              data-testid="link-record-source"
            >
              {t("sourceLink")}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>
      {r.media.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-24 md:px-8">
          <div className="mb-6 flex items-center gap-4"><Eyebrow>{t("media")}</Eyebrow><span className="h-px flex-1 bg-border" /></div>
          <MediaGallery media={r.media} />
        </section>
      )}
    </article>
  );
}

/* Section cards: controlled by `sections` records (slug cub/scout/rover). */
const SECTION_KEYS: { k: "cub" | "scout" | "rover"; motto: DictKey }[] = [
  { k: "cub", motto: "cubMotto" },
  { k: "scout", motto: "scoutMotto" },
  { k: "rover", motto: "roverMotto" },
];

export function useSectionRecord(slug: string) {
  const { data } = useSite();
  return pick(data?.records, "sections").find((r) => r.slug === slug || (!r.slug && r.title.en.toLowerCase().startsWith(slug)));
}

function SectionCard({ k, motto, i }: { k: "cub" | "scout" | "rover"; motto: DictKey; i: number }) {
  const { t, L } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const rec = useSectionRecord(k);
  const img = firstImage(rec);
  const title = L(rec?.title) || t(k);
  const sub = L(rec?.subtitle) || t(motto);
  const mid = i === 1;
  return (
    <Reveal delay={i * 0.1}>
      <Link
        href={`/sections/${k}`}
        className={cn(
          "group relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-[2rem] p-8 transition duration-500 hover:-translate-y-2",
          isDark
            ? mid
              ? "bg-signal text-forest md:min-h-[420px]"
              : "bg-forest-2 text-paper ring-1 ring-paper/10"
            : "border border-border bg-white text-foreground shadow-sm hover:border-scout/50 hover:shadow-md",
          img && "text-paper",
        )}
        data-testid={`link-section-${k}`}
      >
        {img && (
          <>
            <img src={img} alt={title} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" data-testid={`img-section-${k}`} />
            <span className={cn("absolute inset-0", mid ? "bg-gradient-to-t from-forest via-forest/40 to-forest/10" : "bg-gradient-to-t from-forest via-forest/50 to-forest/20")} />
            {mid && isDark && <span className="absolute inset-x-0 bottom-0 h-1.5 bg-signal" />}
          </>
        )}
        {isDark && (
          <svg viewBox="0 0 100 90" className={cn("absolute -bottom-10 -right-10 w-56 transition duration-700 group-hover:rotate-12", img ? "text-signal/15" : mid ? "text-forest/10" : "text-scout/30")}>
            <path d="M0 0h100L50 90z" fill="currentColor" />
          </svg>
        )}
        <span className={cn("relative font-mono text-sm", !isDark && !img && "text-scout")}>0{i + 1} / 03</span>
        <div className="relative">
          <h3 className="font-display text-4xl font-extrabold md:text-5xl">{title}</h3>
          <p className={cn("mt-2 text-lg", img ? "text-paper/85" : isDark ? (mid ? "text-forest/70" : "text-paper/60") : "text-muted-foreground")}>"{sub}"</p>
          <span
            className={cn(
              "mt-8 inline-flex h-12 w-12 items-center justify-center rounded-full transition group-hover:rotate-45",
              isDark
                ? mid && !img
                  ? "bg-forest text-signal"
                  : "bg-signal text-forest"
                : img
                  ? "bg-white text-forest"
                  : "bg-scout text-white",
            )}
          >
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

export function SectionCards() {
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.2fr_1fr]">
      {SECTION_KEYS.map((s, i) => <SectionCard key={s.k} k={s.k} motto={s.motto} i={i} />)}
    </div>
  );
}

/* Shell */
function Loader({ show, logo }: { show: boolean; logo?: string }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <motion.div
      initial={{ opacity: 1 }} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.6, ease: "easeOut" }}
      style={{ pointerEvents: show ? "auto" : "none" }}
      className={cn("fixed inset-0 z-[100] flex items-center justify-center", isDark ? "bg-forest" : "bg-white")}
      aria-hidden={!show}
      data-testid="loader"
    >
      <div className="relative flex h-56 w-56 items-center justify-center">
        {isDark && <svg viewBox="0 0 200 200" className="anim-spin absolute inset-0 text-signal/40"><circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8" /></svg>}
        <svg viewBox="0 0 200 200" className="anim-spin-rev absolute inset-4 text-scout"><circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="60 20" /></svg>
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} className="h-32 w-32">
          <Emblem src={logo} className="h-full w-full" />
        </motion.div>
      </div>
      <p className={cn("absolute bottom-10 font-mono text-[11px] uppercase tracking-[0.4em]", isDark ? "text-signal/70" : "text-scout")}>Be Prepared · সদা প্রস্তুত</p>
    </motion.div>
  );
}

function Header() {
  const { data } = useSite();
  const { L, lang, setLang, t } = useLang();
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const [loc] = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const s = data?.settings;
  const rawNav = s?.navigation?.length ? s.navigation : DEFAULT_NAV;
  const nav = rawNav.some((n) => n.path === "/news")
    ? rawNav
    : (() => {
        const list = [...rawNav];
        const idx = list.findIndex((n) => n.path === "/contact");
        const item = { path: "/news", label: { en: "Scout News", bn: "স্কাউট খবর" } };
        if (idx >= 0) list.splice(idx, 0, item);
        else list.push(item);
        return list;
      })();
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 24);
    h();
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);
  useEffect(() => setOpen(false), [loc]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const active = (p: string) => (p === "/" ? loc === "/" : loc.startsWith(p));
  const mobileNav = [...nav, { path: "/awards", label: { en: t("awards"), bn: t("awards") } }, { path: "/learning", label: { en: t("learning"), bn: t("learning") } }]
    .filter((n, i, a) => a.findIndex((x) => x.path === n.path) === i);
  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          isDark
            ? scrolled ? "py-2" : "py-4"
            : "border-b border-border/80 bg-white/95 py-2.5 backdrop-blur-md",
        )}
      >
        <div
          className={cn(
            "flex max-w-[1440px] items-center gap-3 transition-all duration-300",
            isDark
              ? cn(
                  "mx-3 rounded-full px-3 py-2 md:mx-4 xl:mx-auto",
                  scrolled && "bg-forest/90 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.6)] ring-1 ring-paper/10 backdrop-blur-xl",
                )
              : "mx-auto px-4 md:px-6",
          )}
        >
          <Link href="/" className="flex min-w-0 items-center gap-3 pl-1" data-testid="link-logo">
            <Emblem src={s?.logo} className="h-10 w-10 shrink-0 md:h-11 md:w-11" animated={isDark} />
            <span className={cn("hidden min-w-0 leading-tight sm:block", isDark ? "text-paper" : "text-foreground")}>
              <span className="font-display block truncate text-[15px] font-bold">{L(s?.name) || L(DEFAULT_NAME)}</span>
              <span className={cn("block font-mono text-[9px] uppercase tracking-[0.3em]", isDark ? "text-signal/80" : "text-scout")}>{t("motto")}</span>
            </span>
          </Link>
          <nav className="ml-auto hidden shrink-0 items-center min-[1440px]:flex" aria-label="Primary">
            {nav.map((n) => (
              <Link
                key={n.path}
                href={n.path}
                className={cn(
                  "relative whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-medium transition",
                  isDark
                    ? active(n.path) ? "text-forest" : "text-paper/80 hover:text-signal"
                    : active(n.path) ? "text-white" : "text-foreground/75 hover:text-scout",
                )}
                data-testid={`link-nav-${n.path.replace(/\W/g, "") || "home"}`}
              >
                {active(n.path) && (
                  <motion.span
                    layoutId="nav-pill"
                    className={cn("absolute inset-0 rounded-full", isDark ? "bg-signal" : "bg-scout")}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{L(n.label)}</span>
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 min-[1440px]:ml-2">
            <button
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className={cn(
                "flex h-10 items-center rounded-full border px-1 font-mono text-[11px]",
                isDark ? "border-paper/20 text-paper" : "border-border bg-slate-50 text-foreground",
              )}
              aria-label="Switch language"
              data-testid="button-language"
            >
              <span className={cn("rounded-full px-2 py-1 transition", lang === "en" && (isDark ? "bg-paper text-forest" : "bg-scout text-white"))}>EN</span>
              <span className={cn("rounded-full px-2 py-1 transition", lang === "bn" && (isDark ? "bg-paper text-forest" : "bg-scout text-white"))}>বাং</span>
            </button>
            <button
              onClick={toggle}
              className={cn(
                "flex h-10 items-center gap-0.5 rounded-full border px-1 transition",
                isDark ? "border-paper/20 text-paper hover:border-signal/60" : "border-border bg-slate-50 text-foreground hover:border-scout/60",
              )}
              aria-label="Toggle theme"
              aria-pressed={isDark}
              title={isDark ? "Switch to clean white design (Sun)" : "Switch to dark green design (Moon)"}
              data-testid="button-theme"
            >
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full transition", !isDark ? "bg-scout text-white" : "text-paper/60")}>
                <Sun className="h-3.5 w-3.5" />
              </span>
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full transition", isDark ? "bg-signal text-forest" : "text-muted-foreground")}>
                <Moon className="h-3.5 w-3.5" />
              </span>
            </button>
            <Link
              href="/join"
              className={cn(
                "hidden h-10 items-center gap-1.5 rounded-full px-5 text-sm font-bold transition hover:-translate-y-0.5 md:inline-flex",
                isDark ? "shine bg-signal text-forest" : "bg-scout text-white hover:bg-scout/90",
              )}
              data-testid="link-join-header"
            >
              {t("join")}<ArrowUpRight className="h-4 w-4" />
            </Link>
            <button
              onClick={() => setOpen(true)}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full min-[1440px]:hidden",
                isDark ? "bg-paper text-forest" : "border border-border bg-slate-50 text-foreground",
              )}
              aria-label="Open menu"
              data-testid="button-menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            className={cn(
              "fixed inset-0 z-[70] flex flex-col overflow-y-auto",
              isDark ? "bg-forest text-paper" : "bg-white text-foreground",
            )}
            initial={{ clipPath: "circle(0% at 100% 0%)" }} animate={{ clipPath: "circle(150% at 100% 0%)" }} exit={{ clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}
          >
            <div className="flex items-center justify-between p-4">
              <Emblem src={s?.logo} className="h-12 w-12" animated={isDark} />
              <button
                onClick={() => setOpen(false)}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full",
                  isDark ? "bg-signal text-forest" : "bg-scout text-white",
                )}
                aria-label="Close menu"
                data-testid="button-menu-close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col justify-center gap-1 px-6">
              {mobileNav.map((n, i) => (
                <motion.div key={n.path} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.04 }}>
                  <Link
                    href={n.path}
                    className={cn(
                      "font-display flex items-baseline gap-4 py-2 text-3xl font-bold",
                      active(n.path) ? (isDark ? "text-signal" : "text-scout") : (isDark ? "text-paper" : "text-foreground"),
                    )}
                    data-testid={`link-mobile-${n.path.replace(/\W/g, "") || "home"}`}
                  >
                    <span className={cn("font-mono text-xs", isDark ? "text-paper/40" : "text-muted-foreground")}>{String(i + 1).padStart(2, "0")}</span>
                    {L(n.label)}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="p-6">
              <Link
                href="/join"
                className={cn(
                  "flex h-14 items-center justify-center rounded-full font-bold",
                  isDark ? "bg-signal text-forest" : "bg-scout text-white",
                )}
              >
                {t("join")}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Footer() {
  const { data } = useSite();
  const { L, t, lang } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const s = data?.settings;
  const credit = lang === "bn" && s?.creditName === "Asrafuzzaman" ? "আসরাফুজ্জামান" : s?.creditName;
  const creditLink = /^https?:\/\/[^\s<>]+$/.test(s?.creditLink || "") ? s?.creditLink : "";
  const social = Object.entries(s?.socialLinks || {}).filter(([, v]) => v);
  const links: [string, DictKey][] = [
    ["/about", "about"], ["/leadership", "leadership"], ["/sections", "sections"], ["/activities", "activities"], ["/awards", "awards"],
    ["/learning", "learning"], ["/gallery", "gallery"], ["/notices", "notices"], ["/news", "news"], ["/contact", "contact"], ["/join", "join"],
  ];
  return (
    <footer className={cn("relative overflow-hidden", isDark ? "bg-forest text-paper" : "border-t border-border bg-slate-50 text-foreground")}>
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-16 md:px-8 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <Emblem src={s?.logo} className="h-20 w-20" animated={isDark} />
              <div>
                <p className="font-display text-2xl font-bold">{L(s?.name) || L(DEFAULT_NAME)}</p>
                <p className={cn("font-mono text-[10px] uppercase tracking-[0.3em]", isDark ? "text-signal" : "text-scout")}>{t("motto")}</p>
              </div>
            </div>
            <p className={cn("mt-6 flex items-start gap-2", isDark ? "text-paper/70" : "text-muted-foreground")} data-testid="text-footer-address">
              <MapPin className={cn("mt-1 h-4 w-4 shrink-0", isDark ? "text-signal" : "text-scout")} />{L(s?.address) || L(DEFAULT_ADDRESS)}
            </p>
            {s?.email && (
              <a
                href={`mailto:${s.email}`}
                className={cn(
                  "link-underline mt-2 inline-flex items-center gap-2 break-all",
                  isDark ? "text-paper/70 hover:text-signal" : "text-muted-foreground hover:text-scout",
                )}
                data-testid="link-footer-email"
              >
                <Mail className={cn("h-4 w-4 shrink-0", isDark ? "text-signal" : "text-scout")} />{s.email}
              </a>
            )}
          </div>
          <div>
            <p className={cn("font-mono text-[11px] uppercase tracking-[0.3em]", isDark ? "text-paper/40" : "text-muted-foreground")}>{t("quickLinks")}</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm md:grid-cols-1">
              {links.map(([h, k]) => (
                <li key={h}>
                  <Link
                    href={h}
                    className={cn("link-underline", isDark ? "text-paper/75 hover:text-signal" : "text-foreground/80 hover:text-scout")}
                    data-testid={`link-footer-${k}`}
                  >
                    {t(k)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            {social.length > 0 && (
              <>
                <p className={cn("font-mono text-[11px] uppercase tracking-[0.3em]", isDark ? "text-paper/40" : "text-muted-foreground")}>{t("follow")}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {social.map(([k, v]) => (
                    <li key={k}>
                      <a
                        href={v}
                        target="_blank"
                        rel="noreferrer"
                        className={cn("inline-flex items-center gap-1.5 capitalize", isDark ? "text-paper/75 hover:text-signal" : "text-foreground/80 hover:text-scout")}
                        data-testid={`link-social-${k}`}
                      >
                        {k}<ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link
              href="/join"
              className={cn(
                "mt-8 inline-flex h-12 items-center gap-2 rounded-full px-6 font-bold transition hover:-translate-y-0.5",
                isDark ? "bg-signal text-forest" : "bg-scout text-white hover:bg-scout/90",
              )}
              data-testid="link-footer-join"
            >
              {t("join")}<ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        {isDark && <p className="font-display pointer-events-none mt-16 select-none whitespace-nowrap text-[18vw] font-extrabold leading-[0.8] text-paper/[0.04] md:text-[12vw]">MOUCHAK</p>}
        <div
          className={cn(
            "flex flex-col gap-2 border-t pt-6 text-xs md:flex-row md:items-center md:justify-between",
            isDark ? "border-paper/10 text-paper/50" : "mt-12 border-border text-muted-foreground",
          )}
        >
          <span>© {new Date().getFullYear()} {L(s?.name) || L(DEFAULT_NAME)}. {t("rights")}</span>
          {s?.showCredit && credit && (
            <span data-testid="footer-credit">
              {L(s.creditLabel)}{" "}
              {creditLink ? <a href={creditLink} target="_blank" rel="noopener noreferrer" className={isDark ? "hover:text-signal" : "hover:text-scout"} data-testid="link-credit">{credit}</a> : credit}
            </span>
          )}
          <span className="flex items-center gap-4">
            <span className="font-mono uppercase tracking-widest">Cub · Scout · Rover</span>
            <Link href="/admin" className={cn("font-mono uppercase tracking-widest transition", isDark ? "text-paper/30 hover:text-signal" : "text-muted-foreground/70 hover:text-scout")} data-testid="link-admin">Admin</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { data, isFetched } = useSite();
  const { applyDefault, theme } = useTheme();
  const [loc] = useLocation();
  const reduce = useReducedMotion();
  const def = data?.settings?.defaultTheme;
  const applyRef = useRef(applyDefault);
  applyRef.current = applyDefault;
  useEffect(() => { applyRef.current(def); }, [def]);
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "auto" });
  }, [loc]);
  return (
    <div className={cn("flex min-h-[100dvh] flex-col", theme === "dark" && "grain")}>
      <Loader show={!isFetched} logo={data?.settings?.logo} />
      <Header />
      <motion.main key={loc} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }} className="flex-1">
        {children}
      </motion.main>
      <Footer />
    </div>
  );
}

export { ArrowRight };
