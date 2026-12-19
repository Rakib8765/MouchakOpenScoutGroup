import { randomUUID } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { db, contentRecordsTable, siteSettingsTable, adminAccessTable } from "@workspace/db";
import { and, eq, ne, notInArray } from "drizzle-orm";
import { GetSiteResponse } from "@workspace/api-zod";
import seed from "../data/site-seed.json";
import { logger } from "./logger";
import { importSourceAssets } from "./sourceAssets";

const liveOrigin = "https://mouchakscout.replit.app";
const empty = { en: "", bn: "" };

const SEED_SCOUT_NEWS = [
  {
    id: "scout-news-12th-national-rover-moot-2026",
    kind: "news" as const,
    title: {
      en: "12th National Rover Moot in Purbachal, Dhaka (19–27 December 2026)",
      bn: "১২তম জাতীয় রোভার মুট, পূর্বাচল, ঢাকা (১৯–২৭ ডিসেম্বর ২০২৬)",
    },
    subtitle: {
      en: "Bangladesh Scouts Bulletin #3",
      bn: "বাংলাদেশ স্কাউটস বুলেটিন #৩",
    },
    description: {
      en: "Bangladesh Scouts published Bulletin #3 for the 12th National Rover Moot in Purbachal, Dhaka, scheduled for 19–27 December 2026, with updated guidance for participating and international contingents.",
      bn: "বাংলাদেশ স্কাউটস ১৯–২৭ ডিসেম্বর ২০২৬ তারিখে ঢাকার পূর্বাচলে অনুষ্ঠিতব্য ১২তম জাতীয় রোভার মুটের জন্য বুলেটিন #৩ প্রকাশ করেছে, যেখানে অংশগ্রহণকারী ও আন্তর্জাতিক কন্টিনজেন্টগুলোর জন্য হালনাগাদ নির্দেশনা দেওয়া হয়েছে।",
    },
    details: {
      en: "Official Bangladesh Scouts notice (Bulletin #3, posted 6 December 2026) providing updated details and guidelines for the 12th National Rover Moot in Bangladesh, taking place from 19 to 27 December 2026.",
      bn: "বাংলাদেশ স্কাউটসের অফিশিয়াল নোটিশ (বুলেটিন #৩, প্রকাশিত ৬ ডিসেম্বর ২০২৬), যেখানে ১৯ থেকে ২৭ ডিসেম্বর ২০২৬ পর্যন্ত বাংলাদেশে অনুষ্ঠিতব্য ১২তম জাতীয় রোভার মুটের হালনাগাদ তথ্য ও নির্দেশনা তুলে ধরা হয়েছে।",
    },
    category: "Bangladesh Scouts",
    date: "2026-12-06",
    location: "Purbachal, Dhaka",
    sourceUrl: "https://scouts.gov.bd/pages/notices/bulletin-3-12th-national-rover-moot-bangladesh-1927-december-2026-for-international-contingents-lsjim1-6b15156c9b12454ee2c9c5c2",
    published: true,
    sortOrder: 0,
    media: [],
    createdAt: "2026-12-06T06:00:00.000Z",
  },
  {
    id: "scout-news-desktop-publishing-skills-course-2026",
    kind: "news" as const,
    title: {
      en: "Desktop Publishing Skills Course 2026 at NSTC, Mouchak",
      bn: "ডেস্কটপ পাবলিশিং স্কিলস কোর্স ২০২৬ — জাতীয় স্কাউট প্রশিক্ষণ কেন্দ্র, মৌচাক",
    },
    subtitle: {
      en: "Bangladesh Scouts Graphic & Publishing Course",
      bn: "বাংলাদেশ স্কাউটস গ্রাফিক ও পাবলিশিং কোর্স",
    },
    description: {
      en: "Bangladesh Scouts conducted the Desktop Publishing Skills Course 2026 from 10–13 September 2026 at the National Scout Training Center, Mouchak, Gazipur, building layout and graphic publishing skills.",
      bn: "বাংলাদেশ স্কাউটস ১০–১৩ সেপ্টেম্বর ২০২৬ তারিখে গাজীপুরের মৌচাক জাতীয় স্কাউট প্রশিক্ষণ কেন্দ্রে ডেস্কটপ পাবলিশিং স্কিলস কোর্স ২০২৬ আয়োজন করে, যা স্কাউট ও রোভারদের ডিজাইন ও প্রকাশনা দক্ষতা বৃদ্ধিতে সহায়তা করে।",
    },
    details: {
      en: "Official Bangladesh Scouts course record for the Desktop Publishing Skills Course 2026 held at the National Scout Training Center, Mouchak, Gazipur (10–13 September 2026).",
      bn: "১০–১৩ সেপ্টেম্বর ২০২৬ তারিখে গাজীপুরের মৌচাক জাতীয় স্কাউট প্রশিক্ষণ কেন্দ্রে অনুষ্ঠিত বাংলাদেশ স্কাউটসের ডেস্কটপ পাবলিশিং স্কিলস কোর্স ২০২৬-এর অফিশিয়াল নথি।",
    },
    category: "Training",
    date: "2026-09-13",
    location: "NSTC, Mouchak, Gazipur",
    sourceUrl: "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-scouts/2026/9/97264487-f0bf-46b8-80df-add41ddf789b.pdf",
    published: true,
    sortOrder: 1,
    media: [],
    createdAt: "2026-09-13T06:00:00.000Z",
  },
  {
    id: "scout-news-disaster-management-volunteer-training",
    kind: "news" as const,
    title: {
      en: "Urban Community Volunteer Development Training (Disaster Management)",
      bn: "দুর্যোগ ব্যবস্থাপনা ও অগ্নি নিরাপত্তা স্বেচ্ছাসেবক প্রশিক্ষণ",
    },
    subtitle: {
      en: "Bangladesh Scouts & Fire Service and Civil Defense",
      bn: "বাংলাদেশ স্কাউটস এবং ফায়ার সার্ভিস ও সিভিল ডিফেন্স",
    },
    description: {
      en: "Bangladesh Scouts members trained at the Fire Service and Civil Defense Headquarters in Dhaka in earthquake management, fire safety, search and rescue, and community emergency drills.",
      bn: "ঢাকায় ফায়ার সার্ভিস ও সিভিল ডিফেন্স সদর দপ্তরে বাংলাদেশ স্কাউটস সদস্যরা ভূমিকম্প ব্যবস্থাপনা, অগ্নি নিরাপত্তা, অনুসন্ধান ও উদ্ধার এবং কমিউনিটি জরুরি মহড়া বিষয়ক প্রশিক্ষণ গ্রহণ করেন।",
    },
    details: {
      en: "Held 23–25 February 2020 in Dhaka, this training equipped Scout volunteers with practical and theoretical disaster response skills for emergency situations and community resilience.",
      bn: "২৩–২৫ ফেব্রুয়ারি ২০২০ তারিখে ঢাকায় অনুষ্ঠিত এই প্রশিক্ষণে স্কাউট স্বেচ্ছাসেবকদের জরুরি দুর্যোগ মোকাবিলা ও কমিউনিটি প্রস্তুতির ব্যবহারিক ও তাত্ত্বিক দক্ষতা প্রদান করা হয়।",
    },
    category: "Disaster Management",
    date: "2020-02-25",
    location: "Dhaka, Bangladesh",
    sourceUrl: "https://sdgs.scout.org/project/urban-community-volunteer-development-training-dhaka-city-corporation-headquarters-fire",
    published: true,
    sortOrder: 2,
    media: [],
    createdAt: "2020-02-25T06:00:00.000Z",
  },
  {
    id: "scout-news-chief-scout-oath-ceremony",
    kind: "news" as const,
    title: {
      en: "President of the Republic of Bangladesh takes oath as Chief Scout",
      bn: "চীফ স্কাউট হিসেবে বাংলাদেশের রাষ্ট্রপতির শপথ গ্রহণ",
    },
    subtitle: {
      en: "World Organization of the Scout Movement (WOSM)",
      bn: "ওয়ার্ল্ড অর্গানাইজেশন অব দ্য স্কাউট মুভমেন্ট",
    },
    description: {
      en: "The President of Bangladesh was sworn in as the Chief Scout of Bangladesh Scouts at the Darbar Hall of Bangabhaban, alongside the presentation of President's Scout and Rover Scout Awards.",
      bn: "বঙ্গভবনের দরবার হলে বাংলাদেশের রাষ্ট্রপতি বাংলাদেশ স্কাউটসের চীফ স্কাউট হিসেবে শপথ গ্রহণ করেন এবং অনুষ্ঠানে প্রেসিডেন্ট'স স্কাউট ও রোভার স্কাউট অ্যাওয়ার্ড প্রদান করা হয়।",
    },
    details: {
      en: "Published on scout.org by the World Organization of the Scout Movement (31 December 2012), highlighting the Chief Scout oath ceremony at Bangabhaban and national Scout award recognitions.",
      bn: "ওয়ার্ল্ড অর্গানাইজেশন অব দ্য স্কাউট মুভমেন্ট (scout.org) কর্তৃক ৩১ ডিসেম্বর ২০১২ তারিখে প্রকাশিত সংবাদ, যেখানে বঙ্গভবনে চীফ স্কাউটের শপথ গ্রহণ ও জাতীয় স্কাউট অ্যাওয়ার্ড প্রদানের বিবরণ রয়েছে।",
    },
    category: "National",
    date: "2012-12-31",
    location: "Bangabhaban, Dhaka",
    sourceUrl: "https://www.scout.org/node/850",
    published: true,
    sortOrder: 3,
    media: [],
    createdAt: "2012-12-31T06:00:00.000Z",
  },
];

