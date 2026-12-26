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

export interface ValuePropSectionCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  visualCaption: string;
  tabs: ValuePropTab[];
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
  items: FaqItem[];
}

export interface DefenseSectionCopy {
  eyebrow: string;
  heading: string;
  summary: string;
  pillars: string[];
  cta: string;
  subtext: string;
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

export interface EnterpriseLocaleBundle {
  locale: LocaleDescriptor;
  seo: EnterpriseSeoCopy;
  nav: NavLabels;
  hero: HeroCopy;
  valueProps: ValuePropSectionCopy;
  testimonials: TestimonialSectionCopy;
  faq: FaqSectionCopy;
  defense: DefenseSectionCopy;
  contact: ContactFormCopy;
  cookieConsent: CookieConsentCopy;
  legal: Record<LegalDocSlug, LegalDocumentCopy>;
  organization: OrganizationProfile;
}
