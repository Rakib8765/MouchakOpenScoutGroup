import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { LocalizedText } from "@workspace/api-client-react";

export type Lang = "en" | "bn";
type Entry = { en: string; bn: string };

export const DICT = {
  home: { en: "Home", bn: "হোম" },
  about: { en: "About Us", bn: "আমাদের সম্পর্কে" },
  leadership: { en: "Our Leadership", bn: "আমাদের নেতৃত্ব" },
  sections: { en: "Scout Sections", bn: "স্কাউট শাখা" },
  activities: { en: "Activities", bn: "কার্যক্রম" },
  awards: { en: "Award Achievers", bn: "অ্যাওয়ার্ড অর্জনকারী" },
  learning: { en: "Learning & Development", bn: "শিক্ষা ও উন্নয়ন" },
  gallery: { en: "Gallery", bn: "গ্যালারি" },
  notices: { en: "Notice Board", bn: "নোটিশ বোর্ড" },
  news: { en: "Scout News", bn: "স্কাউট খবর" },
  sourceLink: { en: "Read original source", bn: "মূল সূত্র দেখুন" },
  officialSource: { en: "Official Source", bn: "অফিশিয়াল সূত্র" },
  contact: { en: "Contact Us", bn: "যোগাযোগ" },
  join: { en: "Join With Us", bn: "আমাদের সাথে যোগ দিন" },
  explore: { en: "Explore More", bn: "আরও দেখুন" },
  viewAll: { en: "View all", bn: "সব দেখুন" },
  readMore: { en: "Open details", bn: "বিস্তারিত দেখুন" },
  back: { en: "Back", bn: "ফিরে যান" },
  motto: { en: "Be Prepared", bn: "সদা প্রস্তুত" },
  cub: { en: "Cub Scout", bn: "কাব স্কাউট" },
  scout: { en: "Scout", bn: "স্কাউট" },
  rover: { en: "Rover Scout", bn: "রোভার স্কাউট" },
  cubMotto: { en: "Do your best", bn: "যথাসাধ্য চেষ্টা করা" },
  scoutMotto: { en: "Be prepared", bn: "সদা প্রস্তুত" },
  roverMotto: { en: "Service", bn: "সেবা" },
  statActive: { en: "Active Scouts", bn: "সক্রিয় স্কাউট" },
  statCamps: { en: "Successful Camps", bn: "সফল ক্যাম্প" },
  statService: { en: "Community Service Events", bn: "সমাজসেবা কার্যক্রম" },
  statAch: { en: "Achievements", bn: "অর্জন" },
  emptyTitle: { en: "This page is waiting for its first story", bn: "এই পাতাটি প্রথম গল্পের অপেক্ষায়" },
  emptyBody: { en: "Content will appear here as soon as the group publishes it.", bn: "দল প্রকাশ করলেই এখানে তথ্য দেখা যাবে।" },
  loadError: { en: "We could not load the website content.", bn: "ওয়েবসাইটের তথ্য লোড করা যায়নি।" },
  retry: { en: "Try again", bn: "আবার চেষ্টা করুন" },
  all: { en: "All", bn: "সব" },
  date: { en: "Date", bn: "তারিখ" },
  location: { en: "Location", bn: "স্থান" },
  category: { en: "Category", bn: "বিভাগ" },
  download: { en: "Download PDF", bn: "PDF ডাউনলোড" },
  openPdf: { en: "Open PDF", bn: "PDF খুলুন" },
  media: { en: "Photos & Media", bn: "ছবি ও মিডিয়া" },
  details: { en: "Details", bn: "বিস্তারিত" },
  notFound: { en: "This record is not available.", bn: "এই তথ্যটি পাওয়া যায়নি।" },
  name: { en: "Full Name", bn: "পূর্ণ নাম" },
  email: { en: "Email Address", bn: "ইমেইল ঠিকানা" },
  phone: { en: "Phone Number", bn: "ফোন নম্বর" },
  subject: { en: "Subject", bn: "বিষয়" },
  message: { en: "Message", bn: "বার্তা" },
  age: { en: "Age", bn: "বয়স" },
  address: { en: "Address", bn: "ঠিকানা" },
  section: { en: "Interested Section", bn: "আগ্রহী শাখা" },
  send: { en: "Send message", bn: "বার্তা পাঠান" },
  apply: { en: "Submit application", bn: "আবেদন জমা দিন" },
  sending: { en: "Sending...", bn: "পাঠানো হচ্ছে..." },
  saved: { en: "Received and saved.", bn: "গ্রহণ ও সংরক্ষণ করা হয়েছে।" },
  emailOk: { en: "An email notification was delivered to the group.", bn: "দলের কাছে ইমেইল নোটিফিকেশন পাঠানো হয়েছে।" },
  emailFail: {
    en: "Your submission is saved, but the email notification could not be sent. The group will still see it in their inbox.",
    bn: "আপনার তথ্য সংরক্ষিত হয়েছে, তবে ইমেইল নোটিফিকেশন পাঠানো যায়নি। দল তবুও এটি দেখতে পাবে।",
  },
  sendAnother: { en: "Send another", bn: "আরেকটি পাঠান" },
  members: { en: "Members", bn: "সদস্যবৃন্দ" },
  achievements: { en: "Achievements", bn: "অর্জনসমূহ" },
  intro: { en: "Introduction", bn: "পরিচিতি" },
  photos: { en: "Photos", bn: "ছবি" },
  mission: { en: "Our Mission", bn: "আমাদের লক্ষ্য" },
  vision: { en: "Our Vision", bn: "আমাদের স্বপ্ন" },
  history: { en: "Our History", bn: "আমাদের ইতিহাস" },
  promise: { en: "Scout Promise & Law", bn: "স্কাউট প্রতিজ্ঞা ও আইন" },
  values: { en: "Our Values", bn: "আমাদের মূল্যবোধ" },
  objectives: { en: "Objectives", bn: "উদ্দেশ্যসমূহ" },
  catOutdoor: { en: "Outdoor Skills", bn: "আউটডোর দক্ষতা" },
  catCommunity: { en: "Community Service", bn: "সমাজসেবা" },
  catCamping: { en: "Camping", bn: "ক্যাম্পিং" },
  catLeadership: { en: "Leadership", bn: "নেতৃত্ব" },
  catTraining: { en: "Training", bn: "প্রশিক্ষণ" },
  catSocial: { en: "Social Activities", bn: "সামাজিক কার্যক্রম" },
  catOther: { en: "Other Activities", bn: "অন্যান্য কার্যক্রম" },
  getInTouch: { en: "Get in touch", bn: "যোগাযোগ করুন" },
  latest: { en: "Latest", bn: "সর্বশেষ" },
  play: { en: "Play video", bn: "ভিডিও চালান" },
  quickLinks: { en: "Explore", bn: "ঘুরে দেখুন" },
  follow: { en: "Follow", bn: "অনুসরণ করুন" },
  rights: { en: "All rights reserved.", bn: "সর্বস্বত্ব সংরক্ষিত।" },
  items: { en: "items", bn: "টি আইটেম" },
} satisfies Record<string, Entry>;