async function ensureScoutNewsSeeded() {
  const existingNews = await db
    .select({ id: contentRecordsTable.id })
    .from(contentRecordsTable)
    .where(eq(contentRecordsTable.kind, "news"));
  if (existingNews.length === 0) {
    await db
      .insert(contentRecordsTable)
      .values(
        SEED_SCOUT_NEWS.map((record) => ({
          id: record.id,
          kind: record.kind,
          data: record,
          published: record.published,
          sortOrder: record.sortOrder,
          createdAt: new Date(record.createdAt),
        })),
      )
      .onConflictDoNothing();
    logger.info({ count: SEED_SCOUT_NEWS.length }, "Seeded Scout News records");
  }

  const [mainSettings] = await db
    .select()
    .from(siteSettingsTable)
    .where(eq(siteSettingsTable.id, "main"));
  if (mainSettings) {
    const data = mainSettings.data as Record<string, unknown>;
    const nav = Array.isArray(data.navigation)
      ? (data.navigation as { path: string; label: { en: string; bn: string } }[])
      : [];
    const sectionOrder = Array.isArray(data.sectionOrder)
      ? (data.sectionOrder as string[])
      : [];
    let changed = false;
    const nextNav = [...nav];
    if (!nextNav.some((item) => item.path === "/news")) {
      const contactIdx = nextNav.findIndex((item) => item.path === "/contact");
      const newsNavItem = { path: "/news", label: { en: "Scout News", bn: "স্কাউট খবর" } };
      if (contactIdx >= 0) nextNav.splice(contactIdx, 0, newsNavItem);
      else nextNav.push(newsNavItem);
      changed = true;
    }
    const nextOrder = [...sectionOrder];
    if (!nextOrder.includes("news")) {
      const noticesIdx = nextOrder.indexOf("notices");
      if (noticesIdx >= 0) nextOrder.splice(noticesIdx + 1, 0, "news");
      else nextOrder.push("news");
      changed = true;
    }
    if (changed) {
      await db
        .update(siteSettingsTable)
        .set({ data: { ...data, navigation: nextNav, sectionOrder: nextOrder } })
        .where(eq(siteSettingsTable.id, "main"));
      logger.info("Added Scout News to navigation and homepage section order");
    }
  }
}
async function syncFromSourceSite() {
  try {
    const response = await fetch("https://mouchakopenscoutgroup.replit.app/api/site");
    if (!response.ok) throw new Error(`Source site returned ${response.status}`);
    const source = GetSiteResponse.parse(await response.json());
    const records = source.records.map((record) => ({
      ...record,
      media: record.media.map((media) => ({
        ...media,
        url: media.url.startsWith("/") ? `https://mouchakopenscoutgroup.replit.app${media.url}` : media.url,
      })),
    }));
    await db.transaction(async (tx) => {
      await tx.insert(siteSettingsTable).values({ id: "main", data: source.settings }).onConflictDoUpdate({ target: siteSettingsTable.id, set: { data: source.settings } });
      for (const record of records) {
        await tx.insert(contentRecordsTable).values({ id: record.id, kind: record.kind, data: record, published: record.published, sortOrder: record.sortOrder, createdAt: new Date(record.createdAt) }).onConflictDoUpdate({ target: contentRecordsTable.id, set: { kind: record.kind, data: record, published: record.published, sortOrder: record.sortOrder } });
      }
    });
    await db.delete(contentRecordsTable).where(and(ne(contentRecordsTable.kind, "news"), notInArray(contentRecordsTable.id, records.map((record) => record.id))));   
    logger.info({ records: records.length }, "Synced content from source site");
  } catch (error) {
    logger.warn({ error }, "Source site sync failed, keeping existing content");
  }
}

