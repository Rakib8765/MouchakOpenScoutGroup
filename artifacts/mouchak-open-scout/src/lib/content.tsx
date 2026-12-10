import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  useGetSite,
  getGetSiteQueryKey,
  type ContentRecord,
  type MediaItem,
} from "@workspace/api-client-react";
import { useLang, type DictKey } from "./i18n";

export function useSite() {
  return useGetSite({
    query: {
      queryKey: getGetSiteQueryKey(),
      refetchOnMount: "always",
      refetchInterval: 30000,
      staleTime: 5000,
    },
  });
}

export function useSiteState() {
  const q = useSite();
  const state: "loading" | "error" | "ready" = q.isLoading
    ? "loading"
    : q.isError
      ? "error"
      : "ready";
  return { ...q, state, records: q.data?.records ?? [] };
}

const byOrder = (a: ContentRecord, b: ContentRecord) =>
  a.sortOrder - b.sortOrder ||
  (b.createdAt || "").localeCompare(a.createdAt || "");
const byDate = (a: ContentRecord, b: ContentRecord) =>
  a.sortOrder - b.sortOrder ||
  (b.date || b.createdAt || "").localeCompare(a.date || a.createdAt || "");

export function pick(
  records: ContentRecord[] | undefined,
  kind: string,
  mode: "order" | "date" = "order",
) {
  return (records || [])
    .filter((r) => r.kind === kind && r.published !== false)
    .sort(mode === "date" ? byDate : byOrder);
}

export const firstImage = (r?: ContentRecord) =>
  r?.media?.find((m) => m.type === "image")?.url;

export function youtubeId(url: string) {
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{6,})/,
  );
  return m ? m[1] : null;
}
export const isVideo = (m: MediaItem) => m.type === "video";

export function recordHref(r: ContentRecord) {
  switch (r.kind) {
    case "cub":
    case "scout":
    case "rover":
      return `/sections/${r.kind}/${r.id}`;
    case "about":
      return `/about#${r.id}`;
    case "sections":
      return `/sections/${r.slug || ""}`;
    default:
      return `/${r.kind}/${r.id}`;
  }
}

export const ACTIVITY_CATS: { value: string; key: DictKey }[] = [
  { value: "outdoor", key: "catOutdoor" },
  { value: "community", key: "catCommunity" },
  { value: "camping", key: "catCamping" },
  { value: "leadership", key: "catLeadership" },
  { value: "training", key: "catTraining" },
  { value: "social", key: "catSocial" },
  { value: "other", key: "catOther" },
];
export const ABOUT_CATS: { value: string; key: DictKey }[] = [
  { value: "intro", key: "intro" },
  { value: "mission", key: "mission" },
  { value: "vision", key: "vision" },
  { value: "history", key: "history" },
  { value: "promise", key: "promise" },
  { value: "values", key: "values" },
  { value: "objectives", key: "objectives" },
];
export const SECTION_CATS: { value: string; key: DictKey }[] = [
  { value: "intro", key: "intro" },
  { value: "members", key: "members" },
  { value: "activities", key: "activities" },
  { value: "achievements", key: "achievements" },
  { value: "photos", key: "photos" },
];
export const DEFAULT_SECTION_ORDER = [
  "about",
  "sections",
  "leadership",
  "activities",
  "awards",
  "learning",
  "notices",
  "news",
  "gallery",
  "contact",
];
export const DEFAULT_NAV = [
  { path: "/", label: { en: "Home", bn: "হোম" } },
  { path: "/about", label: { en: "About Us", bn: "আমাদের সম্পর্কে" } },
  {
    path: "/leadership",
    label: { en: "Our Leadership", bn: "আমাদের নেতৃত্ব" },
  },
  { path: "/sections", label: { en: "Scout Sections", bn: "স্কাউট শাখা" } },
  { path: "/activities", label: { en: "Activities", bn: "কার্যক্রম" } },
  { path: "/gallery", label: { en: "Gallery", bn: "গ্যালারি" } },
  { path: "/notices", label: { en: "Notice Board", bn: "নোটিশ বোর্ড" } },
  { path: "/news", label: { en: "Scout News", bn: "স্কাউট খবর" } },
  { path: "/contact", label: { en: "Contact Us", bn: "যোগাযোগ" } },
];

export function useCategoryLabel() {
  const { t } = useLang();
  return (v?: string) => {
    if (!v) return "";
    const all = [...ACTIVITY_CATS, ...ABOUT_CATS, ...SECTION_CATS];
    const f = all.find((c) => c.value === v);
    return f ? t(f.key) : v;
  };
}

/** Sets a unique title + meta description per page. */
export function useSeo(title: string, description?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | Mouchak Open Scout Group`
      : "MouchakOpenScoutGroup | Mouchak Open Scout Group - Gazipur, Bangladesh";
    if (description) {
      let m = document.head.querySelector('meta[name="description"]');
      if (!m) {
        m = document.createElement("meta");
        m.setAttribute("name", "description");
        document.head.appendChild(m);
      }
      m.setAttribute("content", description.slice(0, 300));
      let og = document.head.querySelector('meta[property="og:title"]');
      if (!og) {
        og = document.createElement("meta");
        og.setAttribute("property", "og:title");
        document.head.appendChild(og);
      }
      og.setAttribute("content", document.title);
    }
  }, [title, description]);
}

/* Theme */
type ThemeCtx = {
  theme: "light" | "dark";
  toggle: () => void;
  applyDefault: (t?: string) => void;
};
const ThemeContext = createContext<ThemeCtx | null>(null);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof localStorage !== "undefined" && localStorage.getItem("mosg-theme") === "dark"
      ? "dark"
      : "light",
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  const value: ThemeCtx = {
    theme,
    toggle: () =>
      setTheme((o) => {
        const n = o === "dark" ? "light" : "dark";
        localStorage.setItem("mosg-theme", n);
        return n;
      }),
    applyDefault: () => {
      // First visit always defaults to Sun ("light" clean white design);
      // explicit visitor choices in localStorage are respected across reloads.
    },
  };
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
export function useTheme() {
  const c = useContext(ThemeContext);
  if (!c) throw new Error("useTheme outside provider");
  return c;
}

export function errorText(e: unknown): string {
  if (!e) return "";
  const d = (e as { data?: { error?: unknown; message?: unknown } }).data;
  if (d && typeof d.error === "string") return d.error;
  if (d && typeof d.message === "string") return d.message;
  return e instanceof Error ? e.message : String(e);
}
