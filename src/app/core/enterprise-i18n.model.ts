export type SupportedLocale = 'en' | 'de' | 'es' | 'fr';

export type LegalDocSlug = 'privacy' | 'terms' | 'cookies' | 'dpa' | 'accessibility';

export interface LocaleDescriptor {
  code: SupportedLocale;
  bcp47: string;
  ogLocale: string;
  nativeName: string;
  hreflang: string;
}

export interface NavLabels {
  architecture: string;
  capabilities: string;
  clients: string;
  faq: string;
  contact: string;
  primaryCta: string;
  skipToContent: string;
  sitemap: string;
  overview: string;
}

export interface HeroMetric {
  value: string;
  label: string;
  targetScope?: string;
}

export interface HeroCopy {
  eyebrow: string;
  headlineLead: string;
  headlineAccent: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  assetCaptionTitle: string;
  assetCaptionSubtitle: string;
  languageLabel: string;
  metrics: HeroMetric[];
}

export interface ValuePropTab {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  summary: string;
  bullets: string[];
  metricValue: string;
  metricCaption: string;
}

export interface TabVisualTranslation {
  boundaryTag: string;
  diligencePath: string;
}

export interface ValuePropSectionCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  visualCaption: string;
  tabs: ValuePropTab[];
  visualSpecs: Record<'power' | 'compute' | 'minerals' | 'stewardship', TabVisualTranslation>;
}

export interface BentoCardCopy {
  eyebrow: string;
  title: string;
  body: string;
  badge: string;
  cta: string;
}

export interface BentoStatCopy {
  value: string;
  caption: string;
}

export interface BentoSectionCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  corridor: BentoCardCopy;
  modular: BentoCardCopy;
  hubs: BentoCardCopy;
  diligence: {
    eyebrow: string;
    title: string;
    body: string;
    stats: BentoStatCopy[];
  };
  imageAlt: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  organization: string;
  outcomeMetric: string;
  engagementScope: string;
}

export interface TestimonialSectionCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  previousLabel: string;
  nextLabel: string;
  ctaLabel: string;
  items: TestimonialItem[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqSectionCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  ndaCtaTitle: string;
  ndaCtaBody: string;
  ndaCtaButton: string;
  items: FaqItem[];
}

export interface ContactFormCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  stepLabels: [string, string, string];
  nameLabel: string;
  emailLabel: string;
  companyLabel: string;
  roleLabel: string;
  scopeLabel: string;
  budgetLabel: string;
  messageLabel: string;
  consentLabel: string;
  nextStepLabel: string;
  prevStepLabel: string;
  submitLabel: string;
  submittingLabel: string;
  serviceScopes: string[];
  budgetTiers: string[];
  receiptTitle: string;
  selectedTrackLabel: string;
  scopeLinkLabel: string;
  optionalLabel: string;
  requiredHint: string;
  editLabel: string;
  termsLabel: string;
  targetTimelineLabel: string;
  timelineOptions: string[];
  ndaRequestLabel: string;
  caslOptInLabel: string;
  messagePlaceholder: string;
  messageError: string;
  consentError: string;
  nameErrorMin: string;
  nameErrorInvalid: string;
  emailErrorInvalid: string;
  companyErrorMin: string;
  companyErrorInvalid: string;
  submitErrorTitle: string;
  submitErrorSuffix: string;
  copyIdLabel: string;
  copiedLabel: string;
  receiptLabels: {
    scope: string;
    budget: string;
    timeline: string;
    nda: string;
    ndaRequested: string;
    standardReview: string;
    nextStepsTitle: string;
    nextStepsBody: string;
    submitAnother: string;
  };
  diligenceGuide: {
    heading: string;
    subheading: string;
    steps: { title: string; body: string }[];
    lookupToggle: string;
    lookupIdPlaceholder: string;
    lookupEmailPlaceholder: string;
    lookupChecking: string;
    lookupCheckBtn: string;
    lookupStatusLabel: string;
    lookupTimelineLabel: string;
    lookupScopeLabel: string;
  };
}

export interface LegalSectionBlock {
  heading: string;
  body: string;
}

