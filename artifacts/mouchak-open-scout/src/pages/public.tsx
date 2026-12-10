import { useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, Download, ExternalLink, Mail, MailWarning, MapPin, Send } from "lucide-react";
import { useSubmitApplication, useSubmitContact, type ContentRecord, type SubmissionResult } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { DEFAULT_ADDRESS, DEFAULT_NAME, useLang, type DictKey } from "@/lib/i18n";
import {
  ABOUT_CATS, ACTIVITY_CATS, DEFAULT_SECTION_ORDER, SECTION_CATS, errorText, firstImage, pick, useCategoryLabel, useSeo, useSite, useSiteState, useTheme,
} from "@/lib/content";
import {
  Counter, EmptyState, Emblem, ErrorState, Eyebrow, Lightbox, MediaGallery, PageHero, RecordCard, RecordDetail, Reveal, SectionCards,
  SkeletonGrid, Topo, Tri, useLightbox, useSectionRecord,
} from "@/components/site";

/* ---------- Home ---------- */
function Hero() {
  const { data } = useSite();
  const { L, t, lang } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 120]);
  const s = data?.settings;
  const words = (L(s?.heroTitle) || L(s?.name) || L(DEFAULT_NAME)).trim().split(/\s+/);
  const marquee = lang === "bn"
    ? ["সেবা", "অভিযান", "নেতৃত্ব", "ভ্রাতৃত্ব", "সদা প্রস্তুত", "কাব", "স্কাউট", "রোভার"]
    : ["Service", "Adventure", "Leadership", "Brotherhood", "Be Prepared", "Cub", "Scout", "Rover"];
  const loop = [...marquee, ...marquee, ...marquee, ...marquee];

  if (!isDark) {
    return (
      <section className="relative border-b border-border bg-white text-foreground" data-testid="section-hero">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-32 md:px-8 md:pb-24 md:pt-40 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-scout/25 bg-scout/5 px-4 py-1.5 text-sm font-medium text-scout">
              <MapPin className="h-4 w-4 text-scout" />{L(s?.address) || L(DEFAULT_ADDRESS)}
            </span>
            <h1 className="font-display mt-7 text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl" data-testid="text-hero-title">
              {words.map((w, i) => (
                <span key={i} className={cn("mr-[0.22em] inline-block", i === words.length - 1 && "text-scout")}>
                  {w}
                </span>
              ))}
            </h1>
            {L(s?.heroDescription) && (
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl" data-testid="text-hero-description">
                {L(s?.heroDescription)}
              </p>
            )}
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/join" className="group inline-flex h-13 items-center gap-2 rounded-full bg-scout px-7 font-bold text-white transition hover:-translate-y-0.5 hover:bg-scout/90" data-testid="link-hero-join">
                {t("join")}<ArrowUpRight className="h-5 w-5 transition group-hover:rotate-45" />
              </Link>
              <a href="#explore" className="inline-flex h-13 items-center gap-2 rounded-full border border-border bg-white px-7 font-semibold text-foreground transition hover:border-scout hover:text-scout" data-testid="link-hero-explore">
                {t("explore")}<ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center rounded-[2.5rem] border border-border bg-slate-50/80 p-8 shadow-sm">
            {s?.heroImage ? (
              <div className="relative h-full w-full overflow-hidden rounded-[2rem]">
                <img src={s.heroImage} alt="" className="h-full w-full object-cover" />
                <div className="absolute bottom-3 right-3 h-24 w-24 rounded-2xl border border-border bg-white/95 p-2 shadow-sm">
                  <Emblem src={s?.logo} className="h-full w-full" animated={false} />
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-6">
                <Emblem src={s?.logo} className="h-56 w-56 md:h-64 md:w-64" animated={false} />
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.28em] text-scout">{t("motto")}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate min-h-[100dvh] overflow-hidden bg-forest text-paper" data-testid="section-hero">
      <Topo className="absolute inset-0 -z-10 h-full w-full text-scout/45" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-forest to-transparent" />
      <div className="mx-auto grid min-h-[100dvh] max-w-7xl items-center gap-10 px-5 pb-24 pt-32 md:px-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <motion.span initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-signal/30 px-4 py-1.5 text-sm text-paper/80">
            <MapPin className="h-4 w-4 text-signal" />{L(s?.address) || L(DEFAULT_ADDRESS)}
          </motion.span>
          <h1 className="font-display mt-8 text-[13vw] font-extrabold leading-[0.88] sm:text-7xl lg:text-[5.6rem] xl:text-8xl" data-testid="text-hero-title">
            {words.map((w, i) => (
              <span key={i} className="mr-[0.22em] inline-block overflow-hidden pb-1 align-top">
                <motion.span className={cn("inline-block", i === words.length - 1 && "text-signal")} initial={reduce ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.06, ease: [0.2, 0.8, 0.2, 1] }}>
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          {L(s?.heroDescription) && (
            <motion.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-8 max-w-xl text-lg leading-relaxed text-paper/75 md:text-xl" data-testid="text-hero-description">
              {L(s?.heroDescription)}
            </motion.p>
          )}
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-10 flex flex-wrap gap-3">
            <Link href="/join" className="shine group inline-flex h-14 items-center gap-2 rounded-full bg-signal px-8 font-bold text-forest transition hover:-translate-y-0.5" data-testid="link-hero-join">
              {t("join")}<ArrowUpRight className="h-5 w-5 transition group-hover:rotate-45" />
            </Link>
            <a href="#explore" className="inline-flex h-14 items-center gap-2 rounded-full border border-paper/25 px-8 font-semibold transition hover:border-signal hover:text-signal" data-testid="link-hero-explore">
              {t("explore")}<ArrowDown className="h-4 w-4" />
            </a>
          </motion.div>
        </div>
        <motion.div style={{ y }} className="relative mx-auto aspect-square w-full max-w-[520px]">
          <svg viewBox="0 0 200 200" className="anim-spin absolute inset-0 text-signal/30"><circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth=".6" strokeDasharray="1 5" /></svg>
          <svg viewBox="0 0 200 200" className="anim-spin-rev absolute inset-[8%] text-scout"><circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="40 14 4 14" /></svg>
          <svg viewBox="0 0 200 200" className="absolute inset-0 text-paper/30">
            {["N", "E", "S", "W"].map((c, i) => {
              const a = (i * Math.PI) / 2 - Math.PI / 2;
              return <text key={c} x={100 + Math.cos(a) * 92} y={100 + Math.sin(a) * 92 + 2} textAnchor="middle" fontSize="6" fill="currentColor" fontFamily="JetBrains Mono">{c}</text>;
            })}
          </svg>
          {s?.heroImage && (
            <div className="absolute inset-[16%] overflow-hidden rounded-full ring-4 ring-signal"><img src={s.heroImage} alt="" className="h-full w-full object-cover" /></div>
          )}
          <motion.div initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2 }} className={cn("anim-float absolute", s?.heroImage ? "-bottom-2 -right-2 h-36 w-36" : "inset-[20%]")}>
            <Emblem src={s?.logo} className="h-full w-full" />
          </motion.div>
        </motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 overflow-hidden border-t border-paper/10 bg-signal py-3 text-forest">
        <div className="anim-marquee flex w-max gap-10 whitespace-nowrap">
          {loop.map((w, i) => (
            <span key={i} className="font-display flex items-center gap-10 text-lg font-bold uppercase tracking-wide">{w}<Tri size={12} /></span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const { data } = useSite();
  const { t } = useLang();
  const s = data?.settings?.stats;
  const items: [keyof NonNullable<typeof s>, DictKey][] = [["activeScouts", "statActive"], ["camps", "statCamps"], ["serviceEvents", "statService"], ["achievements", "statAch"]];
  return (
    <section id="explore" className="scroll-mt-20 border-b bg-background">
      <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {items.map(([k, label], i) => (
          <Reveal key={k} delay={i * 0.06} className={cn("border-border p-6 py-10 md:p-10", i % 2 === 0 && "border-r", i < 2 && "border-b md:border-b-0", (i === 1 || i === 2) && "md:border-r")}>
            <p className="font-display text-5xl font-extrabold text-scout md:text-6xl dark:text-signal" data-testid={`text-stat-${k}`}>
              {Number(s?.[k] || 0) > 0 ? <Counter value={Number(s?.[k])} /> : "—"}
            </p>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t(label)}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, href, dark }: { eyebrow: ReactNode; title: ReactNode; href?: string; dark?: boolean }) {
  const { t } = useLang();
  return (
    <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
      <Reveal>
        <Eyebrow tone={dark ? "yellow" : "green"}>{eyebrow}</Eyebrow>
        <h2 className="font-display mt-4 text-4xl font-extrabold leading-none md:text-6xl">{title}</h2>
      </Reveal>
      {href && (
        <Link href={href} className={cn("group inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition", dark ? "border-paper/20 hover:border-signal hover:text-signal" : "hover:border-scout hover:text-scout")} data-testid={`link-viewall-${href.slice(1)}`}>
          {t("viewAll")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function Block({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cn("py-24 md:py-32", className)}><div className="mx-auto max-w-7xl px-5 md:px-8">{children}</div></section>;
}

function HomeAbout({ records }: { records: ContentRecord[] }) {
  const { L, t } = useLang();
  const about = pick(records, "about");
  const r = about.find((x) => x.category === "intro") || about[0];
  const img = firstImage(r);
  return (
    <Block>
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <SectionHead eyebrow={t("about")} title={r ? L(r.title) : t("about")} />
          {r ? <Reveal delay={0.1}><p className="text-xl leading-relaxed text-foreground/80">{L(r.description)}</p></Reveal> : <EmptyState className="text-left" />}
          <Reveal delay={0.2}>
            <Link href="/about" className="link-underline mt-8 inline-flex items-center gap-2 font-semibold text-scout dark:text-signal" data-testid="link-about-more">
              {t("readMore")}<ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <div className="relative">
            <svg viewBox="0 0 100 90" className="absolute -left-6 -top-6 w-28 text-signal"><path d="M0 0h100L50 90z" fill="currentColor" /></svg>
            {img ? (
              <img src={img} alt="" className="relative aspect-[4/3] w-full rounded-[2rem] object-cover" />
            ) : (
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[2rem] bg-forest">
                <div className="tri-pattern absolute inset-0 text-scout/30" />
                <p className="font-display relative px-8 text-center text-4xl font-extrabold text-paper md:text-5xl">{t("motto")}<span className="text-signal">.</span></p>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </Block>
  );
}

function HomeGrid({ kind, title, href, records, portrait, tinted }: { kind: string; title: string; href: string; records: ContentRecord[]; portrait?: boolean; tinted?: boolean }) {
  const { t } = useLang();
  return (
    <Block className={cn(tinted && "bg-muted/50")} id={`home-${kind}`}>
      <SectionHead eyebrow={t("latest")} title={title} href={href} />
      {records.length ? (
        <div className={cn("grid gap-6 sm:grid-cols-2", portrait ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {records.map((r, i) => <RecordCard key={r.id} r={r} index={i} variant={portrait ? "portrait" : "default"} />)}
        </div>
      ) : <EmptyState />}
    </Block>
  );
}

function HomeNotices({ records }: { records: ContentRecord[] }) {
  const { L, t, fmtDate } = useLang();
  return (
    <Block>
      <SectionHead eyebrow={t("latest")} title={t("notices")} href="/notices" />
      {records.length ? (
        <div className="divide-y border-y">
          {records.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.05}>
              <Link href={`/notices/${r.id}`} className="group grid gap-2 py-6 transition md:grid-cols-[200px_1fr_auto] md:items-center md:gap-8" data-testid={`link-notice-${r.id}`}>
                <span className="font-mono text-sm text-muted-foreground">{fmtDate(r.date || r.createdAt)}</span>
                <span className="font-display text-2xl font-bold transition group-hover:translate-x-2 group-hover:text-scout dark:group-hover:text-signal">{L(r.title)}</span>
                <ArrowUpRight className="hidden h-6 w-6 transition group-hover:rotate-45 md:block" />
              </Link>
            </Reveal>
          ))}
        </div>
      ) : <EmptyState />}
    </Block>
  );
}

function HomeNews({ records }: { records: ContentRecord[] }) {
  const { L, t, fmtDate } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <Block id="home-news" className={cn(!isDark && "border-y border-border bg-slate-50/70")}>
      <SectionHead eyebrow={t("latest")} title={t("news")} href="/news" />
      {records.length ? (
        <div className="grid gap-6 md:grid-cols-2" data-testid="section-home-news">
          {records.map((r, i) => {
            const img = firstImage(r);
            return (
              <Reveal key={r.id} delay={i * 0.06}>
                <article
                  className={cn(
                    "flex h-full flex-col overflow-hidden rounded-3xl border bg-card transition duration-300 hover:-translate-y-1 hover:border-scout/60",
                    !isDark && "shadow-xs hover:shadow-md",
                  )}
                  data-testid={`card-news-${r.id}`}
                >
                  {img && (
                    <Link href={`/news/${r.id}`} className="block aspect-[16/9] overflow-hidden">
                      <img src={img} alt={L(r.title)} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                    </Link>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {r.date && (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {fmtDate(r.date)}
                        </span>
                      )}
                      {r.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {r.location}
                        </span>
                      )}
                    </div>
                    <Link href={`/news/${r.id}`} className="group">
                      <h3 className="font-display text-2xl font-bold leading-snug transition group-hover:text-scout dark:group-hover:text-signal">
                        {L(r.title)}
                      </h3>
                    </Link>
                    {L(r.subtitle) && (
                      <p className="mt-1.5 text-sm font-semibold text-scout dark:text-signal">{L(r.subtitle)}</p>
                    )}
                    {L(r.description) && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{L(r.description)}</p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                      <Link
                        href={`/news/${r.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-scout transition hover:underline dark:text-signal"
                        data-testid={`link-news-detail-${r.id}`}
                      >
                        {t("readMore")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      {r.sourceUrl && (
                        <a
                          href={r.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                            isDark
                              ? "border-paper/20 text-paper/85 hover:border-signal hover:text-signal"
                              : "border-border text-foreground/80 hover:border-scout hover:text-scout",
                          )}
                          data-testid={`link-news-source-${r.id}`}
                        >
                          {t("sourceLink")}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      ) : (
        <EmptyState />
      )}
    </Block>
  );
}

function HomeGallery({ records }: { records: ContentRecord[] }) {
  const { t, L } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const items = records.flatMap((r) => r.media.filter((m) => m.type === "image").map((m) => ({ m, r }))).slice(0, 7);
  return (
    <Block className={cn(isDark ? "bg-forest text-paper" : "border-y border-border bg-slate-50/70 text-foreground")}>
      <SectionHead eyebrow={t("photos")} title={t("gallery")} href="/gallery" dark={isDark} />
      {items.length ? (
        <div className="grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-4">
          {items.map(({ m, r }, i) => (
            <Reveal key={m.url + i} delay={i * 0.05} className={cn(i === 0 && "col-span-2 row-span-2", i === 3 && "md:row-span-2")}>
              <Link href={`/gallery/${r.id}`} className="group relative block h-full overflow-hidden rounded-2xl" data-testid={`link-gallery-${r.id}-${i}`}>
                <img src={m.url} alt={L(m.title) || L(r.title)} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-forest p-4 text-sm font-semibold text-paper transition group-hover:translate-y-0">{L(r.title)}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      ) : <EmptyState dark={isDark} />}
    </Block>
  );
}

function HomeContact() {
  const { data } = useSite();
  const { L, t } = useLang();
  const s = data?.settings;
  return (
    <Block>
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHead eyebrow={t("getInTouch")} title={t("contact")} />
          <Reveal delay={0.1}>
            <p className="flex items-start gap-3 text-lg"><MapPin className="mt-1 h-5 w-5 shrink-0 text-scout" />{L(s?.address) || L(DEFAULT_ADDRESS)}</p>
            {s?.email && <a href={`mailto:${s.email}`} className="link-underline font-display mt-6 inline-block break-all text-2xl font-bold text-scout dark:text-signal">{s.email}</a>}
          </Reveal>
        </div>
        <Reveal delay={0.1}><div className="rounded-[2rem] border bg-card p-6 md:p-10"><ContactForm /></div></Reveal>
      </div>
    </Block>
  );
}

export function HomePage() {
  const { data, isLoading, isError, refetch, error } = useSite();
  const { L, t } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const s = data?.settings;
  useSeo("", L(s?.heroDescription) || `${L(DEFAULT_NAME)} — ${L(DEFAULT_ADDRESS)}`);
  const baseOrder = (s?.sectionOrder?.length ? s.sectionOrder : DEFAULT_SECTION_ORDER).filter((x) => DEFAULT_SECTION_ORDER.includes(x));
  const order = baseOrder.includes("news")
    ? baseOrder
    : (() => {
        const next = [...baseOrder];
        const idx = next.indexOf("notices");
        if (idx >= 0) next.splice(idx + 1, 0, "news");
        else next.push("news");
        return next;
      })();
  const recs = data?.records || [];
  return (
    <>
      <Hero />
      <Stats />
      {isLoading && <div className="mx-auto max-w-7xl px-5 py-24 md:px-8"><SkeletonGrid n={3} /></div>}
      {isError && <div className="px-5 py-24"><ErrorState onRetry={() => refetch()} message={errorText(error)} /></div>}
      {data && order.map((k) => {
        switch (k) {
          case "about": return <HomeAbout key={k} records={recs} />;
          case "sections": return (
            <Block key={k} className={cn("relative overflow-hidden", isDark ? "bg-forest text-paper" : "border-y border-border bg-slate-50/80 text-foreground")}>
              <SectionHead eyebrow="Cub · Scout · Rover" title={t("sections")} href="/sections" dark={isDark} />
              <SectionCards />
            </Block>
          );
          case "leadership": return <HomeGrid key={k} kind="leadership" title={t("leadership")} href="/leadership" records={pick(recs, "leadership").slice(0, 4)} portrait />;
          case "activities": return <HomeGrid key={k} kind="activities" title={t("activities")} href="/activities" records={pick(recs, "activities", "date").slice(0, 3)} />;
          case "awards": return <HomeGrid key={k} kind="awards" title={t("awards")} href="/awards" records={pick(recs, "awards", "date").slice(0, 4)} portrait tinted />;
          case "learning": return <HomeGrid key={k} kind="learning" title={t("learning")} href="/learning" records={pick(recs, "learning", "date").slice(0, 3)} />;
          case "notices": return <HomeNotices key={k} records={pick(recs, "notices", "date").slice(0, 4)} />;
          case "news": return <HomeNews key={k} records={pick(recs, "news", "date").slice(0, 4)} />;
          case "gallery": return <HomeGallery key={k} records={pick(recs, "gallery")} />;
          case "contact": return <HomeContact key={k} />;
          default: return null;
        }
      })}
    </>
  );
}

/* ---------- Shared page bits ---------- */
type SiteQ = ReturnType<typeof useSiteState>;
function Wrap({ children }: { children: ReactNode }) {
  return <section className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-24">{children}</section>;
}
function Gate({ q, children }: { q: SiteQ; children: ReactNode }) {
  if (q.state === "loading") return <SkeletonGrid />;
  if (q.state === "error") return <ErrorState onRetry={() => q.refetch()} message={errorText(q.error)} />;
  return <>{children}</>;
}
function Filters({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  const { t } = useLang();
  if (!options.length) return null;
  return (
    <div className="scrollbar-none -mx-5 mb-10 flex gap-2 overflow-x-auto px-5 pb-1">
      {[{ value: "", label: t("all") }, ...options].map((o) => (
        <button key={o.value || "all"} onClick={() => onChange(o.value)} className={cn("shrink-0 rounded-full border-2 px-5 py-2 text-sm font-semibold transition", value === o.value ? "border-forest bg-forest text-signal dark:border-signal dark:bg-signal dark:text-forest" : "border-border hover:border-scout")} data-testid={`button-filter-${o.value || "all"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const LISTS = {
  leadership: { key: "leadership", seo: "Leaders and unit guides of Mouchak Open Scout Group.", eyebrow: { en: "People who guide us", bn: "যারা আমাদের পথ দেখান" } },
  activities: { key: "activities", seo: "Camps, community service, training and outdoor activities of Mouchak Open Scout Group.", eyebrow: { en: "In the field", bn: "মাঠে-ময়দানে" } },
  awards: { key: "awards", seo: "Award achievers of Mouchak Open Scout Group.", eyebrow: { en: "Recognition", bn: "স্বীকৃতি" } },
  learning: { key: "learning", seo: "Learning and development resources, videos and trainings.", eyebrow: { en: "Grow every day", bn: "প্রতিদিন শেখা" } },
  gallery: { key: "gallery", seo: "Photo and video albums of Mouchak Open Scout Group.", eyebrow: { en: "Albums", bn: "অ্যালবাম" } },
  notices: { key: "notices", seo: "Official notices and downloadable PDF circulars.", eyebrow: { en: "Official updates", bn: "অফিসিয়াল আপডেট" } },
} as const;
type ListKind = keyof typeof LISTS;

export function ListPage({ kind }: { kind: Exclude<ListKind, "notices"> }) {
  const q = useSiteState();
  const { t, L } = useLang();
  const cat = useCategoryLabel();
  const [filter, setFilter] = useState("");
  const cfg = LISTS[kind];
  useSeo(t(cfg.key), cfg.seo);
  const all = pick(q.records, kind, kind === "leadership" ? "order" : "date");
  const portrait = kind === "leadership" || kind === "awards";
  const options = useMemo(() => {
    if (kind === "activities") return ACTIVITY_CATS.map((c) => ({ value: c.value, label: t(c.key) }));
    if (portrait) return [];
    return Array.from(new Set(all.map((r) => r.category).filter((c): c is string => !!c))).map((c) => ({ value: c, label: cat(c) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, q.records, t]);
  const shown = filter ? all.filter((r) => r.category === filter) : all;
  return (
    <>
      <PageHero eyebrow={L(cfg.eyebrow)} title={t(cfg.key)} />
      <Wrap>
        <Gate q={q}>
          <Filters options={options} value={filter} onChange={setFilter} />
          {shown.length ? (
            <div className={cn("grid gap-6 sm:grid-cols-2", portrait ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
              {shown.map((r, i) => <RecordCard key={r.id} r={r} index={i} variant={portrait ? "portrait" : "default"} />)}
            </div>
          ) : <EmptyState />}
        </Gate>
      </Wrap>
    </>
  );
}

export function NoticesPage() {
  const q = useSiteState();
  const { t, L, fmtDate, num } = useLang();
  useSeo(t("notices"), LISTS.notices.seo);
  const list = pick(q.records, "notices", "date");
  return (
    <>
      <PageHero eyebrow={L(LISTS.notices.eyebrow)} title={t("notices")} />
      <Wrap>
        <Gate q={q}>
          {list.length ? (
            <div className="space-y-4">
              {list.map((r, i) => {
                const pdf = r.media.find((m) => m.type === "pdf");
                const d = new Date(r.date || r.createdAt);
                const ok = !Number.isNaN(d.getTime());
                return (
                  <Reveal key={r.id} delay={Math.min(i, 5) * 0.05}>
                    <div className="group grid gap-5 rounded-3xl border bg-card p-5 transition hover:border-scout md:grid-cols-[96px_1fr_auto] md:items-center md:p-6" data-testid={`card-notice-${r.id}`}>
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl bg-forest text-paper">
                        <span className="font-display text-3xl font-extrabold text-signal">{ok ? num(d.getDate()) : "--"}</span>
                        <span className="font-mono text-[10px] uppercase tracking-widest">{ok ? fmtDate(r.date || r.createdAt).split(" ").slice(1).join(" ") : ""}</span>
                      </div>
                      <Link href={`/notices/${r.id}`} className="min-w-0">
                        {i === 0 && <span className="mb-2 inline-block rounded-full bg-signal px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-forest">{t("latest")}</span>}
                        <h3 className="font-display text-2xl font-bold group-hover:text-scout dark:group-hover:text-signal">{L(r.title)}</h3>
                        {L(r.description) && <p className="mt-1 line-clamp-2 text-muted-foreground">{L(r.description)}</p>}
                      </Link>
                      <div className="flex gap-2">
                        {pdf && (
                          <a href={pdf.url} download className="inline-flex items-center gap-2 rounded-full bg-signal px-4 py-2.5 text-sm font-bold text-forest" data-testid={`link-notice-download-${r.id}`}>
                            <Download className="h-4 w-4" />PDF
                          </a>
                        )}
                        <Link href={`/notices/${r.id}`} className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition group-hover:rotate-45 group-hover:border-scout" aria-label={t("readMore")}>
                          <ArrowUpRight className="h-5 w-5" />
                        </Link>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : <EmptyState />}
        </Gate>
      </Wrap>
    </>
  );
}

export function NewsPage() {
  const q = useSiteState();
  const { t, L, fmtDate } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  useSeo(t("news"), "Latest Bangladesh Scouts and World Scouting news and updates from Mouchak Open Scout Group.");
  const list = pick(q.records, "news", "date");
  return (
    <>
      <PageHero
        eyebrow={L({ en: "Bangladesh Scouts & World Scouting", bn: "বাংলাদেশ স্কাউটস ও বিশ্ব স্কাউটিং" })}
        title={t("news")}
        description={L({
          en: "Verified news, official bulletins, training courses and milestones from Bangladesh Scouts and World Scouting.",
          bn: "বাংলাদেশ স্কাউটস ও বিশ্ব স্কাউটিং-এর যাচাইকৃত সংবাদ, অফিশিয়াল বুলেটিন, প্রশিক্ষণ কোর্স ও গুরুত্বপূর্ণ অর্জনসমূহ।",
        })}
      />
      <Wrap>
        <Gate q={q}>
          {list.length ? (
            <div className="grid gap-6 md:grid-cols-2" data-testid="list-news">
              {list.map((r, i) => {
                const img = firstImage(r);
                return (
                  <Reveal key={r.id} delay={Math.min(i, 5) * 0.05}>
                    <article
                      className={cn(
                        "flex h-full flex-col overflow-hidden rounded-3xl border bg-card transition duration-300 hover:-translate-y-1 hover:border-scout/60",
                        !isDark && "shadow-xs hover:shadow-md",
                      )}
                      data-testid={`card-news-page-${r.id}`}
                    >
                      {img && (
                        <Link href={`/news/${r.id}`} className="block aspect-[16/9] overflow-hidden">
                          <img src={img} alt={L(r.title)} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                        </Link>
                      )}
                      <div className="flex flex-1 flex-col p-6 md:p-7">
                        <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                          {r.date && (
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5" />
                              {fmtDate(r.date)}
                            </span>
                          )}
                          {r.location && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5" />
                              {r.location}
                            </span>
                          )}
                          {r.category && (
                            <span className="rounded-full bg-scout/10 px-2.5 py-0.5 text-[10px] font-semibold text-scout dark:bg-signal/15 dark:text-signal">
                              {r.category}
                            </span>
                          )}
                        </div>
                        <Link href={`/news/${r.id}`} className="group">
                          <h2 className="font-display text-2xl font-bold leading-snug transition group-hover:text-scout dark:group-hover:text-signal">
                            {L(r.title)}
                          </h2>
                        </Link>
                        {L(r.subtitle) && (
                          <p className="mt-1.5 text-sm font-semibold text-scout dark:text-signal">{L(r.subtitle)}</p>
                        )}
                        {L(r.description) && (
                          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{L(r.description)}</p>
                        )}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                          <Link
                            href={`/news/${r.id}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-scout transition hover:underline dark:text-signal"
                          >
                            {t("readMore")}
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                          {r.sourceUrl && (
                            <a
                              href={r.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5",
                                isDark ? "bg-signal text-forest" : "bg-scout text-white hover:bg-scout/90",
                              )}
                              data-testid={`link-news-page-source-${r.id}`}
                            >
                              {t("sourceLink")}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <EmptyState />
          )}
        </Gate>
      </Wrap>
    </>
  );
}

export function DetailPage({ kind, back, label }: { kind: string; back: string; label: DictKey }) {
  const params = useParams<{ id: string }>();
  const q = useSiteState();
  const { L, t } = useLang();
  const r = q.records.find((x) => x.id === params.id && x.kind === kind && x.published !== false);
  useSeo(r ? L(r.title) : t(label), r ? L(r.description) || `${L(r.title)} — ${t(label)}` : `${t(label)} — Mouchak Open Scout Group`);
  if (q.state !== "ready") return <div className="pt-32"><Wrap><Gate q={q}>{null}</Gate></Wrap></div>;
  if (!r)
    return (
      <div className="pt-32">
        <Wrap>
          <EmptyState title={t("notFound")} body="" />
          <div className="mt-6 text-center"><Link href={back} className="font-semibold text-scout underline">{t("back")}</Link></div>
        </Wrap>
      </div>
    );
  return <RecordDetail r={r} backHref={back} backLabel={t(label)} eyebrow={t(label)} />;
}

/* ---------- About ---------- */
function AboutItem({ r, hideTitle }: { r: ContentRecord; hideTitle?: boolean }) {
  const { L } = useLang();
  return (
    <Reveal>
      <div id={r.id} className="scroll-mt-28">
        {!hideTitle && <h3 className="font-display text-2xl font-bold md:text-3xl">{L(r.title)}</h3>}
        {L(r.subtitle) && <p className="mt-1 font-semibold text-scout dark:text-signal">{L(r.subtitle)}</p>}
        {L(r.description) && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-foreground/85">{L(r.description)}</p>}
        {L(r.details) && <div className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">{L(r.details)}</div>}
        {r.media.length > 0 && <div className="mt-8"><MediaGallery media={r.media} /></div>}
      </div>
    </Reveal>
  );
}

export function AboutPage() {
  const q = useSiteState();
  const { t, L } = useLang();
  useSeo(t("about"), "Mission, vision, history, Scout Promise and Law, values and objectives of Mouchak Open Scout Group.");
  const recs = pick(q.records, "about");
  const groups = ABOUT_CATS.map((c) => ({ c, items: recs.filter((r) => (r.category || "") === c.value) })).filter((g) => g.items.length);
  const rest = recs.filter((r) => !ABOUT_CATS.some((c) => c.value === r.category));
  return (
    <>
      <PageHero eyebrow={t("motto")} title={t("about")} />
      <Wrap>
        <Gate q={q}>
          {recs.length === 0 ? <EmptyState /> : (
            <div className="space-y-24">
              {groups.map(({ c, items }, i) => (
                <section key={c.value} className="grid gap-10 lg:grid-cols-[280px_1fr]" data-testid={`section-about-${c.value}`}>
                  <div>
                    <div className="lg:sticky lg:top-28">
                      <span className="font-mono text-sm text-scout dark:text-signal">{String(i + 1).padStart(2, "0")}</span>
                      <h2 className="font-display mt-2 text-3xl font-extrabold md:text-4xl">{t(c.key)}</h2>
                      <div className="mt-4 h-1 w-16 bg-signal" />
                    </div>
                  </div>
                  <div className="space-y-12">{items.map((r) => <AboutItem key={r.id} r={r} />)}</div>
                </section>
              ))}
              {rest.map((r) => (
                <section key={r.id} className="grid gap-10 lg:grid-cols-[280px_1fr]">
                  <div><h2 className="font-display text-3xl font-extrabold">{L(r.title)}</h2></div>
                  <AboutItem r={r} hideTitle />
                </section>
              ))}
            </div>
          )}
        </Gate>
      </Wrap>
    </>
  );
}

/* ---------- Sections ---------- */
export function SectionsPage() {
  const { t, L } = useLang();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  useSeo(t("sections"), "Cub Scout, Scout and Rover Scout sections of Mouchak Open Scout Group.");
  return (
    <>
      <PageHero
        eyebrow="Cub · Scout · Rover"
        title={t("sections")}
        description={L({ en: "Three sections, one promise. Choose a section to see its people, activities and moments.", bn: "তিনটি শাখা, একটি প্রতিজ্ঞা। শাখা বেছে নিয়ে এর সদস্য, কার্যক্রম ও মুহূর্তগুলো দেখুন।" })}
      />
      <section className={cn("pb-24", isDark ? "bg-forest" : "bg-white pt-16")}><div className="mx-auto max-w-7xl px-5 md:px-8"><SectionCards /></div></section>
    </>
  );
}

export function SectionPage({ kind }: { kind: "cub" | "scout" | "rover" }) {
  const q = useSiteState();
  const { t, L } = useLang();
  const mottoKey = `${kind}Motto` as DictKey;
  const card = useSectionRecord(kind);
  const title = L(card?.title) || t(kind);
  const motto = L(card?.subtitle) || t(mottoKey);
  useSeo(title, `${title} section of Mouchak Open Scout Group — ${motto}.`);
  const recs = pick(q.records, kind);
  const coverRec = recs.find((r) => r.category === "cover" && firstImage(r)) || recs.find((r) => r.category === "intro" && firstImage(r));
  const cover = firstImage(card) || firstImage(coverRec);
  const photos = recs.flatMap((r) => r.media.filter((m) => m.type !== "pdf"));
  const lb = useLightbox();
  const groups = SECTION_CATS.filter((c) => c.value !== "photos").map((c) => ({ c, items: recs.filter((r) => r.category === c.value) })).filter((g) => g.items.length);
  const other = recs.filter((r) => !SECTION_CATS.some((c) => c.value === r.category) && r.category !== "cover");
  return (
    <>
      <PageHero eyebrow={`"${motto}"`} title={title}>
        {cover && <Reveal delay={0.2}><img src={cover} alt={title} className="mt-12 max-h-[60vh] w-full rounded-[2rem] object-cover" data-testid="img-section-cover" /></Reveal>}
      </PageHero>
      <Wrap>
        <Gate q={q}>
          {recs.length === 0 ? <EmptyState /> : (
            <div className="space-y-20">
              {groups.map(({ c, items }) => (
                <section key={c.value}>
                  <div className="mb-8 flex items-center gap-4"><Eyebrow>{t(c.key)}</Eyebrow><span className="h-px flex-1 bg-border" /></div>
                  {c.value === "intro" ? (
                    <div className="space-y-6">
                      {items.map((r) => (
                        <div key={r.id}>
                          <h2 className="font-display text-3xl font-extrabold md:text-5xl">{L(r.title)}</h2>
                          <p className="mt-4 max-w-3xl text-xl leading-relaxed text-foreground/80">{L(r.description)}</p>
                          {L(r.details) && <p className="mt-4 max-w-3xl whitespace-pre-line text-muted-foreground">{L(r.details)}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((r, i) => <RecordCard key={r.id} r={r} index={i} variant={c.value === "members" ? "portrait" : "default"} />)}
                    </div>
                  )}
                </section>
              ))}
              {other.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{other.map((r, i) => <RecordCard key={r.id} r={r} index={i} />)}</div>
              )}
              {photos.length > 0 && (
                <section>
                  <div className="mb-8 flex items-center gap-4"><Eyebrow>{t("photos")}</Eyebrow><span className="h-px flex-1 bg-border" /></div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {photos.map((m, i) => (
                      <button key={m.url + i} onClick={() => lb.open(i)} className="group relative aspect-square overflow-hidden rounded-2xl bg-forest" data-testid={`button-section-photo-${i}`}>
                        {m.type === "image" ? (
                          <img src={m.url} alt={L(m.title)} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                        ) : <span className="flex h-full items-center justify-center font-mono text-xs text-signal">VIDEO</span>}
                        {L(m.title) && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest p-3 text-left text-xs font-semibold text-paper opacity-0 transition group-hover:opacity-100">{L(m.title)}</span>}
                      </button>
                    ))}
                  </div>
                  <Lightbox items={photos} index={lb.index} onClose={lb.close} onIndex={lb.setIndex} />
                </section>
              )}
            </div>
          )}
        </Gate>
        <div className="mt-20 flex flex-wrap gap-3">
          {(["cub", "scout", "rover"] as const).filter((k) => k !== kind).map((k) => (
            <Link key={k} href={`/sections/${k}`} className="inline-flex items-center gap-2 rounded-full border-2 px-6 py-3 font-semibold transition hover:border-scout" data-testid={`link-other-section-${k}`}>
              {t(k)}<ArrowUpRight className="h-4 w-4" />
            </Link>
          ))}
          <Link href="/join" className="inline-flex items-center gap-2 rounded-full bg-signal px-6 py-3 font-bold text-forest" data-testid="link-section-join">{t("join")}</Link>
        </div>
      </Wrap>
    </>
  );
}

/* ---------- Forms ---------- */
const MSG = {
  min2: { en: "Please enter at least 2 characters.", bn: "কমপক্ষে ২টি অক্ষর লিখুন।" },
  min5: { en: "Please enter a valid phone number (5+ characters).", bn: "সঠিক ফোন নম্বর দিন।" },
  msg: { en: "Message must be at least 5 characters.", bn: "বার্তা কমপক্ষে ৫ অক্ষরের হতে হবে।" },
  email: { en: "Please enter a valid email address.", bn: "সঠিক ইমেইল ঠিকানা দিন।" },
  required: { en: "This field is required.", bn: "এই ঘরটি পূরণ করা আবশ্যক।" },
  age: { en: "Age must be between 6 and 25.", bn: "বয়স ৬ থেকে ২৫ এর মধ্যে হতে হবে।" },
} as const;
type MsgKey = keyof typeof MSG;
const inputCls = "w-full rounded-2xl border-2 border-border bg-background px-4 py-3.5 text-base outline-none transition placeholder:text-muted-foreground/60 focus:border-scout focus:ring-4 focus:ring-scout/15";

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  const { lang } = useLang();
  return (
    <label className="block">
      <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-destructive">{MSG[error as MsgKey]?.[lang] || error}</span>}
    </label>
  );
}

function Success({ res, onReset }: { res: SubmissionResult; onReset: () => void }) {
  const { t } = useLang();
  return (
    <div className="rounded-3xl border-2 border-scout bg-card p-8 text-center" data-testid="status-submission">
      <CheckCircle2 className="mx-auto h-12 w-12 text-scout" />
      <p className="font-display mt-4 text-2xl font-bold">{t("saved")}</p>
      <p className={cn("mx-auto mt-3 flex max-w-md items-start justify-center gap-2 text-sm", res.emailSent ? "text-scout" : "text-muted-foreground")} data-testid="status-email">
        {res.emailSent ? <Mail className="mt-0.5 h-4 w-4 shrink-0" /> : <MailWarning className="mt-0.5 h-4 w-4 shrink-0" />}
        {t(res.emailSent ? "emailOk" : "emailFail")}
      </p>
      <button onClick={onReset} className="mt-6 rounded-full border px-5 py-2 text-sm font-semibold hover:border-scout" data-testid="button-send-another">{t("sendAnother")}</button>
    </div>
  );
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()));

const contactSchema = z.object({
  name: z.string().trim().min(2, "min2").max(150),
  email: z.string().trim().email("email").max(254),
  phone: z.string().trim().max(40),
  subject: z.string().trim().min(2, "min2").max(200),
  message: z.string().trim().min(5, "msg").max(10000),
  website: z.string().max(0).optional(),
});
type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const { t } = useLang();
  const [res, setRes] = useState<SubmissionResult | null>(null);
  const [reqId, setReqId] = useState(newId);
  const m = useSubmitContact();
  const f = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: { name: "", email: "", phone: "", subject: "", message: "", website: "" } });
  const e = f.formState.errors;
  if (res) return <Success res={res} onReset={() => { setRes(null); setReqId(newId()); f.reset(); }} />;
  return (
    <form onSubmit={f.handleSubmit((v) => m.mutate({ data: { ...v, requestId: reqId } }, { onSuccess: setRes }))} className="grid gap-5 sm:grid-cols-2" noValidate data-testid="form-contact">
      <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...f.register("website")} />
      <Field label={t("name")} error={e.name?.message}><input className={inputCls} {...f.register("name")} data-testid="input-name" /></Field>
      <Field label={t("email")} error={e.email?.message}><input type="email" className={inputCls} {...f.register("email")} data-testid="input-email" /></Field>
      <Field label={t("phone")} error={e.phone?.message}><input type="tel" className={inputCls} {...f.register("phone")} data-testid="input-phone" /></Field>
      <Field label={t("subject")} error={e.subject?.message}><input className={inputCls} {...f.register("subject")} data-testid="input-subject" /></Field>
      <div className="sm:col-span-2"><Field label={t("message")} error={e.message?.message}><textarea rows={5} className={inputCls} {...f.register("message")} data-testid="input-message" /></Field></div>
      {m.isError && <p className="text-sm text-destructive sm:col-span-2" data-testid="status-error">{errorText(m.error)}</p>}
      <button disabled={m.isPending} className="shine inline-flex h-14 items-center justify-center gap-2 rounded-full bg-forest px-8 font-bold text-signal transition hover:-translate-y-0.5 disabled:opacity-60 sm:col-span-2 sm:justify-self-start dark:bg-signal dark:text-forest" data-testid="button-submit-contact">
        <Send className="h-4 w-4" />{m.isPending ? t("sending") : t("send")}
      </button>
    </form>
  );
}

export function ContactPage() {
  const { data } = useSite();
  const { L, t } = useLang();
  const s = data?.settings;
  useSeo(t("contact"), `Contact ${L(DEFAULT_NAME)} — ${L(s?.address) || L(DEFAULT_ADDRESS)}`);
  const Row = ({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) => (
    <div className="flex gap-4 border-b pb-6">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest text-signal">{icon || <Tri size={12} />}</span>
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
        <div className="font-display mt-1 text-lg font-semibold">{value}</div>
      </div>
    </div>
  );
  return (
    <>
      <PageHero eyebrow={t("getInTouch")} title={t("contact")} />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal>
          <div className="space-y-6">
            <Row label={L({ en: "Organization", bn: "সংগঠন" })} value={L(s?.name) || L(DEFAULT_NAME)} />
            <Row label={t("address")} value={L(s?.address) || L(DEFAULT_ADDRESS)} icon={<MapPin className="h-5 w-5" />} />
            {s?.email && <Row label={t("email")} value={<a href={`mailto:${s.email}`} className="link-underline break-all" data-testid="link-email">{s.email}</a>} icon={<Mail className="h-5 w-5" />} />}
          </div>
        </Reveal>
        <Reveal delay={0.1}><div className="rounded-[2rem] border bg-card p-6 md:p-10"><ContactForm /></div></Reveal>
      </section>
    </>
  );
}

const joinSchema = z.object({
  section: z.enum(["cub", "scout", "rover"], { message: "required" }),
  name: z.string().trim().min(2, "min2").max(150),
  age: z.coerce.number({ message: "age" }).int("age").min(6, "age").max(25, "age"),
  phone: z.string().trim().min(5, "min5").max(40),
  email: z.string().trim().max(254).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "email"),
  address: z.string().trim().min(3, "required").max(1000),
  message: z.string().trim().max(10000),
  website: z.string().max(0).optional(),
});
type JoinValues = z.input<typeof joinSchema>;

export function JoinPage() {
  const { t, L } = useLang();
  const [res, setRes] = useState<SubmissionResult | null>(null);
  const [reqId, setReqId] = useState(newId);
  const m = useSubmitApplication();
  useSeo(t("join"), "Apply to join the Cub, Scout or Rover section of Mouchak Open Scout Group, Kaliakair, Gazipur.");
  const f = useForm<JoinValues>({ resolver: zodResolver(joinSchema), defaultValues: { name: "", email: "", phone: "", message: "", address: "", website: "", age: "" as unknown as number } });
  const e = f.formState.errors;
  const sel = f.watch("section");
  const opts = [{ v: "cub", k: "cub", motto: "cubMotto" }, { v: "scout", k: "scout", motto: "scoutMotto" }, { v: "rover", k: "rover", motto: "roverMotto" }] as const;
  return (
    <>
      <PageHero eyebrow={t("motto")} title={t("join")} description={L({ en: "Tell us a little about yourself. The group reviews every application personally.", bn: "আপনার সম্পর্কে কিছু জানান। দল প্রতিটি আবেদন নিজে পর্যালোচনা করে।" })} />
      <section className="mx-auto max-w-4xl px-5 py-20 md:px-8">
        {res ? <Success res={res} onReset={() => { setRes(null); setReqId(newId()); f.reset(); }} /> : (
          <form
            onSubmit={f.handleSubmit((v) => {
              const p = joinSchema.parse(v);
              m.mutate({ data: { ...p, website: p.website || "", requestId: reqId } }, { onSuccess: setRes });
            })}
            noValidate className="space-y-10" data-testid="form-join"
          >
            <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...f.register("website")} />
            <div>
              <Eyebrow>{t("section")}</Eyebrow>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {opts.map((o, i) => (
                  <button key={o.v} type="button" onClick={() => f.setValue("section", o.v, { shouldValidate: true })} className={cn("group relative overflow-hidden rounded-3xl border-2 p-6 text-left transition", sel === o.v ? "border-scout bg-forest text-paper" : "border-border bg-card hover:border-scout/50")} data-testid={`button-section-${o.v}`}>
                    <span className="font-mono text-xs text-signal">0{i + 1}</span>
                    <p className="font-display mt-6 text-2xl font-bold">{t(o.k)}</p>
                    <p className={cn("text-sm", sel === o.v ? "text-paper/70" : "text-muted-foreground")}>{t(o.motto)}</p>
                  </button>
                ))}
              </div>
              {e.section && <p className="mt-2 text-sm text-destructive">{L(MSG.required)}</p>}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")} error={e.name?.message}><input className={inputCls} {...f.register("name")} data-testid="input-name" /></Field>
              <Field label={t("age")} error={e.age?.message}><input type="number" min={6} max={25} className={inputCls} {...f.register("age")} data-testid="input-age" /></Field>
              <Field label={t("phone")} error={e.phone?.message}><input type="tel" className={inputCls} {...f.register("phone")} data-testid="input-phone" /></Field>
              <Field label={t("email")} error={e.email?.message}><input type="email" className={inputCls} {...f.register("email")} data-testid="input-email" /></Field>
              <div className="sm:col-span-2"><Field label={t("address")} error={e.address?.message}><input className={inputCls} {...f.register("address")} data-testid="input-address" /></Field></div>
              <div className="sm:col-span-2"><Field label={t("message")} error={e.message?.message}><textarea rows={5} className={inputCls} {...f.register("message")} data-testid="input-message" /></Field></div>
            </div>
            {m.isError && <p className="text-sm text-destructive" data-testid="status-error">{errorText(m.error)}</p>}
            <button disabled={m.isPending} className="shine inline-flex h-14 items-center gap-2 rounded-full bg-signal px-10 font-bold text-forest transition hover:-translate-y-0.5 disabled:opacity-60" data-testid="button-submit-application">
              <Send className="h-4 w-4" />{m.isPending ? t("sending") : t("apply")}
            </button>
          </form>
        )}
      </section>
    </>
  );
}

export function NotFoundPage() {
  const { L, t } = useLang();
  useSeo("404", "This page does not exist.");
  return (
    <section className="relative flex min-h-[80dvh] items-center justify-center overflow-hidden bg-forest px-5 pt-24 text-center text-paper">
      <Topo className="absolute inset-0 h-full w-full text-scout/30" />
      <div className="relative">
        <p className="font-display text-[28vw] font-extrabold leading-none text-signal md:text-[12rem]">404</p>
        <h1 className="font-display text-3xl font-bold">{L({ en: "Off the trail.", bn: "পথ হারিয়ে গেছে।" })}</h1>
        <p className="mt-3 text-paper/60">{L({ en: "This page does not exist. Let the compass take you home.", bn: "এই পাতাটি নেই। কম্পাস আপনাকে হোমে নিয়ে যাবে।" })}</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-signal px-8 font-bold text-forest" data-testid="link-home">{t("home")}</Link>
      </div>
    </section>
  );
}
