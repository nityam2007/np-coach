import {
  siteConfig,
  type NavLink,
  type FooterColumn,
  type ServiceCard,
  type Stat,
  type FleetVehicle,
  type Page,
  type Tour,
  type ServiceArea,
  type CoachRoute,
  type RouteStop,
  type BlogPost,
  type Faq,
  type Testimonial,
  type Pricing,
  type EmailTemplates,
  type Stop,
  type ScheduledService,
  type ServiceHoliday,
  type SchoolTransport,
  type SchoolRoute,
  type HomepageContent,
  type FleetPageContent,
  type SocialLink,
  type TourPageContent,
  type PageAttachment,
  type CookieConsentContent,
} from "./site-config";
import { withRouteStopCodes } from "./route-stops";
import { safeCmsUrl } from "./content-security";

/**
 * Server-side reads from Directus. Public collections, no auth needed.
 * Falls back to the seeded defaults (site-config) if Directus is unreachable,
 * so the site always renders. Uses Next ISR (revalidate + tags).
 */

const DIRECTUS_URL =
  process.env.DIRECTUS_URL || process.env.NEXT_PUBLIC_DIRECTUS_URL || "http://localhost:8055";
// Browser-facing Directus URL — images are loaded by the client, so they must use the
// public host, not the internal docker hostname.
const PUBLIC_DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";
const REVALIDATE_SECONDS = 300;
const DIRECTUS_TIMEOUT_MS = 8_000;

/**
 * Build a public asset URL for a Directus file id. Returns null when there's no image.
 * Returns the bare /assets/<id> URL — the next/image custom loader (directus-loader.ts)
 * appends Directus `width`/`quality` transform params for responsive sizes, so callers
 * don't pass sizes here. Directus does the resizing; Next's optimizer is bypassed (which
 * also avoids Next 16's private-IP block in local dev).
 */
export type DirectusFileRef = string | { id?: string | null } | null | undefined;

export function assetUrl(file: DirectusFileRef): string | null {
  const id = typeof file === "string" ? file : file?.id;
  if (!id) return null;
  return `${PUBLIC_DIRECTUS_URL}/assets/${id}`;
}

export interface PageHeroFallback {
  image: string | null;
  imageAlt: string;
}

/** Normalised settings shape consumed by the UI (mirrors site-content). */
export interface SiteSettings {
  name: string;
  companyNumber: string;
  registeredIn: string;
  legalName: string;
  tagline: string;
  subtitle: string;
  description: string;
  url: string;
  founded: number;
  pricing: Pricing;
  phone: { display: string; href: string; hours: string };
  email: { general: string; bookings: string };
  emailTemplates: EmailTemplates;
  cookieConsent: CookieConsentContent;
  address: { line1: string; line2: string; city: string; county: string; postcode: string };
  nav: NavLink[];
  footerColumns: FooterColumn[];
  socialLinks: SocialLink[];
  legalLinks: NavLink[];
  stats: Stat[];
  accreditations: string[];
  coverage: string[];
  faqs: Faq[];
  homepage: HomepageContent;
  tourPage: TourPageContent;
  fleetPage: FleetPageContent;
  schoolTransport: SchoolTransport;
  /** Accreditation name → Directus file id (badge image). */
  accreditationLogos: Record<string, string>;
  /** Directus file ids (null until set in the CMS). */
  logo: string | null;
  heroImage: string | null;
  /** Optional CMS-managed homepage hero video. */
  heroVideo: string | null;
  /** Accessible description for the homepage hero image. */
  heroImageAlt: string;
  /** Photo for the homepage school-transport block. */
  schoolImage: string | null;
  schoolImageAlt: string;
  /** Hero banners for bespoke service pages. */
  homeToSchoolImage: string | null;
  homeToSchoolImageAlt: string;
  dailyExpressImage: string | null;
  dailyExpressImageAlt: string;
  /** Reusable CMS-managed hero pool for pages without their own image. */
  pageHeroFallbacks: PageHeroFallback[];
}