export type DictKey = keyof typeof DICT;

export const DEFAULT_NAME = { en: "Mouchak Open Scout Group", bn: "মৌচাক মুক্ত স্কাউট গ্রুপ" };
export const DEFAULT_ADDRESS = { en: "Mouchak, Kaliakair, Gazipur, Bangladesh", bn: "মৌচাক, কালিয়াকৈর, গাজীপুর, বাংলাদেশ" };

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey) => string;
  L: (o?: Partial<LocalizedText> | null) => string;
  num: (n: number | string) => string;
  fmtDate: (d?: string | null) => string;
};

const LangContext = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() =>
    typeof localStorage !== "undefined" && localStorage.getItem("mosg-lang") === "bn" ? "bn" : "en",
  );
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("mosg-lang", lang);
  }, [lang]);
  const value: Ctx = {
    lang,
    setLang,
    t: (k) => DICT[k][lang],
    L: (o) => (o && (lang === "bn" ? o.bn || o.en : o.en || o.bn)) || "",
    num: (n) => (lang === "bn" ? String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]) : String(n)),
    fmtDate: (d) => {
      if (!d) return "";
      const x = new Date(d);
      return Number.isNaN(x.getTime())
        ? d
        : x.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
    },
  };
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const c = useContext(LangContext);
  if (!c) throw new Error("useLang outside provider");
  return c;
}