export interface LegalDocumentCopy {
  slug: LegalDocSlug;
  title: string;
  subtitle: string;
  effectiveDate: string;
  summary: string;
  sections: LegalSectionBlock[];
}

export interface CookieConsentCopy {
  bannerTitle: string;
  bannerBody: string;
  acceptAll: string;
  rejectOptional: string;
  managePreferences: string;
  savePreferences: string;
  essentialTitle: string;
  essentialDesc: string;
  analyticsTitle: string;
  analyticsDesc: string;
  aiTelemetryTitle: string;
  aiTelemetryDesc: string;
  activeLabel: string;
  eyebrowEu: string;
  eyebrowNonEu: string;
  inspectStorageCta: string;
  closeLabel: string;
  drawerSubtitle: string;
  jurisdictionLabel: string;
  frameworkLabel: string;
  signalSourceLabel: string;
  euFrameworkName: string;
  nonEuFrameworkName: string;
  euRegionLabel: string;
  nonEuRegionLabel: string;
  gpcActiveNotice: string;
  zeroAdTechNote: string;
  storageInventoryHeading: string;
  custodyNote: string;
  signalLabels: Record<'override' | 'edge-header' | 'timezone' | 'locale-tag' | 'default', string>;
}

export interface OrganizationProfile {
  brandName: string;
  brandMark: string;
  brandPillars: string;
  legalName: string;
  tagline: string;
  email: string;
  phone: string;
  streetAddress: string;
  city: string;
  postalCode: string;
  country: string;
  openingHours: string;
  copyrightNotice: string;
}

export interface EnterpriseSeoCopy {
  metaTitle: string;
  metaDescription: string;
  ogSiteName: string;
  imageAlt: string;
  professionalServiceType: string;
  areaServed: string;
}

export interface ViewHeaderModeCopy {
  eyebrow: string;
  breadcrumb: string;
  title: string;
  summary: string;
  pillars: string[];
}

export interface ViewHeadersCopy {
  returnToOverview: string;
  modes: Record<'architecture' | 'benchmarks' | 'lead-studio', ViewHeaderModeCopy>;
}

export interface FooterCopy {
  legalHeading: string;
  crawlerHeading: string;
  dpaLinkLabel: string;
  accessibilityLinkLabel: string;
  htmlSitemapLabel: string;
  forwardNoticeButton: string;
  privacyNoticeButton: string;
  forwardNoticeTitle: string;
  forwardNoticeBody: string;
  forwardNoticeSub: string;
  privacyNoticeTitle: string;
  privacyNoticeBody: string;
  privacyNoticeSub: string;
  closeLabel: string;
}

export interface SitemapPageCopy {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  searchLabel: string;
  searchPlaceholder: string;
  clearSearchLabel: string;
  noResultsLabel: string;
  executiveViewsTitle: string;
  legalTitle: string;
  machineEndpointsTitle: string;
  overviewTitle: string;
  overviewDesc: string;
  architectureDesc: string;
  benchmarksDesc: string;
  leadStudioDesc: string;
}

export interface LegalPageChromeCopy {
  governanceLabel: string;
  frameworkHeading: string;
}

export interface NotFoundPageCopy {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  summary: string;
  returnHomeLabel: string;
  viewSitemapLabel: string;
}

export interface EnterpriseLocaleBundle {
  locale: LocaleDescriptor;
  seo: EnterpriseSeoCopy;
  nav: NavLabels;
  hero: HeroCopy;
  valueProps: ValuePropSectionCopy;
  bento: BentoSectionCopy;
  testimonials: TestimonialSectionCopy;
  faq: FaqSectionCopy;
  contact: ContactFormCopy;
  cookieConsent: CookieConsentCopy;
  legal: Record<LegalDocSlug, LegalDocumentCopy>;
  organization: OrganizationProfile;
  viewHeaders: ViewHeadersCopy;
  footer: FooterCopy;
  sitemapPage: SitemapPageCopy;
  legalPage: LegalPageChromeCopy;
  notFoundPage: NotFoundPageCopy;
}