/** Raw `settings` singleton row as stored in Directus (flat columns + JSON fields). */
interface SettingsRow {
  name: string;
  legal_name: string;
  company_number: string;
  registered_in: string;
  tagline: string;
  subtitle: string;
  description: string;
  url: string;
  founded: number;
  pricing: Pricing;
  phone_display: string;
  phone_href: string;
  phone_hours: string;
  email_general: string;
  email_bookings: string;
  email_templates: EmailTemplates | null;
  cookie_consent: CookieConsentContent | null;
  address_line1: string;
  address_line2: string;
  address_city: string;
  address_county: string;
  address_postcode: string;
  nav: NavLink[];
  footer_columns: FooterColumn[];
  social_links: SocialLink[] | null;
  legal_links: NavLink[];
  stats: Stat[];
  accreditations: string[];
  coverage: string[];
  faqs: Faq[];
  homepage: HomepageContent | null;
  tour_page: TourPageContent | null;
  fleet_page: FleetPageContent | null;
  school_transport: SchoolTransportBlob | null;
  accreditation_logos: Record<string, string> | null;
  logo: string | null;
  hero_image: string | null;
  hero_video: string | null;
  hero_image_alt: string | null;
  school_image: string | null;
  school_image_alt: string | null;
  home_to_school_image: string | null;
  home_to_school_image_alt: string | null;
  daily_express_image: string | null;
  daily_express_image_alt: string | null;
  page_hero_fallback_image_1: string | null;
  page_hero_fallback_image_1_alt: string | null;
  page_hero_fallback_image_2: string | null;
  page_hero_fallback_image_2_alt: string | null;
  page_hero_fallback_image_3: string | null;
  page_hero_fallback_image_3_alt: string | null;
}

interface ServiceRow {
  id: number;
  sort: number | null;
  title: string;
  blurb: string;
  href: string;
  icon: string | null;
  image: string | null;
  image_alt: string | null;
}

/** Raw `fleet` row as stored in Directus. */
interface FleetRow {
  id: number;
  slug: string;
  name: string;
  seats: number;
  group_label: string | null;
  summary: string;
  features: string[];
  image: string | null;
  image_alt: string | null;
  gallery: string[] | null;
  layout_images: string[] | null;
  seo_title: string;
  seo_description: string;
}

