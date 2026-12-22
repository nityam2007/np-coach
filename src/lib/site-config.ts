import content from "./site-content.json";

/**
 * Typed site content. The data lives in `site-content.json` (single source) and is:
 *   1. used to seed Directus (see scripts/seed-directus.mjs), and
 *   2. the fallback when Directus is unreachable (see lib/directus.ts).
 *
 * At runtime the live site reads this content from Directus so the client can edit it.
 */

export interface NavLink {
  label: string;
  href: string;
  /** Optional icon key (mega-menu entries) — see components/ui/Icon. */
  icon?: string;
  /** Optional one-line description (mega-menu entries). */
  description?: string;
  /** Optional dropdown children (e.g. Services → Fleet, UK Tours, …). */
  children?: NavLink[];
}

export interface SocialLink {
  label: string;
  href: string;
  icon: "facebook" | "instagram" | "x";
}

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export interface ServiceCard {
  title: string;
  blurb: string;
  href: string;
  /** Icon key rendered on the card (see components/ui/Icon). */
  icon?: string;
  /** Directus file id (optional photo). */
  image?: string | null;
  /** Accessible description for the service-card photo. */
  imageAlt?: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface FleetVehicle {
  slug: string;
  name: string;
  seats: number;
  /** Short group-size label shown beneath the luxury-travel heading. */
  groupLabel: string;
  summary: string;
  features: string[];
  /** Directus file id for the exterior photo (rendered via /assets/<id>). */
  image?: string | null;
  /** Accessible description for the primary fleet photo. */
  imageAlt?: string;
  /** Directus file ids for the detail-page gallery. */
  gallery?: string[];
  /** Directus file ids for one or more seating-plan images. */
  layoutImages?: string[];
  seoTitle: string;
  seoDescription: string;
}

export interface Page {
  slug: string;
  title: string;
  subtitle: string;
  body: string;
  /** Optional Directus hero image for an interior content page. */
  image?: string | null;
  /** Accessible description for the hero image. */
  imageAlt?: string;
  /** Optional CMS-managed files displayed as download cards below the page body. */
  attachments?: PageAttachment[];
  seoTitle: string;
  seoDescription: string;
}


export interface PageAttachment {
  title: string;
  description?: string;
  file?: string | null;
  /** Used by the offline fallback until the file is linked in Directus. */
  href?: string;
}

export interface FleetPageContent {
  eyebrow: string;
  title: string;
  introHeading: string;
  introEyebrow: string;
  detailHeading: string;
  introBody: string;
  introHighlights: { value: string; label: string; icon: "shield" | "checkCircle" | "users" }[];
  detailSeatsLabel: string;
  detailFeaturesLabel: string;
  detailClassLabel: string;
  seatingLabel: string;
  gridHeading: string;
  charterEyebrow: string;
  facilitiesEyebrow: string;
  facilitiesHeading: string;
  layoutEyebrow: string;
  layoutHeading: string;
  galleryEyebrow: string;
  galleryHeading: string;
  charterHeading: string;
  charterBody: string;
  charterCta: Cta;
  stepsEyebrow: string;
  stepsHeading: string;
  stepsIntro: string;
  steps: { title: string; body: string }[];
}
export interface Tour {
  slug: string;
  destination: string;
  summary: string;
  body: string;
  /** Directus file id for the destination hero photo. */
  image?: string | null;
  /** Accessible description for the destination hero photo. */
  imageAlt?: string;
  /** Directus file id for the full-width 21:9 destination banner. */
  heroImage?: string | null;
  /** Accessible description for the destination banner. */
  heroImageAlt?: string;
  /** Directus file id for the destination listing card. */
  cardImage?: string | null;
  /** Accessible description for the destination listing card. */
  cardImageAlt?: string;
  seoTitle: string;
  seoDescription: string;
}

/** Local "coach hire in <town>" landing page (root-level slug, e.g. /coach-hire-slough). */
export interface ServiceArea {
  slug: string;
  /** Town or area name used in headings, breadcrumbs and `areaServed`. */
  town: string;
  title: string;
  summary: string;
  body: string;
  faqs: Faq[];
  /** Directus file id for the hero photo. */
  image?: string | null;
  imageAlt?: string;
  seoTitle: string;
  seoDescription: string;
  /** Fallback rows carry a status so drafts never render when Directus is unreachable. */
  status?: "draft" | "published";
}

export interface TourPageContent {
  amenities: string[];
  journeyEyebrow: string;
  journeyHeading: string;
  journeyBody: string;
}

/** A school served by home-to-school transport (logo set via Directus media). */
export interface SchoolTransportSchool {
  slug: string;
  name: string;
  intro: string;
  logo?: string | null;
  /** External Trackaroo "buy tickets" URL for this school. */
  buyUrl: string;
  /** Optional ShuttleID waiting-list URL (when no spaces are available). */
  waitlistUrl?: string;
  spacesAvailable: boolean;
}
export interface SchoolTransport {
  /** General Trackaroo portal shown on the home-to-school landing page. */
  ticketPortalUrl: string;
  schools: SchoolTransportSchool[];
}

export interface SchoolRouteStop {
  time: string;
  place: string;
}

/** A timetabled school route (e.g. PSA Burnham, HGS XR1). */
export interface SchoolRoute {
  school: string; // school slug
  code: string;
  name: string;
  returnNote: string;
  stops: SchoolRouteStop[];
}

export interface RouteStop {
  time: string;
  /** Stable CMS stop code used by booking validation. */
  code?: string;
  place: string;
  detail: string;
}

export interface CoachRoute {
  slug: string;
  from: string;
  to: string;
  days: string;
  /** Fares in pence (GBP), computed server-side — never trust client-sent prices. */
  priceSingle: number;
  priceReturn: number;
  /** Seats available on each departure; zero/missing keeps online sales closed. */
  capacity?: number;
  summary: string;
  /** Directus file id for the route hero banner. */
  image?: string | null;
  /** Accessible description for the route hero banner. */
  imageAlt?: string;
  stops: RouteStop[];
  seoTitle: string;
  seoDescription: string;
}
export type ScheduledServiceSalesMode = "online" | "driver_only";

export interface ScheduledServiceStop {
  /** Stable code from the `stops` collection. */
  code: string;
  /** Local Europe/London time in 24-hour HH:mm form. */
  time: string;
  boarding: boolean;
  dropping: boolean;
}

export interface ScheduledServiceFare {
  from: string;
  to: string;
  /** Fares in integer pence. Missing rows are deliberately not sold online. */
  adult: number;
  child: number;
  infant: number;
}

/** One actual repeatable Daily Express departure, separate from its SEO route page. */
export interface ScheduledService {
  code: string;
  routeSlug: string;
  name: string;
  label: string;
  salesMode: ScheduledServiceSalesMode;
  /** ISO weekdays: Monday=1 through Sunday=7. */
  operatingDays: number[];
  capacity: number;
  stops: ScheduledServiceStop[];
  fares: ScheduledServiceFare[];
  notice: string;
}

/**
 * A date when the Daily Express does not run. Editors add one row per closed day
 * in Directus; booking, pricing and availability all fail closed on that date.
 */
export interface ServiceHoliday {
  date: string;
  title: string;
  note: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  body: string;
  seoTitle: string;
  thumbnail?: string | null;
  seoDescription: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  /** Organisation the author represents (optional). */
  company?: string;
  /** Directus file id for the author photo (optional — falls back to initials). */
  image?: string | null;
  /** Star rating 1–5 (defaults to 5 when omitted). */
  rating?: number;
}

/** Third-party review badge shown in the hero (e.g. Trustpilot 4.9/5). */
export interface HeroRating {
  platform: string;
  score: string;
  reviews: string;
}

/** A small trust feature under the hero search bar (icon + copy). */
export interface SearchFeature {
  icon: string;
  title: string;
  blurb: string;
}

/** A labelled call-to-action link. */
export interface Cta {
  label: string;
  href: string;
}

/** Homepage school-transport highlight block. */
export interface HomeSchoolBlock {
  eyebrow: string;
  heading: string;
  body: string;
  highlights: string[];
  cta: Cta;
}

/** Homepage nationwide-coverage block. */
export interface CoverageBlock {
  eyebrow: string;
  heading: string;
  body: string;
  cta: Cta;
}

/**
 * All bespoke homepage copy, kept in one editable blob so the whole landing page
 * is CMS-driven (settings.homepage) without a column per string.
 */
export interface HomepageContent {
  heroEyebrow: string;
  /** Word/phrase within the tagline to highlight in the accent colour (e.g. "UK"). */
  heroHighlight: string;
  heroRating: HeroRating;
  heroPrimaryCta: Cta;
  heroSecondaryCta: Cta;
  searchFeatures: SearchFeature[];
  servicesEyebrow: string;
  servicesHeading: string;
  servicesBody: string;
  fleetEyebrow: string;
  fleetHeading: string;
  fleetBody: string;
  fleetCta: Cta;
  school: HomeSchoolBlock;
  coverage: CoverageBlock;
  clientsEyebrow: string;
  clientsHeading: string;
  ctaEyebrow: string;
  ctaHeading: string;
  ctaBody: string;
}

/** Configurable money/tax. Fees in pence (GBP); VAT rates as whole-number percentages. */
export interface Pricing {
  /** Lost-property reclaim admin fee, net of VAT, in pence. */
  lostPropertyFee: number;
  /** VAT rate (%) applied to the lost-property fee. */
  lostPropertyVat: number;
  /** VAT rate (%) applied to Daily Express fares (0 = fares already VAT-inclusive). */
  dailyExpressVat: number;
  /** Daily Express flat single fare per passenger (pence) — applies to any leg. */
  dailyExpressSingle: number;
  /** Daily Express flat return fare per passenger (pence). */
  dailyExpressReturn: number;
}

/** A Daily Express corridor stop (drives the From/To pickers and timetables). */
export interface Stop {
  code: string;
  name: string;
  detail: string;
}

export interface EmailTemplateCopy {
  subject: string;
  eyebrow: string;
  heading: string;
  intro: string;
  footer: string;
  ctaLabel?: string;
}

export interface EmailTemplates {
  otp: EmailTemplateCopy;
  bookingConfirmation: EmailTemplateCopy;
  bookingStaff: EmailTemplateCopy;
  lostPropertyCustomer: EmailTemplateCopy;
  lostPropertyStaff: EmailTemplateCopy;
  contactCustomer: EmailTemplateCopy;
  contactStaff: EmailTemplateCopy;
  quoteCustomer: EmailTemplateCopy;
  quoteStaff: EmailTemplateCopy;
}
export interface CookieConsentContent {
  dialogLabel: string;
  message: string;
  policyLabel: string;
  settingsLabel: string;
  rejectLabel: string;
  acceptLabel: string;
}

export interface SiteContent {
  name: string;
  legalName: string;
  companyNumber: string;
  registeredIn: string;
  tagline: string;
  subtitle: string;
  description: string;
  url: string;
  founded: number;
  pricing: Pricing;
  phone: { display: string; href: string; hours: string };
  email: { general: string; bookings: string };
  socialLinks: SocialLink[];
  emailTemplates: EmailTemplates;
  cookieConsent: CookieConsentContent;
  address: { line1: string; line2: string; city: string; county: string; postcode: string };
  mediaAlt: {
    homepageHero: string;
    homeSchoolBlue: string;
    homeToSchoolBanner: string;
    dailyExpressBanner: string;
  };
  nav: NavLink[];
  services: ServiceCard[];
  footerColumns: FooterColumn[];
  legalLinks: NavLink[];
  stats: Stat[];
  accreditations: string[];
  coverage: string[];
  faqs: Faq[];
  testimonials: Testimonial[];
  homepage: HomepageContent;
  tourPage: TourPageContent;
  schoolTransport: SchoolTransport;
  schoolRoutes: SchoolRoute[];
  fleet: FleetVehicle[];
  fleetPage: FleetPageContent;
  pages: Page[];
  tours: Tour[];
  serviceAreas: ServiceArea[];
  routes: CoachRoute[];
  scheduledServices: ScheduledService[];
  serviceHolidays: ServiceHoliday[];
  stops: Stop[];
  blogPosts: BlogPost[];
}

export const siteConfig = content as SiteContent;