export async function initializeSite() {
  const [existing] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "main"));
  if (!existing) {
    // Copy the complete source data, preserving names, punctuation, translations,
    // identifiers, original dates and all media metadata without rewriting it.
    const source = GetSiteResponse.parse(seed);
    const records = source.records.map((record) => ({
      ...record,
      media: record.media.map((media) => ({
        ...media,
        url: media.url.startsWith("/") && !process.env.PRIVATE_OBJECT_DIR ? `${liveOrigin}${media.url}` : media.url,
      })),
    }));
    const sectionCards = [
      { slug: "cub", title: { en: "Cub Scout", bn: "কাব স্কাউট" }, motto: { en: "Do your best", bn: "যথাসাধ্য চেষ্টা করা" }, ageRange: "6–11" },
      { slug: "scout", title: { en: "Scout", bn: "স্কাউট" }, motto: { en: "Be prepared", bn: "সদা প্রস্তুত" }, ageRange: "11–17" },
      { slug: "rover", title: { en: "Rover Scout", bn: "রোভার স্কাউট" }, motto: { en: "Service", bn: "সেবা" }, ageRange: "17–25" },
    ].map((section, index) => ({
      id: randomUUID(), kind: "sections" as const, slug: section.slug,
      title: section.title, subtitle: section.motto, description: empty, details: empty,
      ageRange: section.ageRange, published: true, sortOrder: index, media: [],
      createdAt: new Date().toISOString(),
    }));
    await db.transaction(async (tx) => {
      await tx.insert(siteSettingsTable).values({ id: "main", data: source.settings }).onConflictDoNothing();
      await tx.insert(contentRecordsTable).values([...records, ...sectionCards].map((record) => ({
        id: record.id, kind: record.kind, data: record,
        published: record.published, sortOrder: record.sortOrder,
        createdAt: new Date(record.createdAt),
      }))).onConflictDoNothing();
    });
    logger.info({ records: records.length }, "Imported original bilingual website content");
  }
  const [bootstrapped] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "admin-bootstrap"));
  if (!bootstrapped) {
    try {
    // Resolve the authorized connected account without persisting personal
    // account information in source files or logging it.
    const connectors = new ReplitConnectors();
    const response = await connectors.proxy("google-mail", "/gmail/v1/users/me/profile", { method: "GET" });
    if (!response.ok) throw new Error(`Cannot identify connected administrator account (${response.status}).`);
    const profile = await response.json() as { emailAddress?: string };
    if (!profile.emailAddress) throw new Error("Connected Gmail profile has no email address.");
    await db.transaction(async (tx) => {
      await tx.insert(adminAccessTable).values({ email: profile.emailAddress!.toLowerCase() }).onConflictDoNothing();
      await tx.insert(siteSettingsTable).values({ id: "admin-bootstrap", data: { configured: true } }).onConflictDoNothing();
    });
    logger.info("Connected account authorized for administrator access");
  } catch (error) { logger.warn({ error }, "Gmail not connected; admin-bootstrap not configured, continuing startup"); await db.insert(siteSettingsTable).values({ id: "admin-bootstrap", data: { configured: false } }).onConflictDoNothing(); }
}
await syncFromSourceSite();
await ensureScoutNewsSeeded();
  await importSourceAssets();
}