async function fetchData<T>(path: string, tag: string): Promise<T | undefined> {
  try {
    const res = await fetch(`${DIRECTUS_URL}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS, tags: [tag] },
      signal: AbortSignal.timeout(DIRECTUS_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as { data: T };
    return json.data;
  } catch {
    return undefined;
  }
}

const fallbackSettings: SiteSettings = {
  companyNumber: siteConfig.companyNumber,
  registeredIn: siteConfig.registeredIn,
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  tagline: siteConfig.tagline,
  subtitle: siteConfig.subtitle,
  description: siteConfig.description,
  url: siteConfig.url,
  founded: siteConfig.founded,
  pricing: siteConfig.pricing,
  phone: siteConfig.phone,
  email: siteConfig.email,
  emailTemplates: siteConfig.emailTemplates,
  cookieConsent: siteConfig.cookieConsent,
  address: siteConfig.address,
  nav: siteConfig.nav,
  footerColumns: siteConfig.footerColumns,
  socialLinks: siteConfig.socialLinks,
  legalLinks: siteConfig.legalLinks,
  stats: siteConfig.stats,
  accreditations: siteConfig.accreditations,
  coverage: siteConfig.coverage,
  faqs: siteConfig.faqs,
  homepage: siteConfig.homepage,
  tourPage: siteConfig.tourPage,
  fleetPage: siteConfig.fleetPage,
  schoolTransport: siteConfig.schoolTransport,
  accreditationLogos: {},
  logo: null,
  heroImage: null,
  heroVideo: null,
  heroImageAlt: siteConfig.mediaAlt.homepageHero,
  schoolImage: null,
  schoolImageAlt: siteConfig.mediaAlt.homeSchoolBlue,
  homeToSchoolImage: null,
  homeToSchoolImageAlt: siteConfig.mediaAlt.homeToSchoolBanner,
  dailyExpressImage: null,
  dailyExpressImageAlt: siteConfig.mediaAlt.dailyExpressBanner,
  pageHeroFallbacks: [
    { image: null, imageAlt: siteConfig.routes.find((route) => route.slug === "wolverhampton-to-london")?.imageAlt ?? siteConfig.mediaAlt.dailyExpressBanner },
    { image: null, imageAlt: siteConfig.routes.find((route) => route.slug === "london-to-leicester")?.imageAlt ?? siteConfig.mediaAlt.dailyExpressBanner },
    { image: null, imageAlt: siteConfig.mediaAlt.dailyExpressBanner },
  ],
};

function mergeEmailTemplates(stored: EmailTemplates | null | undefined): EmailTemplates {
  return Object.fromEntries(
    Object.entries(siteConfig.emailTemplates).map(([key, defaults]) => [
      key,
      { ...defaults, ...(stored?.[key as keyof EmailTemplates] ?? {}) },
    ]),
  ) as unknown as EmailTemplates;
}

export async function getSettings(): Promise<SiteSettings> {
  const row = await fetchData<SettingsRow>("/items/settings", "settings");
  if (row === undefined) return fallbackSettings;
  return {
    name: row.name,
    legalName: row.legal_name,
    companyNumber: row.company_number || siteConfig.companyNumber,
    registeredIn: row.registered_in || siteConfig.registeredIn,
    tagline: row.tagline,
    subtitle: row.subtitle,
    description: row.description,
    url: row.url,
    founded: row.founded,
    pricing: row.pricing ?? siteConfig.pricing,
    phone: { display: row.phone_display, href: safeCmsUrl(row.phone_href, siteConfig.phone.href), hours: row.phone_hours },
    email: { general: row.email_general, bookings: row.email_bookings },
    emailTemplates: mergeEmailTemplates(row.email_templates),
    cookieConsent: { ...siteConfig.cookieConsent, ...(row.cookie_consent ?? {}) },
    address: {
      line1: row.address_line1,
      line2: row.address_line2,
      city: row.address_city,
      county: row.address_county,
      postcode: row.address_postcode,
    },
    nav: row.nav.map((item) => ({ ...item, href: safeCmsUrl(item.href), children: item.children?.map((child) => ({ ...child, href: safeCmsUrl(child.href) })) })),
    footerColumns: row.footer_columns.map((column) => ({ ...column, links: column.links.map((link) => ({ ...link, href: safeCmsUrl(link.href) })) })),
    socialLinks: (row.social_links ?? siteConfig.socialLinks).map((link) => ({ ...link, href: safeCmsUrl(link.href) })),
    legalLinks: row.legal_links.map((link) => ({ ...link, href: safeCmsUrl(link.href) })),
    stats: row.stats ?? siteConfig.stats,
    accreditations: row.accreditations ?? siteConfig.accreditations,
    coverage: row.coverage ?? siteConfig.coverage,
    faqs: row.faqs ?? siteConfig.faqs,
    // Merge homepage copy so newly-added keys fall back to the seed defaults even if
    // the client's stored blob predates them.
    homepage: { ...siteConfig.homepage, ...(row.homepage ?? {}) },
    tourPage: { ...siteConfig.tourPage, ...(row.tour_page ?? {}) },
    fleetPage: { ...siteConfig.fleetPage, ...(row.fleet_page ?? {}) },
    // School buttons, availability and logos are editable together in the
    // settings.school_transport JSON blob; seed values cover missing keys.
    schoolTransport: mergeSchoolTransport(row.school_transport),
    accreditationLogos: row.accreditation_logos ?? {},
    logo: row.logo ?? null,
    heroImage: row.hero_image ?? null,
    heroVideo: row.hero_video ?? null,
    heroImageAlt: row.hero_image_alt || siteConfig.mediaAlt.homepageHero,
    schoolImage: row.school_image ?? null,
    schoolImageAlt: row.school_image_alt || siteConfig.mediaAlt.homeSchoolBlue,
    homeToSchoolImage: row.home_to_school_image ?? null,
    homeToSchoolImageAlt: row.home_to_school_image_alt || siteConfig.mediaAlt.homeToSchoolBanner,
    dailyExpressImage: row.daily_express_image ?? null,
    dailyExpressImageAlt: row.daily_express_image_alt || siteConfig.mediaAlt.dailyExpressBanner,
    pageHeroFallbacks: [
      {
        image: row.page_hero_fallback_image_1 ?? null,
        imageAlt: row.page_hero_fallback_image_1_alt || siteConfig.routes.find((route) => route.slug === "wolverhampton-to-london")?.imageAlt || siteConfig.mediaAlt.dailyExpressBanner,
      },
      {
        image: row.page_hero_fallback_image_2 ?? null,
        imageAlt: row.page_hero_fallback_image_2_alt || siteConfig.routes.find((route) => route.slug === "london-to-leicester")?.imageAlt || siteConfig.mediaAlt.dailyExpressBanner,
      },
      {
        image: row.page_hero_fallback_image_3 ?? null,
        imageAlt: row.page_hero_fallback_image_3_alt || siteConfig.mediaAlt.dailyExpressBanner,
      },
    ],
  };
}

/** Pick a stable CMS hero for a page without hardcoding a file UUID in the UI. */
export function selectPageHeroFallback(settings: SiteSettings, key: string): PageHeroFallback | null {
  const available = settings.pageHeroFallbacks.filter((item) => Boolean(item.image));
  if (available.length === 0) return null;
  const hash = Array.from(key).reduce((total, character) => total + (character.codePointAt(0) ?? 0), 0);
  return available[hash % available.length];
}

interface SchoolTransportBlob {
  logos?: Record<string, string>;
  schools?: SchoolTransport["schools"];
  ticketPortalUrl?: string;
}

function mergeSchoolTransport(blob: SchoolTransportBlob | null | undefined): SchoolTransport {
  const logos = blob?.logos ?? {};
  const schools = blob?.schools?.length ? blob.schools : siteConfig.schoolTransport.schools;
  return {
    ticketPortalUrl: safeCmsUrl(blob?.ticketPortalUrl || siteConfig.schoolTransport.ticketPortalUrl),
    schools: schools.map((school) => ({ ...school, buyUrl: safeCmsUrl(school.buyUrl), waitlistUrl: school.waitlistUrl ? safeCmsUrl(school.waitlistUrl) : "", logo: logos[school.slug] ?? school.logo ?? null })),
  };
}

export async function getServices(): Promise<ServiceCard[]> {
  const rows = await fetchData<ServiceRow[]>("/items/services?filter[status][_eq]=published&sort=sort&limit=-1", "services");
  if (rows === undefined) return siteConfig.services;
  return rows.map(({ title, blurb, href, icon, image, image_alt }) => ({
    title,
    blurb,
    href: safeCmsUrl(href),
    icon: icon ?? undefined,
    image: image ?? null,
    imageAlt: image_alt || siteConfig.services.find((service) => service.title === title)?.imageAlt,
  }));
}

function toVehicle(row: FleetRow): FleetVehicle {
  return {
    slug: row.slug,
    groupLabel: row.group_label ?? siteConfig.fleet.find((vehicle) => vehicle.slug === row.slug)?.groupLabel ?? "",
    name: row.name,
    seats: row.seats,
    summary: row.summary,
    features: row.features,
    layoutImages: row.layout_images ?? [],
    image: row.image ?? null,
    imageAlt: row.image_alt || siteConfig.fleet.find((vehicle) => vehicle.slug === row.slug)?.imageAlt,
    gallery: row.gallery ?? [],
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

export async function getFleet(): Promise<FleetVehicle[]> {
  const rows = await fetchData<FleetRow[]>("/items/fleet?filter[status][_eq]=published&sort=sort&limit=-1", "fleet");
  if (rows === undefined) return siteConfig.fleet;
  return rows.map(toVehicle);
}

export async function getFleetVehicle(slug: string): Promise<FleetVehicle | null> {
  const rows = await fetchData<FleetRow[]>(
    `/items/fleet?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `fleet:${slug}`,
  );
  if (rows === undefined) return siteConfig.fleet.find((v) => v.slug === slug) ?? null;
  return rows[0] ? toVehicle(rows[0]) : null;
}

/** Raw `pages` row as stored in Directus. */
interface PageRow {
  slug: string;
  title: string;
  subtitle: string;
  body: string;
  image: string | null;
  image_alt: string | null;
  attachments: PageAttachment[] | null;
  seo_title: string;
  seo_description: string;
}

function toPage(row: PageRow): Page {
  return {
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    body: row.body,
    seoTitle: row.seo_title,
    image: row.image ?? null,
    imageAlt: row.image_alt || siteConfig.pages.find((page) => page.slug === row.slug)?.imageAlt,
    attachments: row.attachments ?? siteConfig.pages.find((page) => page.slug === row.slug)?.attachments ?? [],
    seoDescription: row.seo_description,
  };
}

export async function getPages(): Promise<Page[]> {
  const rows = await fetchData<PageRow[]>("/items/pages?filter[status][_eq]=published&sort=sort&limit=-1", "pages");
  if (rows === undefined) return siteConfig.pages;
  return rows.map(toPage);
}

export async function getPage(slug: string): Promise<Page | null> {
  const rows = await fetchData<PageRow[]>(
    `/items/pages?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `pages:${slug}`,
  );
  if (rows === undefined) return siteConfig.pages.find((p) => p.slug === slug) ?? null;
  return rows[0] ? toPage(rows[0]) : null;
}

// ---- service areas (local "coach hire in <town>" landing pages) ----
interface ServiceAreaRow {
  slug: string;
  town: string;
  title: string;
  summary: string;
  body: string;
  faqs: Faq[] | null;
  image: string | null;
  image_alt: string | null;
  seo_title: string;
  seo_description: string;
}

function toServiceArea(row: ServiceAreaRow): ServiceArea {
  return {
    slug: row.slug,
    town: row.town,
    title: row.title,
    summary: row.summary,
    body: row.body,
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    image: row.image ?? null,
    imageAlt: row.image_alt ?? undefined,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

// Fallback rows are seeded as drafts for client review; only published ones may render offline.
const publishedFallbackAreas = () => siteConfig.serviceAreas.filter((area) => area.status === "published");

export async function getServiceAreas(): Promise<ServiceArea[]> {
  const rows = await fetchData<ServiceAreaRow[]>("/items/service_areas?filter[status][_eq]=published&sort=sort&limit=-1", "service_areas");
  if (rows === undefined) return publishedFallbackAreas();
  return rows.map(toServiceArea);
}

export async function getServiceArea(slug: string): Promise<ServiceArea | null> {
  const rows = await fetchData<ServiceAreaRow[]>(
    `/items/service_areas?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `service_areas:${slug}`,
  );
  if (rows === undefined) return publishedFallbackAreas().find((area) => area.slug === slug) ?? null;
  return rows[0] ? toServiceArea(rows[0]) : null;
}

// ---- tours (T2: UK Tours) ----
interface TourRow {
  slug: string;
  destination: string;
  summary: string;
  body: string;
  image: string | null;
  image_alt: string | null;
  hero_image: string | null;
  hero_image_alt: string | null;
  card_image: string | null;
  card_image_alt: string | null;
  seo_title: string;
  seo_description: string;
}

function toTour(row: TourRow): Tour {
  return {
    slug: row.slug,
    destination: row.destination,
    summary: row.summary,
    body: row.body,
    image: row.image ?? null,
    imageAlt: row.image_alt || siteConfig.tours.find((tour) => tour.slug === row.slug)?.imageAlt,
    heroImage: row.hero_image ?? null,
    heroImageAlt: row.hero_image_alt || siteConfig.tours.find((tour) => tour.slug === row.slug)?.heroImageAlt,
    cardImage: row.card_image ?? null,
    cardImageAlt: row.card_image_alt || siteConfig.tours.find((tour) => tour.slug === row.slug)?.cardImageAlt,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

export async function getTours(): Promise<Tour[]> {
  const rows = await fetchData<TourRow[]>("/items/tours?filter[status][_eq]=published&sort=sort&limit=-1", "tours");
  if (rows === undefined) return siteConfig.tours;
  return rows.map(toTour);
}

export async function getTour(slug: string): Promise<Tour | null> {
  const rows = await fetchData<TourRow[]>(
    `/items/tours?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `tours:${slug}`,
  );
  if (rows === undefined) return siteConfig.tours.find((t) => t.slug === slug) ?? null;
  return rows[0] ? toTour(rows[0]) : null;
}

// ---- routes (T3: Daily Express) ----
interface RouteRow {
  slug: string;
  from: string;
  to: string;
  days: string;
  price_single: number;
  price_return: number;
  summary: string;
  capacity: number | null;
  image: string | null;
  image_alt: string | null;
  stops: RouteStop[];
  seo_title: string;
  seo_description: string;
}

function toRoute(row: RouteRow): CoachRoute {
  return {
    slug: row.slug,
    from: row.from,
    to: row.to,
    days: row.days,
    priceSingle: row.price_single,
    priceReturn: row.price_return,
    capacity: row.capacity ?? 0,
    summary: row.summary,
    image: row.image ?? null,
    imageAlt: row.image_alt || siteConfig.routes.find((route) => route.slug === row.slug)?.imageAlt,
    stops: row.stops,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

export async function getRoutes(): Promise<CoachRoute[]> {
  const rows = await fetchData<RouteRow[]>("/items/routes?filter[status][_eq]=published&sort=sort&limit=-1", "routes");
  if (rows === undefined) return siteConfig.routes.map(withRouteStopCodes);
  return rows.map(toRoute).map(withRouteStopCodes);
}

export async function getRoute(slug: string): Promise<CoachRoute | null> {
  const rows = await fetchData<RouteRow[]>(
    `/items/routes?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `routes:${slug}`,
  );
  if (rows === undefined) return siteConfig.routes.find((r) => r.slug === slug) ? withRouteStopCodes(siteConfig.routes.find((r) => r.slug === slug)!) : null;
  return rows[0] ? withRouteStopCodes(toRoute(rows[0])) : null;
}

// ---- stops (Daily Express corridor; stop-to-stop booking) ----
// ---- scheduled services (individual Daily Express departures) ----
interface ScheduledServiceRow {
  code: string;
  route_slug: string;
  name: string;
  label: string | null;
  sales_mode: ScheduledService["salesMode"];
  operating_days: number[];
  capacity: number;
  stops: ScheduledService["stops"];
  fares: ScheduledService["fares"];
  notice: string | null;
}

function toScheduledService(row: ScheduledServiceRow): ScheduledService {
  return {
    code: row.code,
    routeSlug: row.route_slug,
    name: row.name,
    label: row.label || row.name,
    salesMode: row.sales_mode,
    operatingDays: Array.isArray(row.operating_days) ? row.operating_days : [],
    capacity: row.capacity ?? 0,
    stops: Array.isArray(row.stops) ? row.stops : [],
    fares: Array.isArray(row.fares) ? row.fares : [],
    notice: row.notice ?? "",
  };
}

export async function getScheduledServices(routeSlug?: string): Promise<ScheduledService[]> {
  const routeFilter = routeSlug ? `&filter[route_slug][_eq]=${encodeURIComponent(routeSlug)}` : "";
  const rows = await fetchData<ScheduledServiceRow[]>(
    `/items/scheduled_services?filter[status][_eq]=published&sort=sort&limit=-1${routeFilter}`,
    routeSlug ? `scheduled_services:${routeSlug}` : "scheduled_services",
  );
  if (rows === undefined) {
    return routeSlug
      ? siteConfig.scheduledServices.filter((service) => service.routeSlug === routeSlug)
      : siteConfig.scheduledServices;
  }
  return rows.map(toScheduledService);
}

// ---- service holidays (days off) ----
interface ServiceHolidayRow {
  date: string;
  title: string;
  note: string | null;
  /** Requested because the published-content hook drops anonymous rows without it. */
  status: string;
}

/**
 * Dates the Daily Express does not run, newest first. Past dates are dropped so the
 * list stays small; an unreachable CMS falls back to the bundled (empty) seed rather
 * than silently opening a closed day — callers that sell seats re-check server-side.
 */
export async function getServiceHolidays(): Promise<ServiceHoliday[]> {
  const rows = await fetchData<ServiceHolidayRow[]>(
    "/items/service_holidays?filter[status][_eq]=published&fields=date,title,note,status&sort=date&limit=-1",
    "service_holidays",
  );
  if (rows === undefined) return siteConfig.serviceHolidays;
  return rows
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date ?? ""))
    .map((row) => ({ date: row.date, title: row.title ?? "", note: row.note ?? "" }));
}

/** Stops which occur on at least one online service; driver-only Leicester stays excluded. */
export async function getOnlineStops(): Promise<Stop[]> {
  const [stops, services] = await Promise.all([getStops(), getScheduledServices()]);
  const onlineCodes = new Set(
    services.filter((service) => service.salesMode === "online").flatMap((service) => service.stops.map((stop) => stop.code)),
  );
  return stops.filter((stop) => onlineCodes.has(stop.code));
}

export async function getStops(): Promise<Stop[]> {
  const rows = await fetchData<Stop[]>("/items/stops?filter[status][_eq]=published&sort=sort&limit=-1", "stops");
  if (rows === undefined) return siteConfig.stops;
  return rows.map(({ code, name, detail }) => ({ code, name, detail }));
}

// ---- school routes (home-to-school timetables) ----
interface SchoolRouteRow {
  school: string;
  code: string;
  name: string;
  return_note: string;
  stops: SchoolRoute["stops"];
}

function toSchoolRoute(row: SchoolRouteRow): SchoolRoute {
  return { school: row.school, code: row.code, name: row.name, returnNote: row.return_note, stops: row.stops };
}

export async function getSchoolRoutes(school?: string): Promise<SchoolRoute[]> {
  const filter = school ? `&filter[school][_eq]=${encodeURIComponent(school)}` : "";
  const rows = await fetchData<SchoolRouteRow[]>(`/items/school_routes?filter[status][_eq]=published&sort=sort&limit=-1${filter}`, "school_routes");
  if (rows === undefined) {
    return school ? siteConfig.schoolRoutes.filter((r) => r.school === school) : siteConfig.schoolRoutes;
  }
  return rows.map(toSchoolRoute);
}

// ---- blog (T4) ----
interface BlogRow {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  body: string;
  seo_title: string;
  thumbnail: DirectusFileRef;
  seo_description: string;
}

function toBlogPost(row: BlogRow): BlogPost {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    author: row.author,
    date: row.date,
    body: row.body,
    seoTitle: row.seo_title,
    thumbnail: typeof row.thumbnail === "string" ? row.thumbnail : row.thumbnail?.id ?? null,
    seoDescription: row.seo_description,
  };
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const rows = await fetchData<BlogRow[]>("/items/blog_posts?filter[status][_eq]=published&sort=-date&limit=-1", "blog_posts");
  if (rows === undefined) return siteConfig.blogPosts;
  return rows.map(toBlogPost);
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const rows = await fetchData<BlogRow[]>(
    `/items/blog_posts?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[status][_eq]=published&limit=1`,
    `blog_posts:${slug}`,
  );
  if (rows === undefined) return siteConfig.blogPosts.find((p) => p.slug === slug) ?? null;
  return rows[0] ? toBlogPost(rows[0]) : null;
}

// ---- testimonials (T7) ----
interface TestimonialRow {
  id: number;
  sort: number | null;
  quote: string;
  author: string;
  role: string;
  company: string | null;
  image: string | null;
  rating: number | null;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const rows = await fetchData<TestimonialRow[]>("/items/testimonials?filter[status][_eq]=published&sort=sort&limit=-1", "testimonials");
  if (rows === undefined) return siteConfig.testimonials;
  return rows.map(({ quote, author, role, company, image, rating }) => ({
    quote,
    author,
    role,
    company: company ?? undefined,
    image: image ?? null,
    rating: rating ?? undefined,
  }));
}
