import {
  EnterpriseLocaleBundle,
  LocaleDescriptor,
  SupportedLocale,
} from './enterprise-i18n.model';

export const SUPPORTED_LOCALES: LocaleDescriptor[] = [
  { code: 'en', bcp47: 'en-CA', ogLocale: 'en_CA', nativeName: 'English', hreflang: 'en-CA' },
  { code: 'de', bcp47: 'de-DE', ogLocale: 'de_DE', nativeName: 'Deutsch', hreflang: 'de-DE' },
  { code: 'es', bcp47: 'es-ES', ogLocale: 'es_ES', nativeName: 'Español', hreflang: 'es-ES' },
  { code: 'fr', bcp47: 'fr-CA', ogLocale: 'fr_CA', nativeName: 'Français', hreflang: 'fr-CA' },
];

export function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return value === 'en' || value === 'de' || value === 'es' || value === 'fr';
}

export function normalizeLocale(value: string | null | undefined): SupportedLocale {
  if (!value) return 'en';
  const base = value.toLowerCase().split(/[-_]/)[0];
  return isSupportedLocale(base) ? base : 'en';
}

export const EN_BUNDLE: EnterpriseLocaleBundle = {
  locale: SUPPORTED_LOCALES[0],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Grounded Infrastructure & $0/Seat Company OS',
    metaDescription:
      'Built in Alberta: $0/seat Company OS, bare-metal Canadian compute with $0/TB egress, behind-the-meter baseload pads, and -40°C hybrid cargo airframes.',
    ogSiteName: 'LXV Inc. (Λ Ξ V)',
    imageAlt: 'Obsidian glass monoliths and modular Canadian bare-metal compute hardware infrastructure',
    professionalServiceType: 'Deep Technology, Critical Minerals & Autonomous Infrastructure',
    areaServed: 'Alberta & Canada',
  },
  nav: {
    architecture: 'Infrastructure',
    capabilities: 'Solutions',
    clients: 'Governance',
    faq: 'FAQ',
    contact: 'Briefings',
    primaryCta: 'Request Briefing',
    skipToContent: 'Skip to main content',
    sitemap: 'HTML Sitemap',
    overview: 'Overview',
  },
  hero: {
    eyebrow: 'Λ Ξ V · Defense | Energy | Compute · Grounded Infrastructure',
    headlineLead: 'Stop paying rigged software rents and',
    headlineAccent: 'rented cloud illusions.',
    subheadline:
      'Per-seat SaaS taxes, $90/TB cloud exit fees, 27.6 GW grid waitlists, and $14M rotorcraft line items are mildly inconvenient. Nobody else seemed eager to fix the lease, so we built the boring, heavy-duty Canadian alternative out back: $0/seat Company OS, bare-metal custody, behind-the-meter power, and -40°C cargo airframes.',
    primaryCta: 'Request NDA Technical Briefing',
    secondaryCta: 'Deploy $0/Seat Company OS',
    assetCaptionTitle: 'Co-Located Clean Infrastructure · Mutual NDA Data Room',
    assetCaptionSubtitle:
      'Your keys, your building, Canadian law—paired with behind-the-meter baseload and honest engineering boundaries.',
    languageLabel: 'Edition',
    metrics: [
      {
        value: '01 · $0 / Seat OS',
        label:
          'Ten daily tools in sealed rooms with human approval before cash moves and a hard monthly cap set by you.',
        targetScope: 'Company OS ($0/Seat) & Metered Usage Cap',
      },
      {
        value: '02 · $0 / TB Egress',
        label:
          'Physical Canadian bare-metal custody under PIPEDA, Alberta PIPA, and Quebec Law 25—no U.S. CLOUD Act subpoenas.',
        targetScope: 'Canadian Bare-Metal Compute & Data Residency',
      },
      {
        value: '03 · $1.8M Cargo Wing',
        label:
          '-40°C hybrid resupply airframe delivering an 8-for-1 procurement ratio, CGP/CPCSC readiness, and honest hover limits.',
        targetScope: 'Cold-Weather Hybrid Airframe & Defense Logistics (NDA)',
      },
    ],
  },
  valueProps: {
    eyebrow: 'Integrated Outcome Architecture',
    heading: 'Built for Institutional Capital, Industrial Offtakers & Public Stakeholders',
    subheading:
      'Every facility couples sealed subsurface energy recovery with complementary industrial loads—eliminating vented waste heat and shortening development timelines while keeping proprietary engineering controls behind NDA.',
    visualCaption: 'Executive briefing room and technical diligence environment in Calgary, Alberta',
    tabs: [
      {
        id: 'power',
        label: 'Baseload Power',
        eyebrow: '01. Behind-the-Meter Generation',
        title: 'Closed-Loop Baseload Electricity Without Aquifer Drawdown',
        summary:
          'Subsurface thermal recovery is engineered as a sealed, closed-loop heat-exchange system to supply continuous electricity on repurposed Alberta industrial corridors.',
        bullets: [
          'Avoids formation brine withdrawal for primary power generation, mitigating pressure-depletion risk',
          'Sited near existing regional transmission and fiber corridors to shorten interconnection lead times',
          'Paired with cold-climate energy storage engineered to support Alberta grid stability programs',
        ],
        metricValue: 'Closed-Loop',
        metricCaption: 'Zero groundwater withdrawal for power generation (subject to pilot validation)',
      },
      {
        id: 'compute',
        label: 'Canadian Compute',
        eyebrow: '02. Canadian Data Residency',
        title: 'Bare-Metal Compute With Physical Key Custody',
        summary:
          'Direct-liquid-cooled compute capacity operates inside Canada under Canadian corporate domicile and transfers captured thermal energy directly into adjacent industrial processes.',
        bullets: [
          'Your keys, your building, Canadian law—zero U.S. CLOUD Act parent compulsion',
          'Direct liquid thermal capture reduces mechanical chiller dependency across sub-zero winters',
          'Zero outbound network egress fees ($0/TB instead of $0.09/GB hyperscaler exit tolls)',
        ],
        metricValue: 'Canada-Hosted',
        metricCaption: 'Structured for domestic enterprise & public-sector data residency',
      },
      {
        id: 'minerals',
        label: 'Critical Minerals',
        eyebrow: '03. Low-Carbon Processing',
        title: 'Closed-Loop Direct Lithium Extraction Offtake',
        summary:
          'Co-located extraction facilities use recovered thermal energy from compute operations to stabilize process temperatures and displace natural-gas boiler demand.',
        bullets: [
          'Replaces fossil-fuel process heating with recovered site thermal output',
          'Eliminates 12–24 month surface solar evaporation ponds on <3% industrial land footprint',
          'Supports domestic Canadian critical-mineral supply chains under standalone commercial offtake agreements',
        ],
        metricValue: 'Hours Not Years',
        metricCaption: 'Closed-loop reinjection paired with formation assays under NDA',
      },
      {
        id: 'stewardship',
        label: 'Water & Site Renewal',
        eyebrow: '04. Regional Stewardship',
        title: 'Circular Water Recovery & Municipal Tax-Base Restoration',
        summary:
          'Repurposing pre-assessed industrial sites converts dormant surface liabilities into active clean-infrastructure assets while safeguarding surrounding watersheds.',
        bullets: [
          'Closed-loop water management engineered to avoid local freshwater aquifer depletion',
          'Prioritizes pre-disturbed industrial footprints outside protected natural wetlands',
          'Structured to restore productive municipal assessment value and skilled regional trades',
        ],
        metricValue: '180-Day Pilot',
        metricCaption: 'Multi-site cold-climate verification gated prior to commercial expansion',
      },
    ],
    visualSpecs: {
      power: {
        boundaryTag: 'Primary Generation · Sealed Subsurface Exchange',
        diligencePath: 'Grid Interconnection & Storage Envelope (NDA)',
      },
      compute: {
        boundaryTag: 'Canadian Custody · Direct Liquid Capture',
        diligencePath: 'Tenancy Isolation & Thermal Handoff Spec (NDA)',
      },
      minerals: {
        boundaryTag: 'Offtake Co-Location · Non-Fossil Thermal Supply',
        diligencePath: 'Extraction Kinetics & 180-Day Pilot Gates (NDA)',
      },
      stewardship: {
        boundaryTag: 'Site Renewal · Circular Water Containment',
        diligencePath: 'AER / Municipal Corridor Assessment Portfolio (NDA)',
      },
    },
  },
  bento: {
    eyebrow: 'Deployment Architectures',
    heading: 'Solving Three Bottlenecks With One Integrated Footprint',
    subheading:
      'By pairing clean subsurface heat recovery with complementary industrial loads, our scalable site models address grid bottlenecks, fossil process-heating emissions, and legacy infrastructure renewal.',
    corridor: {
      eyebrow: '01. Repurposed Alberta Corridors',
      title: 'Cascaded Economics Without Greenfield Delay',
      body: 'Conventional data centers and mineral plants vent or combust heat in isolation. Our co-located facility model pairs pre-screened industrial sites near existing grid and fiber corridors so compatible thermal stages support one another.',
      badge: 'Pre-screened Alberta corridors · Mutual NDA technical room',
      cta: 'Request brief',
    },
    modular: {
      eyebrow: '02. Modular Canadian Edge Nodes',
      title: 'Compact Bare-Metal Compute & Specialty Manufacturing',
      body: 'Single-pad modular installations designed for low-latency regional AI inference, strict Canadian data residency, and specialized cold-climate hardware production under mutual NDA and applicable clearances.',
      badge: 'Canadian data residency track',
      cta: 'Explore track',
    },
    hubs: {
      eyebrow: '03. Commercial Industrial & Mineral Hubs',
      title: 'Multi-Site Compute, Lithium & Botanical Co-Location',
      body: 'Multi-well regional complexes combining high-density AI training capacity, thermally integrated direct lithium extraction, and controlled-environment agriculture on a shared thermal loop.',
      badge: 'Separate commercial offtake agreements',
      cta: 'Explore offtake',
    },
    diligence: {
      eyebrow: '04. Phased Diligence & IP Protection',
      title: 'Disciplined Engineering Validation Before Expansion',
      body: 'Provincial context is grounded in published Alberta Energy Regulator (AER), Orphan Well Association (OWA), and Alberta Geological Survey (AGS) reports. Site-level identifiers, thermal parameters, and control logic remain protected behind mutual NDA.',
      stats: [
        {
          value: '180 Days',
          caption: 'Planned multi-site cold-climate pilot validation gate',
        },
        {
          value: 'Closed-Loop',
          caption: 'Zero brine withdrawal for primary power generation',
        },
        {
          value: 'Mutual NDA',
          caption: 'Technical data room gated for qualified counterparties',
        },
      ],
    },
    imageAlt: 'Precision direct liquid cooling heat-exchange assembly',
  },
  testimonials: {
    eyebrow: 'Governance & Pilot Validation',
    heading: 'Disciplined Validation Before Commercial Scale',
    subheading:
      'Every engineering model, site profile, and compliance milestone is structured for phased verification and transparent diligence under mutual NDA.',
    previousLabel: 'Previous governance checkpoint',
    nextLabel: 'Next governance checkpoint',
    ctaLabel: 'Request Diligence Brief',
    items: [
      {
        id: 'regulatory-alignment',
        quote:
          'Site transitions are structured in alignment with Alberta Energy Regulator (AER) frameworks and provincial environmental stewardship rules, prioritizing disturbed industrial pads outside natural wetlands.',
        authorName: 'Subsurface & Regulatory Governance',
        authorRole: 'Environmental & Municipal Alignment',
        organization: 'Alberta Basin Development Program',
        outcomeMetric: 'Gate 01 · AER Alignment',
        engagementScope: 'Subject to formal regulatory approvals',
      },
      {
        id: 'residency-posture',
        quote:
          'Canadian bare-metal compute clusters are architected for physical data residency and isolated network topologies, with security controls assessed progressively against applicable federal and enterprise baselines.',
        authorName: 'Canadian Custody & Security Posture',
        authorRole: 'Bare-Metal Residency Architecture',
        organization: 'Enterprise & Public-Sector Track',
        outcomeMetric: 'Gate 02 · Domestic Residency',
        engagementScope: 'Formal certification subject to audit',
      },
      {
        id: 'pilot-program',
        quote:
          'Before scaling across broader lease clusters, a constrained 180-day multi-site pilot validates winter thermal stability, mineral recovery kinetics, water stewardship, and grid-ancillary reliability.',
        authorName: '180-Day Cold-Climate Pilot',
        authorRole: 'Phase 1 Engineering Verification',
        organization: 'Diligence & Data-Room Track',
        outcomeMetric: 'Gate 03 · Pilot Verification',
        engagementScope: 'Technical data shared under NDA',
      },
    ],
  },
  faq: {
    eyebrow: 'Plain-English Verification FAQ',
    heading: 'Direct Answers on Pricing, Custody, Cold Weather & Proof',
    subheading:
      'Zero marketing fog. Straight engineering and commercial answers for solo founders, CTOs, logistics officers, and industrial buyers.',
    ndaCtaTitle: 'Need wellsite filings, cold-chamber flight logs, or ICP-MS lab splits?',
    ndaCtaBody: 'Qualified counterparties review unredacted test artifacts inside our Calgary NDA data room.',
    ndaCtaButton: 'Request NDA Data Room',
    items: [
      {
        id: 'groundwater-safety',
        question: 'Why pay $0 per seat instead of standard per-user SaaS pricing?',
        answer:
          'Per-seat software taxes penalize hiring and charge the same rent whether an apprentice opens the app twice a month or twenty times a day. You pay only wholesale metered compute tokens at cost against a hard monthly spending cap that halts execution before a single surprise dollar leaves your account.',
      },
      {
        id: 'pilot-maturity',
        question: 'Does a Canadian region on a U.S. hyperscaler actually protect us from foreign subpoenas?',
        answer:
          'No. Approximately 80% of domestic enterprise workloads sit on US-parented cloud infrastructure that remains reachable under 18 U.S.C. § 2713 (U.S. CLOUD Act) regardless of datacentre city. Physical hardware and legal corporate custody inside Canada eliminates that foreign parent compulsion.',
      },
      {
        id: 'independent-offtake',
        question: 'Where does the $1.8M hybrid cargo airframe beat a helicopter—and where does it lose?',
        answer:
          'The hybrid fixed-wing airframe delivers an 8-for-1 acquisition cost ratio and superior cold-weather endurance on prepared or ice airstrips. It does not replace out-of-ground-effect vertical sling hoisting where zero landing strip exists—utility rotorcraft win hover-hoist missions cleanly.',
      },
      {
        id: 'ip-nda-access',
        question: 'Why are key security traces, airframe castings, and assay formulas held behind mutual NDA?',
        answer:
          'Publishing kernel firewall rules, controlled defense castings, or brine-sorbent chemistry on the public web hands competitors and adversaries the exact blueprint you are paying to protect. Signed evaluators inspect full logs and lab splits under mutual NDA.',
      },
      {
        id: 'privacy-compliance',
        question: 'How do you handle PIPEDA, Alberta PIPA, Quebec Law 25, and CASL on this portal?',
        answer:
          'This portal loads zero third-party ad pixels or cross-site beacons and suppresses proactive cookie banners outside EU/EEA jurisdictions. Briefing submissions retain strictly necessary business scoping fields in Calgary, and optional updates require separate CASL opt-in.',
      },
      {
        id: 'grid-resilience',
        question: 'How do power pads bypass Alberta’s 27.6 GW grid queue and -40°C pool spikes?',
        answer:
          'Behind-the-meter closed-loop generation and thermal co-location eliminate utility interconnection waits aligned with Bill 8 and AR 117/2026 Bring-Your-Own-Generation rules, insulating compute and mineral loads from the top 5% of winter hours that drive 42% of spot power bills.',
      },
    ],
  },
  contact: {
    eyebrow: 'Confidential Briefings & NDA Data Room',
    heading: 'Schedule an Executive Infrastructure Briefing',
    subheading:
      'Select your partnership track and optionally request a mutual NDA. Our Calgary leadership team responds within one business day.',
    stepLabels: ['1. Identity & Org', '2. Track & NDA', '3. Brief & Consent'],
    nameLabel: 'Full Name',
    emailLabel: 'Work Email',
    companyLabel: 'Organization',
    roleLabel: 'Role / Title',
    scopeLabel: 'Partnership Track',
    budgetLabel: 'Engagement Scale',
    messageLabel: 'Briefing Objectives & Questions',
    consentLabel:
      'I consent to the collection and use of this inquiry under PIPEDA, Alberta PIPA, and our Privacy Policy solely to evaluate and respond to my briefing request.',
    nextStepLabel: 'Continue',
    prevStepLabel: 'Back',
    submitLabel: 'Request Executive Briefing',
    submittingLabel: 'Recording Inquiry...',
    serviceScopes: [
      'Canadian Bare-Metal Compute & Data Residency',
      'Critical Minerals & Brine Co-Location',
      'Behind-the-Meter Baseload Power & Site Pads',
      'Municipal, Landowner & Regulatory Partnerships',
      'Cold-Weather Hybrid Airframe & Defense Logistics (NDA)',
    ],
    budgetTiers: [
      'Pilot / Feasibility Briefing',
      '$250k – $1M Offtake / Lease',
      '$1M – $5M Node Deployment',
      '$5M+ Institutional Capital',
    ],
    receiptTitle: 'Consultation Request Confirmed',
    selectedTrackLabel: 'Selected Track:',
    scopeLinkLabel: 'Scope',
    optionalLabel: 'Optional',
    requiredHint: 'Required fields marked with',
    editLabel: 'Edit',
    termsLabel: 'Terms',
    targetTimelineLabel: 'Target Timeline',
    timelineOptions: ['Immediate (< 30 days)', '1–3 Months', '3–6 Months', 'Exploratory'],
    ndaRequestLabel: 'Request a mutual NDA & confidential technical data-room access prior to diligence',
    caslOptInLabel:
      'Optional (CASL): Send me periodic milestone updates on the Alberta pilot program. You may withdraw consent at any time.',
    messagePlaceholder:
      'Share your compute, mineral offtake, capital, or regional partnership goals and diligence timeline.',
    messageError: 'Please share a brief overview of your project.',
    consentError: 'Privacy consent is required to submit this consultation request.',
    nameErrorMin: 'Enter at least 2 characters.',
    nameErrorInvalid: 'Enter a valid full name.',
    emailErrorInvalid: 'Enter a valid work email address.',
    companyErrorMin: 'Organization name must be at least 2 characters.',
    companyErrorInvalid: 'Enter a valid organization name.',
    submitErrorTitle: 'Unable to submit inquiry',
    submitErrorSuffix: 'You can also reach us directly at',
    copyIdLabel: 'Copy ID',
    copiedLabel: 'Copied',
    receiptLabels: {
      scope: 'Engagement Scope',
      budget: 'Budget Tier',
      timeline: 'Target Timeline',
      nda: 'Mutual NDA',
      ndaRequested: 'Requested',
      standardReview: 'Standard Review',
      nextStepsTitle: 'Next Steps',
      nextStepsBody:
        'Save your Reference ID above to check consultation status anytime. A principal solutions architect will follow up within one business day.',
      submitAnother: 'Submit Another Inquiry',
    },
    diligenceGuide: {
      heading: 'How Diligence & Briefings Work',
      subheading:
        'Every briefing request is reviewed directly by our Calgary executive and technical team—never routed blindly.',
      steps: [
        {
          title: 'Track Alignment & Scope Review',
          body: 'We match your inquiry to the appropriate commercial lead—AI compute residency, mineral offtake, capital, or municipal partnerships.',
        },
        {
          title: 'Mutual NDA & Confidential Data Room',
          body: 'When requested, we issue a standard mutual NDA prior to sharing site portfolios, engineering tolerances, and regulatory filings.',
        },
        {
          title: 'Executive Briefing & Pilot Roadmap',
          body: 'Review commercial contracting structures, 180-day pilot validation milestones, and regional deployment schedules with leadership.',
        },
      ],
      lookupToggle: 'Track Existing Consultation Request',
      lookupIdPlaceholder: 'Reference ID (inq_...)',
      lookupEmailPlaceholder: 'Work email used at submission',
      lookupChecking: 'Checking...',
      lookupCheckBtn: 'Check Status',
      lookupStatusLabel: 'Status:',
      lookupTimelineLabel: 'Timeline:',
      lookupScopeLabel: 'Scope:',
    },
  },
  cookieConsent: {
    bannerTitle: 'Zero Third-Party Trackers on lxv.app',
    bannerBody:
      'We load zero advertising pixels or cross-site beacons. Under EU/EEA ePrivacy rules, we ask before measuring first-party Core Web Vitals or briefing route timing.',
    acceptAll: 'Enable Diagnostics',
    rejectOptional: 'Keep Zero Trackers',
    managePreferences: 'Storage Ledger',
    savePreferences: 'Save Ledger State',
    essentialTitle: 'First-Party Session & Locale State',
    essentialDesc: 'Browser storage only (lxv_lang, sovereign.consentPreferences.v1). Required to remember your selected language and this privacy choice.',
    analyticsTitle: 'First-Party Web Vitals Timing',
    analyticsDesc: 'In-session page rendering latency only. No third-party analytics SDKs, fingerprinting, or cross-domain IDs.',
    aiTelemetryTitle: 'Briefing Route Health Timing',
    aiTelemetryDesc: 'Captures /api/contact response timings for uptime verification; never inspects inquiry payload contents.',
    activeLabel: 'Required',
    eyebrowEu: 'ePrivacy Notice',
    eyebrowNonEu: 'Storage & Custody Ledger',
    inspectStorageCta: 'Inspect Keys',
    closeLabel: 'Close storage ledger',
    drawerSubtitle: 'Complete inventory of browser keys written by LXV Inc. (Λ Ξ V) on this origin.',
    jurisdictionLabel: 'Detected Region',
    frameworkLabel: 'Governing Rule',
    signalSourceLabel: 'Detection Signal',
    euFrameworkName: 'EU ePrivacy Directive & GDPR Art. 6',
    nonEuFrameworkName: 'PIPEDA · Alberta PIPA · Zero-Tracker Default',
    euRegionLabel: 'EU / EEA / UK Notice Active',
    nonEuRegionLabel: 'Outside EU (Proactive Banner Suppressed)',
    gpcActiveNotice: 'Global Privacy Control (Sec-GPC) signal detected — optional diagnostics remain locked off by default.',
    zeroAdTechNote: 'Zero Meta Pixel, Google Ads, LinkedIn Insight, or programmatic trackers exist in this bundle.',
    storageInventoryHeading: 'Browser Storage & Toggleable Diagnostics',
    custodyNote: 'Submitted executive briefings are stored directly in Calgary, Alberta (CA-AB) under mutual NDA review.',
    signalLabels: {
      override: 'URL Verification Flag',
      'edge-header': 'Edge Geo Header',
      timezone: 'Browser Timezone',
      'locale-tag': 'Locale Subtag',
      default: 'Default Posture',
    },
  },
  legal: {
    privacy: {
      slug: 'privacy',
      title: 'Canadian Privacy Policy (PIPEDA & PIPA)',
      subtitle: 'PIPEDA, Alberta PIPA & Quebec Law 25 Notice',
      effectiveDate: 'Effective November 27, 2026',
      summary:
        'Explains how business inquiry fields submitted through this site are collected, used, safeguarded, and retained under applicable Canadian privacy legislation.',
      sections: [
        {
          heading: '1. Accountability & Purpose Limitation',
          body: 'LXV Inc. (operating under the corporate mark Λ Ξ V) collects business contact details (name, work email, organization, role, partnership track, and project notes) solely to respond to executive briefing requests and evaluate mutual NDA eligibility. Inquiries are handled under oversight of our Privacy Officer at briefings@lxv.app.',
        },
        {
          heading: '2. Safeguards & Cross-Border Transparency',
          body: 'Submissions are validated over TLS, protected against automated abuse, and stored in parameterized database storage with server-side credentials isolated from browser clients. Where third-party webhook or cloud processors operate outside Canada, foreign authorities may access data under applicable local laws.',
        },
        {
          heading: '3. Retention, Access & Withdrawal of Consent',
          body: 'Inquiry records are retained for up to 180 days unless an active commercial or NDA relationship begins. You may request access, correction, erasure, or withdraw optional marketing consent under CASL at any time by contacting our Privacy Officer.',
        },
      ],
    },
    terms: {
      slug: 'terms',
      title: 'Terms of Access & Forward-Looking Notice',
      subtitle: 'Informational Use, Non-Offering & Confidentiality',
      effectiveDate: 'Effective November 27, 2026',
      summary:
        'Governs access to this public website, clarifies that no securities offering is made here, and sets expectations around forward-looking infrastructure statements.',
      sections: [
        {
          heading: '1. Informational Purpose & Non-Offering Disclaimer',
          body: 'Materials on this site are provided for general corporate and partnership information only and do not constitute an offer to sell, or a solicitation of an offer to buy, any securities or financial instruments in any Canadian province or other jurisdiction.',
        },
        {
          heading: '2. Forward-Looking & Pilot-Stage Statements',
          body: 'Descriptions of planned pilot programs, thermal integration architectures, and future deployment models reflect engineering objectives subject to field validation, permitting, financing, and market conditions. Actual outcomes may differ materially.',
        },
        {
          heading: '3. Intellectual Property & Mutual NDA Gate',
          body: 'All site trademarks, copy, and public diagrams remain the property of LXV Inc. (operating under the corporate mark Λ Ξ V). Detailed geological data, engineering tolerances, and proprietary control logic are disclosed solely under executed mutual NDA.',
        },
      ],
    },
    cookies: {
      slug: 'cookies',
      title: 'Cookie, Storage & CASL Consent Notice',
      subtitle: 'Transparent Client Storage & Electronic Communications',
      effectiveDate: 'Effective November 27, 2026',
      summary:
        'Documents all client storage keys used by this website and separates essential session state from optional diagnostics and CASL electronic marketing consent.',
      sections: [
        {
          heading: '1. Strictly Necessary Storage',
          body: 'Stores your selected interface language and privacy consent choice locally without setting third-party advertising cookies or cross-site behavioral profiles.',
        },
        {
          heading: '2. CASL Electronic Marketing Separation',
          body: 'Submitting a briefing inquiry authorizes a direct response to your request. Ongoing commercial electronic messages (CEMs) are sent only when you separately check the optional updates box, and every message includes sender identification and an instant unsubscribe option.',
        },
      ],
    },
    dpa: {
      slug: 'dpa',
      title: 'GDPR Data Processing Agreement (DPA)',
      subtitle: 'Canadian & GDPR Art. 28 Data Protection Addendum',
      effectiveDate: 'Effective November 27, 2026',
      summary:
        'Defines data-handling safeguards, encryption controls, sub-processor governance, and incident response commitments for enterprise counterparties.',
      sections: [
        {
          heading: '1. Processing Scope & Data Residency Commitment',
          body: 'Commercial customer workloads are structured for Canadian data residency. Inquiry data is processed strictly for pre-contractual briefing coordination and mutual NDA onboarding.',
        },
        {
          heading: '2. Technical & Organizational Measures (TOMs)',
          body: 'Controls include parameterized database queries, TLS transport encryption, origin checks, sliding-window rate limiting, and documented incident escalation procedures.',
        },
      ],
    },
    accessibility: {
      slug: 'accessibility',
      title: 'WCAG 2.2 AA & ACA Accessibility Statement',
      subtitle: 'Accessible Canada Act & Web Accessibility Alignment',
      effectiveDate: 'Effective November 27, 2026',
      summary:
        'Documents our commitment to WCAG 2.2 Level AA conformance, semantic landmarks, keyboard navigation, and accessible consultation workflows.',
      sections: [
        {
          heading: '1. Accessible Interface Architecture',
          body: 'Interactive tabs, carousels, accordions, modal dialogs, and multi-step forms implement WAI-ARIA roles, skip-to-content navigation, visible focus rings, and minimum 4.5:1 foreground contrast.',
        },
        {
          heading: '2. Feedback & Alternative Formats',
          body: 'If you encounter an accessibility barrier or require executive briefing materials in an alternative format, please contact briefings@lxv.app.',
        },
      ],
    },
  },
  organization: {
    brandName: 'LXV Inc.',
    brandMark: 'Λ Ξ V',
    brandPillars: 'Defense | Energy | Compute',
    legalName: 'LXV Inc.',
    tagline:
      'LXV Inc. (Λ Ξ V | Defense | Energy | Compute) is an Alberta-based deep-technology, critical minerals, and autonomous infrastructure enterprise operating under the corporate mark Λ Ξ V.',
    email: 'briefings@lxv.app',
    phone: '',
    streetAddress: 'Suite 1400, 333 7 Avenue SW',
    city: 'Calgary, AB',
    postalCode: 'T2P 2Z1',
    country: 'CA',
    openingHours: 'Mo-Fr 08:00-17:00 MST',
    copyrightNotice: '© 2026 LXV Inc. (Λ Ξ V). Informational only — not an offer of securities.',
  },
  viewHeaders: {
    returnToOverview: 'Return to Full Executive Overview',
    modes: {
      architecture: {
        eyebrow: 'Deployment Architectures & Corridor Typology',
        breadcrumb: 'Deployments',
        title: 'Modular & Commercial Clean-Infrastructure Topologies',
        summary:
          'Explore how closed-loop subsurface heat recovery, Canadian-hosted AI compute, and thermally integrated mineral extraction co-locate on pre-disturbed Alberta industrial corridors.',
        pillars: [
          'Modular Single-Pad Bare-Metal Nodes',
          'Commercial Multi-Well Mineral Hubs',
          'Sealed Closed-Loop Power Generation',
        ],
      },
      benchmarks: {
        eyebrow: 'Governance, Regulatory Alignment & Validation Gates',
        breadcrumb: 'Governance',
        title: 'Phased Engineering Verification & Canadian Compliance Posture',
        summary:
          'Every project milestone advances through explicit regulatory, watershed, and 180-day cold-climate pilot verification gates prior to broader lease expansion.',
        pillars: [
          'AER & Provincial Watershed Alignment',
          'Canadian Data Residency Architecture',
          '180-Day Cold-Climate Validation Gate',
        ],
      },
      'lead-studio': {
        eyebrow: 'Confidential Executive Briefings & NDA Data Room',
        breadcrumb: 'Briefings',
        title: 'Direct Principal Diligence Across Five Commercial Tracks',
        summary:
          'Route your mandate to our Calgary engineering team for Company OS caps, bare-metal compute custody, behind-the-meter power pads, cold-weather airframes, or mineral offtake.',
        pillars: [
          'Mutual NDA Technical Data Room',
          'Calgary Engineering Team Response (< 1 Business Day)',
          'PIPEDA / PIPA & CASL Compliant Intake',
        ],
      },
    },
  },
  footer: {
    legalHeading: 'Legal & Compliance',
    crawlerHeading: 'Crawler Index',
    dpaLinkLabel: 'GDPR DPA (Art. 28)',
    accessibilityLinkLabel: 'WCAG 2.2 AA Statement',
    htmlSitemapLabel: 'HTML Sitemap',
    forwardNoticeButton: 'Forward-Looking Notice',
    privacyNoticeButton: 'Canadian Privacy & CASL',
    forwardNoticeTitle: 'Informational & Forward-Looking Notice',
    forwardNoticeBody:
      'Content on this website is provided for general partner information only and does not constitute an offer to sell or solicit any securities.',
    forwardNoticeSub:
      'Pilot timelines, thermal integration models, and deployment pathways remain subject to field verification, regulatory approvals, and formal agreements under mutual NDA.',
    privacyNoticeTitle: 'Canadian Privacy & CASL Notice',
    privacyNoticeBody:
      'Briefing inquiries are handled in alignment with PIPEDA, Alberta PIPA, and Canada’s Anti-Spam Legislation (CASL). Only essential business contact fields are collected to respond to your request.',
    privacyNoticeSub:
      'Optional updates require separate explicit consent and may be withdrawn at any time. See our full Privacy Policy and Cookie Disclosure for details.',
    closeLabel: 'Close',
  },
  sitemapPage: {
    seoTitle: 'HTML Sitemap | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Complete directory of LXV Inc. (Λ Ξ V | Defense | Energy | Compute) commercial pillars, Canadian legal & privacy notices, and machine-readable sitemaps.',
    eyebrow: 'Site Directory & Public Governance Index',
    title: 'Corporate Site Directory',
    subtitle:
      'Public index of all seven commercial pillars, governance validation gates, Canadian privacy and CASL disclosures, and crawler sitemaps.',
    searchLabel: 'Filter directory links',
    searchPlaceholder: 'Filter pages, governance docs, or endpoints...',
    clearSearchLabel: 'Clear filter',
    noResultsLabel: 'No directory entries matched your search query.',
    executiveViewsTitle: 'Commercial Pillars & Executive Views',
    legalTitle: 'Legal & Canadian Compliance',
    machineEndpointsTitle: 'Machine-Readable Endpoints',
    overviewTitle: 'Overview Hub',
    overviewDesc: 'Grounded-absurdist thesis, 2026 public indictment grid & NDA proof dossiers',
    architectureDesc: 'Modular single-pad nodes and commercial regional complexes',
    benchmarksDesc: 'AER alignment, residency posture, and 180-day verification gates',
    leadStudioDesc: 'Track-routed consultation intake and consultation status lookup',
  },
  legalPage: {
    governanceLabel: 'Corporate Governance & Privacy Office',
    frameworkHeading: 'Enterprise Governance & Legal Framework',
  },
  notFoundPage: {
    seoTitle: 'Page Not Found (404) | LXV Inc. (Λ Ξ V)',
    seoDescription: 'The requested page or governance route does not exist on LXV Inc. (Λ Ξ V).',
    eyebrow: 'Route Out Back',
    title: 'That address isn’t on the blueprint.',
    summary:
      'Paying $90 a terabyte to retrieve a missing invoice is one kind of mystery; landing on an unbuilt URL is another. Grab a hot coffee and route back to the seven working pillars or the site directory.',
    returnHomeLabel: 'Return to Root Hub',
    viewSitemapLabel: 'View Site Directory',
  },
};

export const FR_BUNDLE: EnterpriseLocaleBundle = {
  locale: SUPPORTED_LOCALES[3],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Défense · Énergie · Calcul | Haute technologie en Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V | Défense | Énergie | Calcul) est une entreprise albertaine de technologies de pointe, minéraux critiques et infrastructures autonomes opérant sous la marque d’entreprise Λ Ξ V.',
    ogSiteName: 'LXV Inc. (Λ Ξ V)',
    imageAlt: 'Monolithes de verre fumé et modules d’infrastructure souveraine',
    professionalServiceType: 'Haute technologie, Minéraux critiques et Infrastructure autonome',
    areaServed: 'Alberta et Canada',
  },
  nav: {
    architecture: 'Déploiements',
    capabilities: 'Solutions',
    clients: 'Gouvernance',
    faq: 'FAQ',
    contact: 'Contact',
    primaryCta: 'Demander un briefing',
    skipToContent: 'Aller au contenu principal',
    sitemap: 'Plan du site HTML',
    overview: 'Aperçu',
  },
  hero: {
    eyebrow: 'Infrastructure propre en Alberta · Énergie de base · Calcul souverain',
    headlineLead: 'Transformez les actifs énergétiques inactifs en',
    headlineAccent: 'Énergie propre, Calcul IA et Minéraux critiques',
    subheadline:
      'Nous concevons des pôles géothermiques en boucle fermée sur des sites industriels réhabilités en Alberta, regroupant électricité propre de base, infrastructure IA hébergée au Canada et traitement minéral sobre en carbone sans puiser dans les aquifères locaux.',
    primaryCta: 'Demander un briefing exécutif',
    secondaryCta: 'Explorer les modèles de partenariat',
    assetCaptionTitle: 'Infrastructure colocalisée · Salle de données sous NDA mutuel',
    assetCaptionSubtitle:
      'Alimentation dédiée hors réseau principal, résidence canadienne des données et réutilisation thermique par étapes.',
    languageLabel: 'Langue',
    metrics: [
      {
        value: '01 · Énergie de base',
        label:
          'Récupération thermique souterraine en boucle fermée sans extraction de saumure pour l’électricité (validation pilote prévue)',
        targetScope: 'Énergie propre de base et capital infrastructure',
      },
      {
        value: '02 · Calcul souverain',
        label:
          'Infrastructure canadienne à refroidissement liquide conçue pour la résidence nationale des données',
        targetScope: 'Calcul IA souverain et résidence canadienne des données',
      },
      {
        value: '03 · Minéraux critiques',
        label:
          'Extraction thermiquement intégrée réduisant le recours au chauffage par combustibles fossiles',
        targetScope: 'Minéraux critiques et colocalisation thermique',
      },
    ],
  },
  valueProps: {
    eyebrow: 'Architecture axée sur les résultats',
    heading: 'Conçu pour le capital institutionnel, les acheteurs industriels et les collectivités',
    subheading:
      'La colocalisation de l’énergie propre et de procédés thermiques complémentaires réduit les pertes et accélère la revitalisation des sites—sans exposer nos procédés exclusifs.',
    visualCaption: 'Salle de briefing exécutif et diligence technique à Calgary, Alberta',
    tabs: [
      {
        id: 'power',
        label: 'Énergie de base',
        eyebrow: '01. Production hors réseau principal',
        title: 'Électricité de base en boucle fermée sans puisage aquifère',
        summary:
          'La récupération thermique souterraine est conçue en boucle fermée étanche afin de fournir une électricité continue sur des corridors industriels réhabilités en Alberta.',
        bullets: [
          'Évite le pompage massif de saumure pour la production électrique primaire',
          'Située près des corridors de transport électrique et de fibre optique existants',
          'Associée à un stockage adapté aux climats nordiques pour soutenir la stabilité du réseau',
        ],
        metricValue: 'Boucle fermée',
        metricCaption: 'Aucun puisage d’eau souterraine pour l’électricité (validation pilote prévue)',
      },
      {
        id: 'compute',
        label: 'Calcul souverain',
        eyebrow: '02. Résidence canadienne des données',
        title: 'Calcul IA haute densité colocalisé avec réutilisation thermique',
        summary:
          'La capacité de calcul refroidie par liquide opère au Canada et transfère la chaleur captée vers les procédés industriels voisins.',
        bullets: [
          'Architecture pensée pour la souveraineté et l’isolement physique des données au Canada',
          'Le refroidissement liquide réduit la dépendance aux refroidisseurs mécaniques en hiver',
          'La gestion flexible des charges appuie la réactivité réseau sans interrompre l’apport thermique',
        ],
        metricValue: 'Hébergé au Canada',
        metricCaption: 'Structuré pour les exigences d’entreprises et du secteur public canadiens',
      },
      {
        id: 'minerals',
        label: 'Minéraux critiques',
        eyebrow: '03. Transformation sobre en carbone',
        title: 'Extraction directe du lithium intégrée thermiquement',
        summary:
          'Les installations colocalisées utilisent la chaleur récupérée du calcul pour stabiliser les températures de procédé et réduire l’usage de chaudières au gaz.',
        bullets: [
          'Remplace le chauffage industriel fossile par la chaleur récupérée sur site',
          'Élimine les vastes bassins d’évaporation solaire en surface',
          'Soutient la chaîne canadienne des minéraux critiques sous contrats commerciaux distincts',
        ],
        metricValue: 'Chaleur intégrée',
        metricCaption: 'Conçu pour réduire les émissions thermiques (validation pilote 180 jours)',
      },
      {
        id: 'stewardship',
        label: 'Eau et réhabilitation',
        eyebrow: '04. Gestion territoriale',
        title: 'Boucle hydrique circulaire et revitalisation fiscale municipale',
        summary:
          'La réutilisation de sites industriels déjà perturbés transforme des passifs en actifs propres tout en protégeant les terres agricoles et bassins versants voisins.',
        bullets: [
          'Gestion hydrique en circuit fermé protégeant les aquifères d’eau douce locaux',
          'Implantation prioritaire sur des emprises industrielles existantes hors zones humides naturelles',
          'Restauration de l’assiette fiscale municipale et création d’emplois qualifiés régionaux',
        ],
        metricValue: 'Pilote 180 jours',
        metricCaption: 'Vérification multi-sites en climat froid exigée avant le déploiement commercial',
      },
    ],
    visualSpecs: {
      power: {
        boundaryTag: 'Production primaire · Échange souterrain scellé',
        diligencePath: 'Raccordement réseau et stockage énergétique (NDA)',
      },
      compute: {
        boundaryTag: 'Résidence souveraine · Capture thermique directe',
        diligencePath: 'Isolation physique et transfert thermique (NDA)',
      },
      minerals: {
        boundaryTag: 'Colocalisation minérale · Chaleur sans combustible fossile',
        diligencePath: 'Cinétique d’extraction et jalons pilote 180 jours (NDA)',
      },
      stewardship: {
        boundaryTag: 'Réhabilitation · Circuit hydrique fermé',
        diligencePath: 'Portefeuille d’évaluation AER / municipalités (NDA)',
      },
    },
  },
  bento: {
    eyebrow: 'Architectures de déploiement',
    heading: 'Résoudre trois goulots par une seule emprise intégrée',
    subheading:
      'En couplant la récupération géothermique propre aux charges industrielles complémentaires, nos modèles modulaires réduisent les délais de raccordement et le chauffage fossile.',
    corridor: {
      eyebrow: '01. Corridors industriels réhabilités en Alberta',
      title: 'Économie en cascade sans délai de site vierge',
      body: 'Les centres de données et usines minérales conventionnels dissipent leur chaleur isolément. Notre modèle colocalisé associe des sites pré-évalués près du réseau et de la fibre optique.',
      badge: 'Corridors albertains pré-évalués · Salle technique NDA',
      cta: 'Demander le dossier',
    },
    modular: {
      eyebrow: '02. Nœuds modulaires souverains',
      title: 'Calcul canadien compact et fabrication spécialisée',
      body: 'Installations modulaires sur dalle unique conçues pour l’inférence IA régionale à faible latence, la souveraineté des données au Canada et l’équipement nordique sous NDA.',
      badge: 'Volet résidence canadienne des données',
      cta: 'Explorer le volet',
    },
    hubs: {
      eyebrow: '03. Pôles industriels et miniers commerciaux',
      title: 'Colocalisation calcul, lithium et agriculture contrôlée',
      body: 'Complexes régionaux combinant entraînement IA haute densité, extraction directe du lithium et serres industrielles sur une boucle thermique partagée.',
      badge: 'Contrats commerciaux distincts',
      cta: 'Explorer les contrats',
    },
    diligence: {
      eyebrow: '04. Diligence par étapes et protection PI',
      title: 'Validation technique rigoureuse avant expansion',
      body: 'Le contexte provincial s’appuie sur les rapports publics de l’AER, de l’OWA et de l’AGS. Les identifiants de sites, tolérances thermiques et logiciels restent protégés sous NDA mutuel.',
      stats: [
        {
          value: '180 jours',
          caption: 'Jalon de validation pilote multi-sites en climat froid',
        },
        {
          value: 'Boucle fermée',
          caption: 'Aucune extraction de saumure pour l’électricité primaire',
        },
        {
          value: 'NDA mutuel',
          caption: 'Salle de données réservée aux contreparties qualifiées',
        },
      ],
    },
    imageAlt: 'Assemblage d’échange thermique à refroidissement liquide direct',
  },
  testimonials: {
    eyebrow: 'Gouvernance et validation pilote',
    heading: 'Une validation rigoureuse avant la mise à l’échelle commerciale',
    subheading:
      'Chaque objectif d’ingénierie et de conformité est structuré pour une vérification par étapes sous accord de confidentialité mutuel.',
    previousLabel: 'Jalon précédent',
    nextLabel: 'Jalon suivant',
    ctaLabel: 'Demander un dossier de diligence',
    items: [
      {
        id: 'regulatory-alignment',
        quote:
          'Les transitions de sites sont alignées sur les cadres de l’Alberta Energy Regulator (AER) et les normes environnementales provinciales, en priorisant les emprises déjà perturbées.',
        authorName: 'Gouvernance souterraine et réglementaire',
        authorRole: 'Alignement environnemental et municipal',
        organization: 'Programme Alberta',
        outcomeMetric: 'Jalon 01 · Alignement AER',
        engagementScope: 'Sous réserve des approbations réglementaires',
      },
      {
        id: 'residency-posture',
        quote:
          'Les grappes de calcul souverain sont conçues pour la résidence canadienne des données et des topologies isolées, avec évaluation progressive selon les référentiels applicables.',
        authorName: 'Calcul souverain et sécurité',
        authorRole: 'Architecture de résidence des données',
        organization: 'Volet Entreprises et Secteur Public',
        outcomeMetric: 'Jalon 02 · Résidence nationale',
        engagementScope: 'Certification formelle sujette à audit',
      },
      {
        id: 'pilot-program',
        quote:
          'Avant toute expansion commerciale, un programme pilote de 180 jours valide la stabilité thermique hivernale, l’extraction minérale, la gestion hydrique et la fiabilité réseau.',
        authorName: 'Programme pilote 180 jours',
        authorRole: 'Vérification d’ingénierie Phase 1',
        organization: 'Volet Diligence et Salle de données',
        outcomeMetric: 'Jalon 03 · Validation pilote',
        engagementScope: 'Données techniques sous NDA',
      },
    ],
  },
  faq: {
    eyebrow: 'Questions fréquentes',
    heading: 'Réponses claires sur la maturité, la gouvernance et la protection PI',
    subheading:
      'Transparence pour les investisseurs institutionnels, acheteurs de calcul IA, partenaires miniers et municipalités albertaines.',
    ndaCtaTitle: 'Besoin de dossiers réglementaires, données hydrogéologiques ou modalités commerciales ?',
    ndaCtaBody: 'Les contreparties qualifiées peuvent demander un accès sous NDA mutuel à notre salle de données de Calgary.',
    ndaCtaButton: 'Accéder à la salle NDA',
    items: [
      {
        id: 'groundwater-safety',
        question: 'La géothermie en boucle fermée provoque-t-elle une sismicité induite ou une contamination des eaux ?',
        answer:
          'La boucle énergétique souterraine fonctionne comme un échangeur thermique fermé et scellé sans prélèvement de saumure pour l’électricité, atténuant les risques liés à la dépressurisation. Les examens hydrogéologiques demeurent soumis à l’approbation réglementaire.',
      },
      {
        id: 'pilot-maturity',
        question: 'Les rendements et performances projetés sont-ils déjà prouvés à l’échelle commerciale ?',
        answer:
          'Non. Les modèles actuels combinent les données publiques de l’AGS et de l’AER avec une modélisation déterministe. La stabilité hivernale, les taux d’extraction minérale et la fiabilité réseau seront vérifiés lors d’un pilote structuré de 180 jours.',
      },
      {
        id: 'independent-offtake',
        question: 'Les partenaires peuvent-ils contracter le calcul, les minéraux ou le capital séparément ?',
        answer:
          'Oui. Bien que les systèmes thermiques soient colocalisés sur site, la capacité de calcul IA, l’approvisionnement en minéraux critiques, les partenariats municipaux et le capital sont encadrés par des contrats distincts.',
      },
      {
        id: 'ip-nda-access',
        question: 'Pourquoi les identifiants de sites, formules et tolérances ne sont-ils pas publiés en ligne ?',
        answer:
          'Afin de protéger la stratégie foncière et la propriété intellectuelle industrielle, les données de puits, équations thermodynamiques et logiciels de contrôle demeurent confidentiels. Les contreparties qualifiées y accèdent sous NDA mutuel.',
      },
      {
        id: 'privacy-compliance',
        question: 'Comment respectez-vous les lois canadiennes sur la vie privée (LPRPDE, PIPA, Loi 25) et la LCAP ?',
        answer:
          'Le formulaire ne recueille que les coordonnées professionnelles nécessaires au traitement de votre demande de briefing. Les communications électroniques facultatives (LCAP/CASL) exigent un consentement distinct et révocable à tout moment.',
      },
      {
        id: 'grid-resilience',
        question: 'Comment la continuité électrique et l’exploitation hivernale sont-elles assurées ?',
        answer:
          'Chaque site associe production locale en boucle fermée, stockage énergétique nordique et modulation flexible du calcul. Les spécifications de dimensionnement sont accessibles dans la salle de données sous NDA.',
      },
    ],
  },
  contact: {
    eyebrow: 'Briefings confidentiels et salle de données NDA',
    heading: 'Planifier un briefing exécutif',
    subheading:
      'Sélectionnez votre volet de partenariat et demandez au besoin un accord de confidentialité mutuel. Notre équipe de Calgary vous répond sous un jour ouvrable.',
    stepLabels: ['1. Identité', '2. Volet & NDA', '3. Objet & Consentement'],
    nameLabel: 'Nom complet',
    emailLabel: 'Courriel professionnel',
    companyLabel: 'Organisation',
    roleLabel: 'Titre / Fonction',
    scopeLabel: 'Volet de partenariat',
    budgetLabel: 'Échelle d’engagement',
    messageLabel: 'Objectifs du briefing',
    consentLabel:
      'Je consens à la collecte et à l’utilisation de cette demande conformément à la LPRPDE (PIPEDA), à la PIPA de l’Alberta, à la Loi 25 du Québec et à notre Politique de confidentialité uniquement pour répondre à mon briefing.',
    nextStepLabel: 'Continuer',
    prevStepLabel: 'Retour',
    submitLabel: 'Demander un briefing exécutif',
    submittingLabel: 'Enregistrement en cours...',
    serviceScopes: [
      'Calcul IA souverain et résidence canadienne des données',
      'Minéraux critiques et colocalisation thermique',
      'Énergie propre de base et capital infrastructure',
      'Partenariats municipaux, fonciers et réglementaires',
      'Systèmes spécialisés en climat froid (sous NDA)',
    ],
    budgetTiers: [
      'Briefing pilote / faisabilité',
      '250 k$ – 1 M$ Contrat / Bail',
      '1 M$ – 5 M$ Déploiement nœud',
      '5 M$+ Capital institutionnel',
    ],
    receiptTitle: 'Demande de consultation confirmée',
    selectedTrackLabel: 'Volet sélectionné :',
    scopeLinkLabel: 'Modifier',
    optionalLabel: 'Optionnel',
    requiredHint: 'Champs obligatoires indiqués par',
    editLabel: 'Éditer',
    termsLabel: 'Conditions',
    targetTimelineLabel: 'Échéancier cible',
    timelineOptions: ['Immédiat (< 30 jours)', '1–3 mois', '3–6 mois', 'Exploratoire'],
    ndaRequestLabel: 'Demander un NDA mutuel et l’accès à la salle de données confidentielle',
    caslOptInLabel:
      'Optionnel (LCAP) : Recevoir les jalons périodiques du programme pilote en Alberta. Révocable à tout moment.',
    messagePlaceholder:
      'Précisez vos objectifs en calcul IA, approvisionnement minéral, capital ou partenariat municipal.',
    messageError: 'Veuillez décrire brièvement votre projet.',
    consentError: 'Le consentement à la confidentialité est requis pour soumettre cette demande.',
    nameErrorMin: 'Saisissez au moins 2 caractères.',
    nameErrorInvalid: 'Saisissez un nom complet valide.',
    emailErrorInvalid: 'Saisissez une adresse courriel professionnelle valide.',
    companyErrorMin: 'Le nom de l’organisation doit compter au moins 2 caractères.',
    companyErrorInvalid: 'Saisissez un nom d’organisation valide.',
    submitErrorTitle: 'Impossible d’enregistrer la demande',
    submitErrorSuffix: 'Vous pouvez aussi nous écrire à',
    copyIdLabel: 'Copier ID',
    copiedLabel: 'Copié',
    receiptLabels: {
      scope: 'Volet d’engagement',
      budget: 'Échelle budgétaire',
      timeline: 'Échéancier cible',
      nda: 'NDA mutuel',
      ndaRequested: 'Demandé',
      standardReview: 'Revue standard',
      nextStepsTitle: 'Prochaines étapes',
      nextStepsBody:
        'Conservez votre numéro de référence ci-dessus pour suivre votre dossier. Un responsable technique vous contactera sous un jour ouvrable.',
      submitAnother: 'Soumettre une autre demande',
    },
    diligenceGuide: {
      heading: 'Déroulement des briefings et diligences',
      subheading:
        'Chaque demande est examinée directement par notre direction technique et exécutive à Calgary.',
      steps: [
        {
          title: 'Alignement de volet et revue',
          body: 'Nous orientons votre demande vers le responsable concerné : calcul IA, minéraux, capital ou municipalités.',
        },
        {
          title: 'NDA mutuel et salle de données',
          body: 'Sur demande, nous émettons un accord de confidentialité avant de partager les dossiers techniques.',
        },
        {
          title: 'Briefing exécutif et feuille de route',
          body: 'Examinez les contrats commerciaux et les jalons du programme pilote de 180 jours.',
        },
      ],
      lookupToggle: 'Suivre une demande existante',
      lookupIdPlaceholder: 'Numéro de référence (inq_...)',
      lookupEmailPlaceholder: 'Courriel professionnel utilisé',
      lookupChecking: 'Vérification...',
      lookupCheckBtn: 'Vérifier le statut',
      lookupStatusLabel: 'Statut :',
      lookupTimelineLabel: 'Échéancier :',
      lookupScopeLabel: 'Volet :',
    },
  },
  cookieConsent: {
    bannerTitle: 'Zéro traceur tiers sur lxv.app',
    bannerBody:
      'Aucun pixel publicitaire ni suivi inter-sites n’est chargé. En vertu de l’ePrivacy UE/EEE, nous demandons votre accord avant toute mesure Web Vitals interne.',
    acceptAll: 'Activer les diagnostics',
    rejectOptional: 'Zéro traceur',
    managePreferences: 'Registre local',
    savePreferences: 'Enregistrer',
    essentialTitle: 'État interne de langue et session',
    essentialDesc: 'Clés locales uniquement (lxv_lang, sovereign.consentPreferences.v1) pour mémoriser votre langue et ce choix.',
    analyticsTitle: 'Mesure Web Vitals interne',
    analyticsDesc: 'Latence d’affichage en session sans SDK externe, empreinte numérique ni identifiant publicitaire.',
    aiTelemetryTitle: 'Télémétrie de disponibilité des briefings',
    aiTelemetryDesc: 'Mesure uniquement le temps de réponse de /api/contact sans lire le contenu de vos messages.',
    activeLabel: 'Requis',
    eyebrowEu: 'Avis ePrivacy UE',
    eyebrowNonEu: 'Registre de stockage',
    inspectStorageCta: 'Inspecter les clés',
    closeLabel: 'Fermer le registre',
    drawerSubtitle: 'Inventaire complet des clés navigateur écrites par LXV Inc. (Λ Ξ V) sur ce domaine.',
    jurisdictionLabel: 'Région détectée',
    frameworkLabel: 'Cadre applicable',
    signalSourceLabel: 'Signal utilisé',
    euFrameworkName: 'Directive ePrivacy UE & RGPD Art. 6',
    nonEuFrameworkName: 'LPRPDE · Alberta PIPA · Aucun traceur',
    euRegionLabel: 'UE / EEE / R.-U. (Avis requis)',
    nonEuRegionLabel: 'Hors UE (Bannière masquée)',
    gpcActiveNotice: 'Signal Global Privacy Control détecté — les diagnostics optionnels restent désactivés.',
    zeroAdTechNote: 'Aucun pixel Meta, Google Ads, LinkedIn Insight ou traceur publicitaire n’est présent dans ce site.',
    storageInventoryHeading: 'Inventaire navigateur et options',
    custodyNote: 'Les briefings soumis sont conservés à Calgary, Alberta (CA-AB) sous accord de confidentialité.',
    signalLabels: {
      override: 'Paramètre URL',
      'edge-header': 'En-tête géo Edge',
      timezone: 'Fuseau horaire',
      'locale-tag': 'Code pays navigateur',
      default: 'Posture par défaut',
    },
  },
  legal: {
    privacy: {
      slug: 'privacy',
      title: 'Politique de confidentialité canadienne (LPRPDE & PIPA)',
      subtitle: 'Avis LPRPDE (PIPEDA), Alberta PIPA et Loi 25 du Québec',
      effectiveDate: 'En vigueur le 27 novembre 2026',
      summary:
        'Explique comment les coordonnées professionnelles soumises sur ce site sont recueillies, protégées et conservées en vertu des lois canadiennes sur la vie privée.',
      sections: [
        {
          heading: '1. Responsabilité et limitation des finalités',
          body: 'LXV Inc. (marque d’entreprise Λ Ξ V) recueille vos coordonnées professionnelles uniquement pour répondre aux demandes de briefing exécutif et évaluer la signature d’un NDA mutuel via briefings@lxv.app.',
        },
        {
          heading: '2. Mesures de sécurité et transparence',
          body: 'Les soumissions sont chiffrées via TLS, validées côté serveur et stockées par requêtes paramétrées avec isolation stricte des clés privées.',
        },
        {
          heading: '3. Conservation, accès et retrait du consentement',
          body: 'Les dossiers sont conservés jusqu’à 180 jours en l’absence de relation commerciale active. Vous pouvez exercer vos droits d’accès, de rectification ou de retrait LCAP à tout moment.',
        },
      ],
    },
    terms: {
      slug: 'terms',
      title: 'Conditions d’accès et énoncés prospectifs',
      subtitle: 'Usage informatif, absence d’offre de titres et confidentialité',
      effectiveDate: 'En vigueur le 27 novembre 2026',
      summary:
        'Encadre l’accès au site public, précise l’absence de sollicitation financière et rappelle le statut pilote des déploiements.',
      sections: [
        {
          heading: '1. Objet informatif uniquement',
          body: 'Les renseignements figurant sur ce site ne constituent ni une offre de vente ni une sollicitation d’achat de titres financiers dans aucune juridiction.',
        },
        {
          heading: '2. Énoncés prospectifs et phase pilote',
          body: 'Les architectures de récupération thermique et déploiements envisagés demeurent assujettis à la validation pilote de 180 jours et aux approbations réglementaires.',
        },
        {
          heading: '3. Propriété intellectuelle et NDA mutuel',
          body: 'Les marques et textes publics appartiennent à LXV Inc. (Λ Ξ V). Les données géologiques et tolérances d’ingénierie ne sont divulguées que sous NDA mutuel.',
        },
      ],
    },
    cookies: {
      slug: 'cookies',
      title: 'Avis sur les témoins, le stockage et la LCAP',
      subtitle: 'Stockage local transparent et communications électroniques',
      effectiveDate: 'En vigueur le 27 novembre 2026',
      summary:
        'Documente les clés de stockage local essentielles et distingue les demandes de briefing du consentement LCAP distinct.',
      sections: [
        {
          heading: '1. Stockage strictement nécessaire',
          body: 'Conserve votre choix de langue et vos préférences de confidentialité sans recourir à des témoins publicitaires tiers.',
        },
        {
          heading: '2. Séparation LCAP / CASL',
          body: 'Les messages commerciaux périodiques exigent un consentement exprès distinct et incluent un mécanisme de désabonnement immédiat.',
        },
      ],
    },
    dpa: {
      slug: 'dpa',
      title: 'Addenda sur le traitement des données (DPA RGPD)',
      subtitle: 'Addenda canadien et RGPD art. 28',
      effectiveDate: 'En vigueur le 27 novembre 2026',
      summary:
        'Définit les garanties techniques, la résidence canadienne des données et la gouvernance de sécurité pour les clients corporatifs.',
      sections: [
        {
          heading: '1. Portée et résidence canadienne',
          body: 'Les charges commerciales sont structurées pour un hébergement au Canada et un cloisonnement strict des locataires.',
        },
        {
          heading: '2. Mesures techniques et organisationnelles',
          body: 'Comprend requêtes SQL paramétrées, chiffrement TLS, limitation de débit et journalisation d’audit.',
        },
      ],
    },
    accessibility: {
      slug: 'accessibility',
      title: 'Déclaration d’accessibilité WCAG 2.2 AA & ACA',
      subtitle: 'Conformité à la Loi canadienne sur l’accessibilité',
      effectiveDate: 'En vigueur le 27 novembre 2026',
      summary:
        'Confirme notre engagement envers le niveau WCAG 2.2 AA, la navigation clavier et les contrastes normés.',
      sections: [
        {
          heading: '1. Architecture accessible',
          body: 'Les onglets, carrousels, accordéons et formulaires respectent les rôles WAI-ARIA avec liens d’évitement et contraste supérieur à 4,5:1.',
        },
        {
          heading: '2. Rétroaction et formats substituts',
          body: 'Pour toute demande d’accessibilité ou de document en format substitut, écrivez à briefings@lxv.app.',
        },
      ],
    },
  },
  organization: {
    brandName: 'LXV Inc.',
    brandMark: 'Λ Ξ V',
    brandPillars: 'Défense | Énergie | Calcul',
    legalName: 'LXV Inc.',
    tagline:
      'LXV Inc. (Λ Ξ V | Défense | Énergie | Calcul) est une entreprise albertaine de technologies de pointe, de minéraux critiques et d’infrastructures autonomes opérant sous la marque d’entreprise Λ Ξ V.',
    email: 'briefings@lxv.app',
    phone: '',
    streetAddress: 'Suite 1400, 333 7 Avenue SW',
    city: 'Calgary, AB',
    postalCode: 'T2P 2Z1',
    country: 'CA',
    openingHours: 'Mo-Fr 08:00-17:00 MST',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). À titre informatif uniquement — ne constitue pas une offre de titres.',
  },
  viewHeaders: {
    returnToOverview: 'Retour à l’aperçu exécutif complet',
    modes: {
      architecture: {
        eyebrow: 'Architectures de déploiement et typologie des corridors',
        breadcrumb: 'Déploiements',
        title: 'Topologies modulaires et commerciales d’infrastructure propre',
        summary:
          'Découvrez comment la récupération thermique souterraine en boucle fermée, le calcul IA hébergé au Canada et l’extraction minérale cohabitent sur d’anciens corridors industriels albertains.',
        pillars: [
          'Nœuds souverains modulaires sur dalle unique',
          'Pôles miniers commerciaux multipuits',
          'Production électrique étanche en boucle fermée',
        ],
      },
      benchmarks: {
        eyebrow: 'Gouvernance, conformité et jalons de validation',
        breadcrumb: 'Gouvernance',
        title: 'Vérification technique par étapes et conformité canadienne',
        summary:
          'Chaque jalon franchit des validations réglementaires, hydriques et un programme pilote hivernal de 180 jours avant toute expansion commerciale.',
        pillars: [
          'Alignement AER et protection des bassins',
          'Architecture de résidence canadienne',
          'Jalon pilote en climat froid sur 180 jours',
        ],
      },
      'lead-studio': {
        eyebrow: 'Briefings confidentiels et salle de données NDA',
        breadcrumb: 'Briefings',
        title: 'Diligence directe avec nos quatre volets commerciaux',
        summary:
          'Orientez votre mandat vers notre direction de Calgary pour le capital, le calcul souverain, les minéraux critiques ou les partenariats municipaux.',
        pillars: [
          'Salle de données sous NDA mutuel',
          'Réponse de Calgary en moins d’un jour ouvrable',
          'Collecte conforme LPRPDE / PIPA et LCAP',
        ],
      },
    },
  },
  footer: {
    legalHeading: 'Cadre juridique',
    crawlerHeading: 'Index d’exploration',
    dpaLinkLabel: 'DPA RGPD (Art. 28)',
    accessibilityLinkLabel: 'Accessibilité WCAG 2.2 AA',
    htmlSitemapLabel: 'Plan du site HTML',
    forwardNoticeButton: 'Énoncés prospectifs',
    privacyNoticeButton: 'Vie privée & LCAP',
    forwardNoticeTitle: 'Avis informatif et énoncés prospectifs',
    forwardNoticeBody:
      'Le contenu de ce site est fourni à titre informatif uniquement et ne constitue ni une offre ni une sollicitation de valeurs mobilières.',
    forwardNoticeSub:
      'Les calendriers pilotes, modèles thermiques et déploiements demeurent sujets à validation sur le terrain, approbations réglementaires et NDA mutuel.',
    privacyNoticeTitle: 'Confidentialité canadienne et LCAP',
    privacyNoticeBody:
      'Les demandes de briefing sont traitées conformément à la LPRPDE, à l’Alberta PIPA et à la Loi canadienne anti-pourriel (LCAP).',
    privacyNoticeSub:
      'Les mises à jour facultatives exigent un consentement distinct et révocable à tout moment.',
    closeLabel: 'Fermer',
  },
  sitemapPage: {
    seoTitle: 'Plan du site HTML | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Répertoire complet de LXV Inc. (Λ Ξ V) : volets d’infrastructure, avis juridiques canadiens et sitemaps lisibles par machine.',
    eyebrow: 'Répertoire public et gouvernance',
    title: 'Répertoire du site corporatif',
    subtitle:
      'Index public des volets d’infrastructure, jalons de gouvernance, politiques canadiennes et points de terminaison pour moteurs de recherche.',
    searchLabel: 'Filtrer le répertoire',
    searchPlaceholder: 'Filtrer pages, avis juridiques ou index...',
    clearSearchLabel: 'Effacer le filtre',
    noResultsLabel: 'Aucune entrée ne correspond à votre recherche.',
    executiveViewsTitle: 'Vues exécutives',
    legalTitle: 'Cadre juridique canadien',
    machineEndpointsTitle: 'Points de terminaison indexables',
    overviewTitle: 'Accueil exécutif',
    overviewDesc: 'Énergie de base, calcul souverain et colocalisation minérale intégrés',
    architectureDesc: 'Nœuds modulaires sur dalle et complexes industriels régionaux',
    benchmarksDesc: 'Alignement AER, résidence des données et jalons pilote de 180 jours',
    leadStudioDesc: 'Formulaire confidentiel orienté par volet et suivi de dossier',
  },
  legalPage: {
    governanceLabel: 'Bureau de gouvernance corporative et vie privée',
    frameworkHeading: 'Cadre de gouvernance et documents juridiques',
  },
  notFoundPage: {
    seoTitle: 'Page introuvable (404) | LXV Inc. (Λ Ξ V)',
    seoDescription: 'La route demandée n’existe pas sur le site LXV Inc. (Λ Ξ V).',
    eyebrow: 'Route introuvable',
    title: 'La page demandée est introuvable',
    summary:
      'L’adresse demandée ne correspond à aucun volet de briefing actif ni document de gouvernance publié. Revenez à l’accueil ou consultez notre plan du site.',
    returnHomeLabel: 'Retour à l’accueil',
    viewSitemapLabel: 'Voir le répertoire',
  },
};

export const DE_BUNDLE: EnterpriseLocaleBundle = {
  locale: SUPPORTED_LOCALES[1],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Verteidigung · Energie · Computing | Deep-Tech in Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V | Defense | Energy | Compute) ist ein in Alberta ansässiges Deep-Tech-, kritische Rohstoffe- und autonomes Infrastrukturunternehmen unter der Unternehmensmarke Λ Ξ V.',
    ogSiteName: 'LXV Inc. (Λ Ξ V)',
    imageAlt: 'Modulare souveräne Infrastrukturmodule in dunklem Architekturglas',
    professionalServiceType: 'Deep Technology, Kritische Rohstoffe & Autonome Infrastruktur',
    areaServed: 'Alberta & Kanada',
  },
  nav: {
    architecture: 'Standorte',
    capabilities: 'Lösungen',
    clients: 'Governance',
    faq: 'FAQ',
    contact: 'Kontakt',
    primaryCta: 'Briefing anfragen',
    skipToContent: 'Zum Hauptinhalt springen',
    sitemap: 'HTML-Sitemap',
    overview: 'Übersicht',
  },
  hero: {
    eyebrow: 'Saubere Infrastruktur Alberta · Grundlaststrom · Souveränes Computing',
    headlineLead: 'Verwandeln Sie ruhende Energie-Infrastruktur in',
    headlineAccent: 'Grundlaststrom, KI-Rechenleistung & Kritische Rohstoffe',
    subheadline:
      'Wir entwickeln geschlossene Geothermie- und Wärmerückgewinnungs-Hubs auf revitalisierten Industriestandorten in Alberta – für sauberen Grundlaststrom, kanadisches KI-Hosting und emissionsarme Rohstoffverarbeitung ohne Grundwasserentnahme.',
    primaryCta: 'Executive Briefing anfragen',
    secondaryCta: 'Partnerschaftsmodelle erkunden',
    assetCaptionTitle: 'Co-lokalisierte saubere Infrastruktur · Mutual-NDA-Datenraum',
    assetCaptionSubtitle:
      'Dedizierte Grundlastversorgung, kanadische Datensouveränität und stufenweise Abwärmenutzung.',
    languageLabel: 'Sprache',
    metrics: [
      {
        value: '01 · Grundlaststrom',
        label:
          'Geschlossene Tiefenwärmerückgewinnung für kontinuierlichen Strom ohne Soleförderung (Pilotvalidierung geplant)',
        targetScope: 'Sauberer Grundlaststrom & Infrastrukturkapital',
      },
      {
        value: '02 · Souveränes Computing',
        label:
          'Direkt flüssigkeitsgekühlte kanadische Rechenzentren für strikte Datensouveränität und Lastflexibilität',
        targetScope: 'Souveränes KI-Computing & Datensouveränität',
      },
      {
        value: '03 · Kritische Rohstoffe',
        label:
          'Thermisch integrierte Extraktion zur Reduktion fossiler Prozesswärme und Flächennutzung',
        targetScope: 'Kritische Rohstoffe & thermische Co-Lokalisierung',
      },
    ],
  },
  valueProps: {
    eyebrow: 'Ergebnisorientierte Architektur',
    heading: 'Entwickelt für institutionelles Kapital, Abnehmer & öffentliche Träger',
    subheading:
      'Jeder Standort verbindet geschlossene Wärmerückgewinnung mit komplementären Industrielasten – für kürzere Anbindungszeiten unter striktem IP-Schutz.',
    visualCaption: 'Executive Briefing Room und technische Prüfung in Calgary, Alberta',
    tabs: [
      {
        id: 'power',
        label: 'Grundlaststrom',
        eyebrow: '01. Netznahe Eigenstromversorgung',
        title: 'Geschlossener Grundlaststrom ohne Aquifer-Entnahme',
        summary:
          'Die unterirdische Wärmerückgewinnung arbeitet als abgedichtetes, geschlossenes Wärmetauschersystem für kontinuierliche Elektrizität auf revitalisierten Industriekorridoren in Alberta.',
        bullets: [
          'Vermeidet Formationswasser-Förderung zur Stromerzeugung und mindert Druckverlustrisiken',
          'Standorte nahe bestehender Übertragungs- und Glasfaserkorridore verkürzen Anschlusszeiten',
          'Kombiniert mit kältetauglichen Energiespeichern zur Netzstabilisierung in Alberta',
        ],
        metricValue: 'Geschlossen',
        metricCaption: 'Keine Grundwasserentnahme zur Stromerzeugung (Pilotvalidierung ausstehend)',
      },
      {
        id: 'compute',
        label: 'Souveränes Computing',
        eyebrow: '02. Kanadische Datensouveränität',
        title: 'Hochdichtes KI-Computing mit industrieller Wärmenutzung',
        summary:
          'Direkt flüssigkeitsgekühlte Rechenkapazität operiert in Kanada und übergibt gewonnene Wärmeenergie direkt an angrenzende Industrieprozesse statt sie abzuführen.',
        bullets: [
          'Architektur für strikte kanadische Datenresidenz und physische Mandantentrennung',
          'Direkte Flüssigkühlung senkt mechanische Kälteleistung im kanadischen Winter',
          'Flexible Laststeuerung unterstützt Netzstabilitätsdienste ohne Unterbruch der Wärmeübergabe',
        ],
        metricValue: 'Kanada-Hosted',
        metricCaption: 'Konzipiert für kanadische Unternehmens- und Behördenvorgaben',
      },
      {
        id: 'minerals',
        label: 'Kritische Rohstoffe',
        eyebrow: '03. Emissionsarme Aufbereitung',
        title: 'Thermisch integrierte direkte Lithiumextraktion',
        summary:
          'Co-lokalisierte Aufbereitungsanlagen nutzen Abwärme aus dem Rechenbetrieb zur Stabilisierung der Prozesstemperaturen und ersetzen Erdgasbrenner.',
        bullets: [
          'Ersetzt fossile Prozesswärme durch zurückgewonnene Standortenergie',
          'Vermeidet großflächige solare Verdunstungsteiche auf Agrarflächen',
          'Stärkt kanadische Lieferketten für kritische Rohstoffe unter separaten Abnahmeverträgen',
        ],
        metricValue: 'Integrierte Wärme',
        metricCaption: 'Reduziert Prozesswärme-Emissionen (180-Tage-Pilotvalidierung geplant)',
      },
      {
        id: 'stewardship',
        label: 'Wasser & Revitalisierung',
        eyebrow: '04. Regionale Verantwortung',
        title: 'Geschlossener Wasserkreislauf & kommunale Wertschöpfung',
        summary:
          'Die Nachnutzung vorbelasteter Industriestandorte wandelt Altlastflächen in aktive saubere Infrastruktur um und schützt umliegende Einzugsgebiete.',
        bullets: [
          'Geschlossenes Wassermanagement vermeidet lokale Süßwasserentnahme',
          'Priorisiert erschlossene Industrieflächen außerhalb geschützter Feuchtgebiete',
          'Stärkt kommunale Steuereinnahmen und qualifizierte regionale Fachkräfte',
        ],
        metricValue: '180-Tage-Pilot',
        metricCaption: 'Standortübergreifende Kälteverifizierung vor kommerzieller Expansion',
      },
    ],
    visualSpecs: {
      power: {
        boundaryTag: 'Primärstrom · Abgedichteter Tiefenwärmetausch',
        diligencePath: 'Netzanschluss & Speicherhüllkurve (NDA)',
      },
      compute: {
        boundaryTag: 'Datenresidenz · Direkte Flüssigkeitskühlung',
        diligencePath: 'Mandantenisolation & Wärmeübergabe (NDA)',
      },
      minerals: {
        boundaryTag: 'Rohstoff-Co-Lokalisierung · Fossile Wärme ersetzen',
        diligencePath: 'Extraktionskinetik & 180-Tage-Pilotziele (NDA)',
      },
      stewardship: {
        boundaryTag: 'Standort-Revitalisierung · Geschlossener Wasserkreislauf',
        diligencePath: 'AER- und Kommunalbewertungsportfolio (NDA)',
      },
    },
  },
  bento: {
    eyebrow: 'Standort-Architekturen',
    heading: 'Drei Engpässe mit einem integrierten Standort lösen',
    subheading:
      'Durch die Kopplung geschlossener Erdwärme mit komplementären Industrielasten adressieren unsere skalierbaren Modelle Netzengpässe, Prozesswärmeemissionen und Altstandorte.',
    corridor: {
      eyebrow: '01. Revitalisierte Industriekorridore',
      title: 'Kaskaden-Ökonomie ohne Greenfield-Verzug',
      body: 'Konventionelle Rechenzentren und Rohstoffanlagen verlieren Abwärme isoliert. Unser Modell koppelt geprüfte Standorte nahe Stromnetz und Glasfaser.',
      badge: 'Vorgeprüfte Korridore · NDA-Datenraum',
      cta: 'Brief anfragen',
    },
    modular: {
      eyebrow: '02. Modulare souveräne Knoten',
      title: 'Kompaktes kanadisches Computing & Spezialfertigung',
      body: 'Einzelstandort-Module für latenzarme KI-Inferenz, strikte kanadische Datenresidenz und kältetaugliche Hardwarefertigung unter NDA.',
      badge: 'Kanadische Datensouveränität',
      cta: 'Track erkunden',
    },
    hubs: {
      eyebrow: '03. Kommerzielle Industrie- & Rohstoff-Hubs',
      title: 'Multi-Site Computing, Lithium & kontrollierte Agrarwärme',
      body: 'Mehrbrunnen-Komplexe kombinieren dichtes KI-Training, thermisch integrierte Lithiumextraktion und kontrollierte Gewächshaussysteme.',
      badge: 'Separate Abnahmeverträge',
      cta: 'Offtake erkunden',
    },
    diligence: {
      eyebrow: '04. Stufenweise Diligence & IP-Schutz',
      title: 'Disziplinierte Ingenieursvalidierung vor Skalierung',
      body: 'Provinzkontext basiert auf öffentlichen AER-, OWA- und AGS-Berichten. Standortkennungen, Thermoparameter und Steuerungslogik bleiben unter gegenseitigem NDA.',
      stats: [
        {
          value: '180 Tage',
          caption: 'Geplantes standortübergreifendes Winter-Pilotgate',
        },
        {
          value: 'Geschlossen',
          caption: 'Keine Soleförderung für primäre Stromerzeugung',
        },
        {
          value: 'Mutual NDA',
          caption: 'Technischer Datenraum für qualifizierte Partner',
        },
      ],
    },
    imageAlt: 'Präzisions-Wärmetauscher mit direkter Flüssigkeitskühlung',
  },
  testimonials: {
    eyebrow: 'Governance & Pilotvalidierung',
    heading: 'Disziplinierte Validierung vor der kommerziellen Skalierung',
    subheading:
      'Jedes Ingenieurmodell und jeder Genehmigungsmeilenstein wird stufenweise und unter gegenseitigem NDA verifiziert.',
    previousLabel: 'Vorheriger Prüfpunkt',
    nextLabel: 'Nächster Prüfpunkt',
    ctaLabel: 'Prüfungsdossier anfragen',
    items: [
      {
        id: 'regulatory-alignment',
        quote:
          'Standortübergänge folgen den Vorgaben des Alberta Energy Regulator (AER) sowie provinziellen Umweltstandards unter Priorisierung vorbelasteter Industrieflächen außerhalb natürlicher Feuchtgebiete.',
        authorName: 'Untergrund- & Regulierungs-Governance',
        authorRole: 'Umwelt- & Kommunalausrichtung',
        organization: 'Alberta Basin Entwicklungsprogramm',
        outcomeMetric: 'Tor 01 · AER-Ausrichtung',
        engagementScope: 'Vorbehaltlich behördlicher Genehmigungen',
      },
      {
        id: 'residency-posture',
        quote:
          'Souveräne Rechencluster werden für kanadische Datensouveränität und isolierte Netztopologien ausgelegt und stufenweise anhand geltender Unternehmens- und Bundesstandards geprüft.',
        authorName: 'Souveränes Computing & Sicherheit',
        authorRole: 'Kanadische Datenresidenz-Architektur',
        organization: 'Unternehmens- & Öffentlicher Sektor',
        outcomeMetric: 'Tor 02 · Inlandsresidenz',
        engagementScope: 'Formelle Zertifizierung vorbehaltlich Audit',
      },
      {
        id: 'pilot-program',
        quote:
          'Vor einer breiteren Standortskalierung validiert ein 180-tägiges Pilotprogramm die Winter-Wärmestabilität, Mineralextraktion, Wasserwirtschaft und Netzstabilität.',
        authorName: '180-Tage-Kaltklima-Pilot',
        authorRole: 'Phase-1-Ingenieurverifikation',
        organization: 'Diligence- & Datenraum-Track',
        outcomeMetric: 'Tor 03 · Pilotverifikation',
        engagementScope: 'Technische Daten unter NDA',
      },
    ],
  },
  faq: {
    eyebrow: 'Häufige Fragen',
    heading: 'Klare Antworten zu Reifegrad, Governance & IP-Schutz',
    subheading:
      'Transparenz für institutionelle Investoren, Rechenzentrumskunden, Rohstoffabnehmer und kommunale Partner.',
    ndaCtaTitle: 'Benötigen Sie Standortdokumente, hydrogeologische Gutachten oder Vertragskonditionen?',
    ndaCtaBody: 'Qualifizierte Partner können unter gegenseitigem NDA Zugang zu unserem Datenraum in Calgary anfragen.',
    ndaCtaButton: 'NDA-Datenraum anfragen',
    items: [
      {
        id: 'groundwater-safety',
        question: 'Verursacht geschlossene Geothermie induzierte Seismizität oder Grundwasserbelastung?',
        answer:
          'Der unterirdische Kraftwerkskreislauf ist als abgedichtetes, geschlossenes Wärmetauschersystem ohne Soleentnahme konzipiert und vermeidet Lagerstätten-Druckabfall. Standortspezifische hydrogeologische Prüfungen bleiben genehmigungspflichtig.',
      },
      {
        id: 'pilot-maturity',
        question: 'Sind alle Leistungs-, Ertrags- und Verfügbarkeitswerte bereits kommerziell nachgewiesen?',
        answer:
          'Nein. Aktuelle Modelle verbinden öffentliche AGS- und AER-Daten mit deterministischer Prozessmodellierung. Thermische Stabilität, Extraktionsraten und Netzdienlichkeit werden zunächst in einem 180-Tage-Pilotprogramm verifiziert.',
      },
      {
        id: 'independent-offtake',
        question: 'Können Rechenleistung, Mineralabnahme oder Kapitalbeteiligung getrennt beauftragt werden?',
        answer:
          'Ja. Obwohl Energie- und Thermalsysteme physisch gekoppelt sind, werden KI-Kapazitäten, Rohstoffabnahme, kommunale Flächenpartnerschaften und Finanzierung vertraglich separat geregelt.',
      },
      {
        id: 'ip-nda-access',
        question: 'Warum sind exakte Standortdaten, Formeln und Toleranzen nicht öffentlich sichtbar?',
        answer:
          'Zum Schutz der Flächensicherungsstrategie und proprietärer Verfahrenstechnik werden Bohrlochkennungen, Thermodynamik-Gleichungen und Steuerungssoftware nicht veröffentlicht, sondern nach gegenseitigem NDA im Datenraum bereitgestellt.',
      },
      {
        id: 'privacy-compliance',
        question: 'Wie werden kanadischer Datenschutz (PIPEDA/PIPA) und CASL-Vorgaben eingehalten?',
        answer:
          'Das Anfrageformular erhebt ausschließlich geschäftliche Kontaktdaten zur Bearbeitung Ihres Briefings. Laufende Updates erfordern eine separate, jederzeit widerrufbare Einwilligung gemäß CASL.',
      },
      {
        id: 'grid-resilience',
        question: 'Wie sind Ausfallsicherheit und Winterbetrieb gegen Netzschwankungen abgesichert?',
        answer:
          'Jeder Standort kombiniert lokale geschlossene Stromerzeugung mit kältetauglichen Speichern und flexibler Workload-Steuerung. Details sind im NDA-Datenraum dokumentiert.',
      },
    ],
  },
  contact: {
    eyebrow: 'Vertrauliche Briefings & NDA-Datenraum',
    heading: 'Executive Infrastructure Briefing vereinbaren',
    subheading:
      'Wählen Sie Ihren Partnerschaftsbereich und fordern Sie optional eine gegenseitige Geheimhaltungsvereinbarung (NDA) an.',
    stepLabels: ['1. Kontakt & Firma', '2. Bereich & NDA', '3. Briefing & Einwilligung'],
    nameLabel: 'Vollständiger Name',
    emailLabel: 'Geschäftliche E-Mail',
    companyLabel: 'Unternehmen',
    roleLabel: 'Position / Rolle',
    scopeLabel: 'Partnerschaftsbereich',
    budgetLabel: 'Engagement-Umfang',
    messageLabel: 'Projektziele & Fragen',
    consentLabel:
      'Ich stimme der Verarbeitung dieser Anfrage gemäß PIPEDA, Alberta PIPA und unserer Datenschutzerklärung zur Bearbeitung meines Briefings zu.',
    nextStepLabel: 'Weiter',
    prevStepLabel: 'Zurück',
    submitLabel: 'Executive Briefing anfragen',
    submittingLabel: 'Wird gesendet...',
    serviceScopes: [
      'Souveränes KI-Computing & Datensouveränität',
      'Kritische Rohstoffe & thermische Co-Lokalisierung',
      'Sauberer Grundlaststrom & Infrastrukturkapital',
      'Kommunale, Grundeigentümer- & Regulierungspartnerschaften',
      'Kältetaugliche & Verteidigungssysteme (unter NDA)',
    ],
    budgetTiers: [
      'Pilot- / Machbarkeits-Briefing',
      '250k $ – 1 Mio. $ Abnahme / Pacht',
      '1 Mio. $ – 5 Mio. $ Knoten-Rollout',
      '5 Mio. $+ Institutionelles Kapital',
    ],
    receiptTitle: 'Beratungsanfrage bestätigt',
    selectedTrackLabel: 'Ausgewählter Bereich:',
    scopeLinkLabel: 'Ändern',
    optionalLabel: 'Optional',
    requiredHint: 'Pflichtfelder markiert mit',
    editLabel: 'Bearbeiten',
    termsLabel: 'Nutzungsbedingungen',
    targetTimelineLabel: 'Zeitrahmen',
    timelineOptions: ['Sofort (< 30 Tage)', '1–3 Monate', '3–6 Monate', 'Sondierend'],
    ndaRequestLabel: 'Gegenseitiges NDA & vertraulichen Datenraumzugang vorab anfordern',
    caslOptInLabel:
      'Optional (CASL): Regelmäßige Meilenstein-Updates zum Alberta-Pilotprogramm senden (jederzeit widerrufbar).',
    messagePlaceholder:
      'Beschreiben Sie Ihre Ziele zu Rechenleistung, Mineralabnahme, Kapital oder Partnerschaft.',
    messageError: 'Bitte beschreiben Sie Ihr Vorhaben kurz.',
    consentError: 'Für die Übermittlung ist Ihre Datenschutzeinwilligung erforderlich.',
    nameErrorMin: 'Mindestens 2 Zeichen eingeben.',
    nameErrorInvalid: 'Gültigen Namen eingeben.',
    emailErrorInvalid: 'Gültige geschäftliche E-Mail-Adresse eingeben.',
    companyErrorMin: 'Unternehmensname muss mindestens 2 Zeichen enthalten.',
    companyErrorInvalid: 'Gültigen Unternehmensnamen eingeben.',
    submitErrorTitle: 'Anfrage konnte nicht übermittelt werden',
    submitErrorSuffix: 'Sie erreichen uns auch direkt unter',
    copyIdLabel: 'ID kopieren',
    copiedLabel: 'Kopiert',
    receiptLabels: {
      scope: 'Partnerschaftsbereich',
      budget: 'Budgetrahmen',
      timeline: 'Zeitrahmen',
      nda: 'Gegenseitiges NDA',
      ndaRequested: 'Angefragt',
      standardReview: 'Standardprüfung',
      nextStepsTitle: 'Nächste Schritte',
      nextStepsBody:
        'Speichern Sie Ihre Referenz-ID für Statusabfragen. Ein leitender Architekt meldet sich innerhalb eines Werktags.',
      submitAnother: 'Weitere Anfrage senden',
    },
    diligenceGuide: {
      heading: 'Ablauf von Prüfung & Briefing',
      subheading:
        'Jede Anfrage wird direkt durch unser Führungs- und Technikteam in Calgary geprüft.',
      steps: [
        {
          title: 'Bereichszuordnung & Vorprüfung',
          body: 'Wir ordnen Ihr Anliegen dem passenden Fachbereich zu: KI-Residenz, Rohstoffe, Kapital oder Kommunen.',
        },
        {
          title: 'Gegenseitiges NDA & Datenraum',
          body: 'Auf Wunsch stellen wir vor Freigabe technischer Unterlagen ein Standard-Mutual-NDA aus.',
        },
        {
          title: 'Executive Briefing & Pilot-Fahrplan',
          body: 'Besprechen Sie Vertragsstrukturen, 180-Tage-Pilotziele und regionale Zeitpläne.',
        },
      ],
      lookupToggle: 'Bestehende Anfrage verfolgen',
      lookupIdPlaceholder: 'Referenz-ID (inq_...)',
      lookupEmailPlaceholder: 'Verwendete geschäftliche E-Mail',
      lookupChecking: 'Prüfe...',
      lookupCheckBtn: 'Status prüfen',
      lookupStatusLabel: 'Status:',
      lookupTimelineLabel: 'Zeitrahmen:',
      lookupScopeLabel: 'Bereich:',
    },
  },
  cookieConsent: {
    bannerTitle: 'Keine Drittanbieter-Tracker auf lxv.app',
    bannerBody:
      'Wir laden keine Werbepixel oder seitenübergreifenden Tracker. Gemäß EU/EWR-ePrivacy fragen wir vor jeder internen Core-Web-Vitals-Messung um Zustimmung.',
    acceptAll: 'Diagnose aktivieren',
    rejectOptional: 'Ohne Tracker fortfahren',
    managePreferences: 'Speicherregister',
    savePreferences: 'Status sichern',
    essentialTitle: 'Erstanbieter-Sprach- & Einwilligungsstatus',
    essentialDesc: 'Ausschließlich lokale Schlüssel (lxv_lang, sovereign.consentPreferences.v1) für Sprachwahl und diese Auswahl.',
    analyticsTitle: 'Interne Web-Vitals-Laufzeit',
    analyticsDesc: 'Reine Sitzungsladezeiten ohne Drittanbieter-SDKs, Fingerprinting oder Werbe-IDs.',
    aiTelemetryTitle: 'Briefing-Routen-Verfügbarkeit',
    aiTelemetryDesc: 'Erfasst nur Antwortzeiten von /api/contact ohne Einsicht in Ihre Anfrageinhalte.',
    activeLabel: 'Erforderlich',
    eyebrowEu: 'ePrivacy-Hinweis',
    eyebrowNonEu: 'Speicher- & Herkunftsregister',
    inspectStorageCta: 'Schlüssel prüfen',
    closeLabel: 'Speicherregister schließen',
    drawerSubtitle: 'Vollständiges Verzeichnis aller Browser-Schlüssel von LXV Inc. (Λ Ξ V) auf dieser Domain.',
    jurisdictionLabel: 'Erkannte Region',
    frameworkLabel: 'Maßgebliches Recht',
    signalSourceLabel: 'Erkennungssignal',
    euFrameworkName: 'EU-ePrivacy-Richtlinie & DSGVO Art. 6',
    nonEuFrameworkName: 'PIPEDA · Alberta PIPA · Trackerfrei',
    euRegionLabel: 'EU / EWR / UK (Hinweis aktiv)',
    nonEuRegionLabel: 'Außerhalb EU (Banner unterdrückt)',
    gpcActiveNotice: 'Global Privacy Control (Sec-GPC) erkannt — optionale Diagnosen bleiben standardmäßig deaktiviert.',
    zeroAdTechNote: 'Dieses Bundle enthält weder Meta-Pixel, Google Ads, LinkedIn Insight noch Programmatic-Tracker.',
    storageInventoryHeading: 'Browser-Speicher & optionale Diagnosen',
    custodyNote: 'Eingereichte Briefing-Anfragen werden direkt in Calgary, Alberta (CA-AB) unter NDA gespeichert.',
    signalLabels: {
      override: 'URL-Prüfparameter',
      'edge-header': 'Edge-Geo-Header',
      timezone: 'Browser-Zeitzone',
      'locale-tag': 'Länderkennung',
      default: 'Standardstatus',
    },
  },
  legal: {
    privacy: {
      slug: 'privacy',
      title: 'Kanadische Datenschutzerklärung (PIPEDA & PIPA)',
      subtitle: 'Hinweis zu PIPEDA, Alberta PIPA & Québec Law 25',
      effectiveDate: 'Gültig ab 27. November 2026',
      summary:
        'Erläutert Erhebung, Schutz und Aufbewahrung geschäftlicher Kontaktangaben gemäß kanadischem Datenschutzrecht.',
      sections: [
        {
          heading: '1. Zweckbindung & Verantwortlichkeit',
          body: 'LXV Inc. (Unternehmensmarke Λ Ξ V) verarbeitet geschäftliche Kontaktdaten ausschließlich zur Bearbeitung von Executive Briefings und NDA-Prüfungen (briefings@lxv.app).',
        },
        {
          heading: '2. Sicherheitsmaßnahmen',
          body: 'Übertragungen sind TLS-verschlüsselt, serverseitig validiert und über parametrisierte Abfragen ohne clientseitige Zugangsdaten gesichert.',
        },
        {
          heading: '3. Aufbewahrung & Widerruf',
          body: 'Anfragen werden maximal 180 Tage gespeichert, sofern kein aktives Vertrags- oder NDA-Verhältnis entsteht.',
        },
      ],
    },
    terms: {
      slug: 'terms',
      title: 'Nutzungsbedingungen & Zukunftsgerichtete Hinweise',
      subtitle: 'Reine Information, kein Wertpapierangebot',
      effectiveDate: 'Gültig ab 27. November 2026',
      summary:
        'Regelt den Zugriff auf diese Website, stellt klar, dass kein Wertpapierangebot erfolgt, und erläutert den Pilotstatus.',
      sections: [
        {
          heading: '1. Kein Wertpapierangebot',
          body: 'Alle Angaben dienen ausschließlich der allgemeinen Unternehmensinformation und stellen kein Angebot zum Kauf oder Verkauf von Wertpapieren dar.',
        },
        {
          heading: '2. Zukunftsgerichtete Aussagen',
          body: 'Geplante Pilotprogramme und Integrationsmodelle unterliegen Feldvalidierung, Genehmigungen und Marktbedingungen.',
        },
        {
          heading: '3. Geistiges Eigentum & NDA',
          body: 'Marken und Inhalte verbleiben bei LXV Inc. (Λ Ξ V). Technische Toleranzen werden ausschließlich unter gegenseitigem NDA offengelegt.',
        },
      ],
    },
    cookies: {
      slug: 'cookies',
      title: 'Cookie-, Speicher- & CASL-Hinweis',
      subtitle: 'Transparenter lokaler Speicher & elektronische Nachrichten',
      effectiveDate: 'Gültig ab 27. November 2026',
      summary:
        'Dokumentiert alle lokalen Speicherschlüssel und trennt notwendigen Sitzungsstatus von optionaler CASL-Einwilligung.',
      sections: [
        {
          heading: '1. Notwendiger Speicher',
          body: 'Speichert Sprachwahl und Datenschutzeinstellungen lokal ohne Werbe-Cookies.',
        },
        {
          heading: '2. CASL-Trennung',
          body: 'Laufende elektronische Mitteilungen erfordern eine separate Einwilligung mit jederzeitiger Abmeldemöglichkeit.',
        },
      ],
    },
    dpa: {
      slug: 'dpa',
      title: 'DSGVO-Auftragsverarbeitungsvertrag (AVV / DPA)',
      subtitle: 'Kanadischer Datenschutz- & DSGVO Art. 28 Zusatz',
      effectiveDate: 'Gültig ab 27. November 2026',
      summary:
        'Definiert technische Schutzmaßnahmen, Verschlüsselung und Governance-Pflichten für Unternehmenskunden.',
      sections: [
        {
          heading: '1. Verarbeitungszweck & Datenresidenz',
          body: 'Kommerzielle Workloads sind auf kanadische Datenresidenz ausgelegt.',
        },
        {
          heading: '2. Technische & organisatorische Maßnahmen',
          body: 'Parametrisierte Datenbankabfragen, TLS-Verschlüsselung, Ursprungsprüfung und Rate-Limiting.',
        },
      ],
    },
    accessibility: {
      slug: 'accessibility',
      title: 'WCAG 2.2 AA & ACA Barrierefreiheitserklärung',
      subtitle: 'Accessible Canada Act & Web-Accessibility-Ausrichtung',
      effectiveDate: 'Gültig ab 27. November 2026',
      summary:
        'Bestätigt die Ausrichtung auf WCAG 2.2 Level AA, semantische Landmarks und Tastaturnavigation.',
      sections: [
        {
          heading: '1. Barrierefreie Oberfläche',
          body: 'Tabs, Karussells, Akkordeons und Formulare nutzen WAI-ARIA-Rollen und kontrastreiche Farben.',
        },
        {
          heading: '2. Kontakt für alternative Formate',
          body: 'Bei Barrieren oder Bedarf an alternativen Dokumentformaten schreiben Sie bitte an briefings@lxv.app.',
        },
      ],
    },
  },
  organization: {
    brandName: 'LXV Inc.',
    brandMark: 'Λ Ξ V',
    brandPillars: 'Verteidigung | Energie | Computing',
    legalName: 'LXV Inc.',
    tagline:
      'LXV Inc. (Λ Ξ V | Defense | Energy | Compute) ist ein in Alberta ansässiges Deep-Tech-, kritische Rohstoffe- und autonomes Infrastrukturunternehmen unter der Unternehmensmarke Λ Ξ V.',
    email: 'briefings@lxv.app',
    phone: '',
    streetAddress: 'Suite 1400, 333 7 Avenue SW',
    city: 'Calgary, AB',
    postalCode: 'T2P 2Z1',
    country: 'CA',
    openingHours: 'Mo-Fr 08:00-17:00 MST',
    copyrightNotice: '© 2026 LXV Inc. (Λ Ξ V). Nur zu Informationszwecken – kein Wertpapierangebot.',
  },
  viewHeaders: {
    returnToOverview: 'Zur vollständigen Übersicht zurückkehren',
    modes: {
      architecture: {
        eyebrow: 'Standort-Architekturen & Korridor-Typologie',
        breadcrumb: 'Standorte',
        title: 'Modulare & kommerzielle Clean-Infrastructure-Topologien',
        summary:
          'Erfahren Sie, wie geschlossene Tiefenwärme, kanadisches KI-Computing und thermisch integrierte Rohstoffextraktion auf revitalisierten Korridoren in Alberta zusammenwirken.',
        pillars: [
          'Modulare Single-Pad-Souveränitätsknoten',
          'Kommerzielle Multi-Well-Rohstoff-Hubs',
          'Abgedichtete geschlossene Stromerzeugung',
        ],
      },
      benchmarks: {
        eyebrow: 'Governance, Regulierung & Validierungstore',
        breadcrumb: 'Governance',
        title: 'Stufenweise Ingenieursprüfung & kanadische Compliance',
        summary:
          'Jeder Meilenstein durchläuft explizite behördliche, hydrologische und 180-tägige Winter-Pilotprüfungen vor einer weiteren Expansion.',
        pillars: [
          'AER- & Gewässerschutz-Ausrichtung',
          'Kanadische Datensouveränitäts-Architektur',
          '180-Tage-Kaltklima-Validierungstor',
        ],
      },
      'lead-studio': {
        eyebrow: 'Vertrauliche Briefings & NDA-Datenraum',
        breadcrumb: 'Briefings',
        title: 'Direkte Prüfung über vier kommerzielle Tracks',
        summary:
          'Senden Sie Ihr Mandat direkt an unser Führungsteam in Calgary für Kapital, souveräne Rechenleistung, kritische Rohstoffe oder Standortpartnerschaften.',
        pillars: [
          'Technischer Datenraum unter gegenseitigem NDA',
          'Antwort unseres Teams in Calgary (< 1 Werktag)',
          'PIPEDA / PIPA & CASL konforme Erfassung',
        ],
      },
    },
  },
  footer: {
    legalHeading: 'Rechtliches & Compliance',
    crawlerHeading: 'Crawler-Index',
    dpaLinkLabel: 'DSGVO AVV (Art. 28)',
    accessibilityLinkLabel: 'WCAG 2.2 AA Erklärung',
    htmlSitemapLabel: 'HTML-Sitemap',
    forwardNoticeButton: 'Zukunftsgerichtete Hinweise',
    privacyNoticeButton: 'Datenschutz & CASL',
    forwardNoticeTitle: 'Informations- & Zukunftsgerichteter Hinweis',
    forwardNoticeBody:
      'Inhalte dieser Website dienen ausschließlich der Partnerinformation und stellen kein Wertpapierangebot dar.',
    forwardNoticeSub:
      'Pilotzeitpläne, Thermomodelle und Ausbaupfade unterliegen der Feldvalidierung, Genehmigungen und Verträgen unter NDA.',
    privacyNoticeTitle: 'Kanadischer Datenschutz & CASL-Hinweis',
    privacyNoticeBody:
      'Briefing-Anfragen werden gemäß PIPEDA, Alberta PIPA und kanadischem Anti-Spam-Recht (CASL) verarbeitet.',
    privacyNoticeSub:
      'Optionale Updates erfordern eine separate ausdrückliche Einwilligung.',
    closeLabel: 'Schließen',
  },
  sitemapPage: {
    seoTitle: 'HTML-Sitemap | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Vollständiges Verzeichnis von LXV Inc. (Λ Ξ V): Infrastruktur-Tracks, kanadische Rechtsdokumente und maschinenlesbare Sitemaps.',
    eyebrow: 'Verzeichnis & öffentlicher Governance-Index',
    title: 'Unternehmensverzeichnis',
    subtitle:
      'Öffentlicher Index aller Partnerschaftsbereiche, Governance-Meilensteine, kanadischer Datenschutzhinweise und Crawler-Sitemaps.',
    searchLabel: 'Verzeichnis filtern',
    searchPlaceholder: 'Seiten, Rechtsdokumente oder Endpunkte filtern...',
    clearSearchLabel: 'Filter löschen',
    noResultsLabel: 'Keine Verzeichniseinträge stimmen mit Ihrer Suche überein.',
    executiveViewsTitle: 'Executive-Ansichten',
    legalTitle: 'Rechtliches & Kanada-Compliance',
    machineEndpointsTitle: 'Maschinenlesbare Endpunkte',
    overviewTitle: 'Übersicht Startseite',
    overviewDesc: 'Integrierter Grundlaststrom, souveränes Computing und Mineral-Co-Lokalisierung',
    architectureDesc: 'Modulare Einzelknoten und kommerzielle Regionalkomplexe',
    benchmarksDesc: 'AER-Ausrichtung, Datenresidenz und 180-Tage-Prüfmeilensteine',
    leadStudioDesc: 'Track-gesteuerte Briefing-Erfassung und Statusabfrage',
  },
  legalPage: {
    governanceLabel: 'Unternehmens-Governance & Datenschutzbüro',
    frameworkHeading: 'Governance- & Rechtsrahmen',
  },
  notFoundPage: {
    seoTitle: 'Seite nicht gefunden (404) | LXV Inc. (Λ Ξ V)',
    seoDescription: 'Die angeforderte Route existiert nicht auf LXV Inc. (Λ Ξ V).',
    eyebrow: 'Route nicht verfügbar',
    title: 'Angeforderte Seite nicht gefunden',
    summary:
      'Die angeforderte Adresse entspricht keinem aktiven Briefing-Bereich und keinem veröffentlichten Rechtsdokument.',
    returnHomeLabel: 'Zur Übersicht',
    viewSitemapLabel: 'Verzeichnis öffnen',
  },
};

export const ES_BUNDLE: EnterpriseLocaleBundle = {
  locale: SUPPORTED_LOCALES[2],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Defensa · Energía · Cómputo | Tecnología profunda en Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V | Defensa | Energía | Cómputo) es una empresa de Alberta de tecnología profunda, minerales críticos e infraestructura autónoma que opera bajo la marca corporativa Λ Ξ V.',
    ogSiteName: 'LXV Inc. (Λ Ξ V)',
    imageAlt: 'Módulos de infraestructura soberana y cristal arquitectónico oscuro',
    professionalServiceType: 'Tecnología profunda, Minerales críticos e Infraestructura autónoma',
    areaServed: 'Alberta y Canadá',
  },
  nav: {
    architecture: 'Despliegues',
    capabilities: 'Soluciones',
    clients: 'Gobernanza',
    faq: 'FAQ',
    contact: 'Contacto',
    primaryCta: 'Solicitar Briefing',
    skipToContent: 'Saltar al contenido principal',
    sitemap: 'Mapa del sitio HTML',
    overview: 'Resumen',
  },
  hero: {
    eyebrow: 'Infraestructura Limpia en Alberta · Energía Base · Cómputo Soberano',
    headlineLead: 'Convierta Infraestructura Energética Inactiva en',
    headlineAccent: 'Energía Base, Cómputo IA y Minerales Críticos',
    subheadline:
      'Desarrollamos centros geotérmicos de circuito cerrado y recuperación térmica en emplazamientos industriales rehabilitados en Alberta, integrando electricidad limpia continua, infraestructura de IA alojada en Canadá y procesamiento mineral bajo en carbono sin extraer acuíferos locales.',
    primaryCta: 'Solicitar Briefing Ejecutivo',
    secondaryCta: 'Explorar Modelos de Alianza',
    assetCaptionTitle: 'Infraestructura Limpia Colocalizada · Sala de Datos NDA',
    assetCaptionSubtitle:
      'Energía base dedicada, residencia de datos en Canadá y reutilización térmica industrial.',
    languageLabel: 'Idioma',
    metrics: [
      {
        value: '01 · Energía Base',
        label:
          'Recuperación térmica subterránea cerrada para electricidad continua sin extracción de salmuera (piloto previsto)',
        targetScope: 'Energía Base Limpia y Capital de Infraestructura',
      },
      {
        value: '02 · Cómputo Soberano',
        label:
          'Infraestructura canadiense con refrigeración líquida directa diseñada para residencia de datos nacional',
        targetScope: 'Cómputo IA Soberano y Residencia de Datos',
      },
      {
        value: '03 · Minerales Críticos',
        label:
          'Extracción integrada térmicamente para reducir calderas fósiles y huella superficial',
        targetScope: 'Minerales Críticos y Colocalización Térmica',
      },
    ],
  },
  valueProps: {
    eyebrow: 'Arquitectura Orientada a Resultados',
    heading: 'Diseñado para Capital Institucional, Compradores Industriales y Sector Público',
    subheading:
      'Cada centro acopla recuperación térmica cerrada con cargas industriales complementarias, reduciendo desperdicio térmico bajo estricta protección de propiedad intelectual.',
    visualCaption: 'Sala de briefing ejecutivo y diligencia técnica en Calgary, Alberta',
    tabs: [
      {
        id: 'power',
        label: 'Energía Base',
        eyebrow: '01. Generación Dedicada',
        title: 'Electricidad Base en Circuito Cerrado sin Extracción Acuífera',
        summary:
          'La recuperación térmica subterránea opera como un intercambiador cerrado y sellado para suministrar electricidad continua en corredores industriales rehabilitados en Alberta.',
        bullets: [
          'Evita la extracción de salmuera para generación primaria, reduciendo riesgo de despresurización',
          'Ubicado junto a corredores eléctricos y de fibra existentes para acortar plazos',
          'Acoplado con almacenamiento frío diseñado para estabilidad de red en Alberta',
        ],
        metricValue: 'Circuito Cerrado',
        metricCaption: 'Cero extracción acuífera para generación eléctrica (sujeto a piloto)',
      },
      {
        id: 'compute',
        label: 'Cómputo Soberano',
        eyebrow: '02. Residencia de Datos en Canadá',
        title: 'Cómputo IA de Alta Densidad Colocalizado con Reúso Térmico',
        summary:
          'Capacidad de cómputo con refrigeración líquida directa operada en Canadá que transfiere energía térmica capturada a procesos industriales adyacentes.',
        bullets: [
          'Arquitectura para residencia estricta de datos en Canadá y aislamiento físico',
          'La captura térmica líquida reduce enfriadores mecánicos durante inviernos extremos',
          'Orquestación flexible de cargas que apoya la estabilidad de red sin cortar el flujo térmico',
        ],
        metricValue: 'Alojado en Canadá',
        metricCaption: 'Estructurado para sector empresarial y público canadiense',
      },
      {
        id: 'minerals',
        label: 'Minerales Críticos',
        eyebrow: '03. Procesamiento Bajo en Carbono',
        title: 'Extracción Directa de Litio Integrada Térmicamente',
        summary:
          'Instalaciones colocalizadas emplean calor recuperado del cómputo para estabilizar temperaturas de proceso y desplazar calderas de gas natural.',
        bullets: [
          'Sustituye calefacción industrial fósil con energía térmica recuperada en sitio',
          'Elimina grandes lagunas de evaporación solar en tierras agrícolas',
          'Fortalece cadenas de suministro canadienses bajo contratos comerciales independientes',
        ],
        metricValue: 'Calor Integrado',
        metricCaption: 'Diseñado para reducir emisiones térmicas (sujeto a piloto de 180 días)',
      },
      {
        id: 'stewardship',
        label: 'Agua y Sitios',
        eyebrow: '04. Gestión Regional',
        title: 'Gestión Circular del Agua y Revitalización Fiscal Municipal',
        summary:
          'La reutilización de emplazamientos industriales preevaluados transforma pasivos en infraestructura limpia y protege las cuencas locales.',
        bullets: [
          'Gestión hídrica en circuito cerrado que protege acuíferos de agua dulce',
          'Prioriza huellas industriales existentes fuera de humedales naturales protegidos',
          'Restaura ingresos municipales y empleos técnicos cualificados en la región',
        ],
        metricValue: 'Piloto 180 Días',
        metricCaption: 'Verificación climática multisitio exigida antes de escalar',
      },
    ],
    visualSpecs: {
      power: {
        boundaryTag: 'Generación Primaria · Intercambio Subterráneo Sellado',
        diligencePath: 'Interconexión de Red y Almacenamiento (NDA)',
      },
      compute: {
        boundaryTag: 'Residencia Soberana · Captura Líquida Directa',
        diligencePath: 'Aislamiento Físico y Transferencia Térmica (NDA)',
      },
      minerals: {
        boundaryTag: 'Colocalización de Offtake · Calor no Fósil',
        diligencePath: 'Cinética de Extracción y Piloto de 180 Días (NDA)',
      },
      stewardship: {
        boundaryTag: 'Renovación de Sitios · Circuito Hídrico Cerrado',
        diligencePath: 'Portafolio de Evaluación AER y Municipal (NDA)',
      },
    },
  },
  bento: {
    eyebrow: 'Arquitecturas de Despliegue',
    heading: 'Resolviendo Tres Cuellos de Botella con Una Huella Integrada',
    subheading:
      'Al acoplar recuperación geotérmica limpia con cargas industriales complementarias, nuestros modelos reducen tiempos de conexión y emisiones térmicas fósiles.',
    corridor: {
      eyebrow: '01. Corredores Industriales Rehabilitados',
      title: 'Economía en Cascada sin Retrasos de Obra Nueva',
      body: 'Los centros de datos y plantas minerales convencionales disipan calor aisladamente. Nuestro modelo empareja sitios evaluados cerca de redes eléctricas y fibra.',
      badge: 'Corredores en Alberta preevaluados · Sala NDA',
      cta: 'Solicitar dossier',
    },
    modular: {
      eyebrow: '02. Nodos Soberanos Modulares',
      title: 'Cómputo Canadiense Compacto y Manufactura Especializada',
      body: 'Instalaciones modulares diseñadas para inferencia IA regional de baja latencia, residencia estricta en Canadá y hardware para clima frío bajo NDA.',
      badge: 'Vía residencia canadiense de datos',
      cta: 'Explorar vía',
    },
    hubs: {
      eyebrow: '03. Centros Comerciales Industriales y Minerales',
      title: 'Colocalización de Cómputo, Litio y Agricultura Controlada',
      body: 'Complejos regionales que combinan entrenamiento IA de alta densidad, extracción directa de litio e invernaderos en un mismo circuito térmico.',
      badge: 'Contratos comerciales independientes',
      cta: 'Explorar offtake',
    },
    diligence: {
      eyebrow: '04. Diligencia Escalonada y Protección de PI',
      title: 'Validación Técnica Disciplinada Antes de Expandir',
      body: 'El contexto provincial se basa en informes públicos de AER, OWA y AGS. Los identificadores de sitio y fórmulas térmicas permanecen protegidos bajo NDA mutuo.',
      stats: [
        {
          value: '180 Días',
          caption: 'Hito previsto de validación piloto en clima frío',
        },
        {
          value: 'Circuito Cerrado',
          caption: 'Cero extracción de salmuera para generación primaria',
        },
        {
          value: 'NDA Mutuo',
          caption: 'Sala de datos técnica para contrapartes calificadas',
        },
      ],
    },
    imageAlt: 'Ensamblaje de intercambio térmico por refrigeración líquida directa',
  },
  testimonials: {
    eyebrow: 'Gobernanza y Validación Piloto',
    heading: 'Validación Disciplinada Antes de Escalar Comercialmente',
    subheading:
      'Cada modelo de ingeniería y hito regulatorio se estructura para una verificación progresiva bajo acuerdo NDA mutuo.',
    previousLabel: 'Hito anterior',
    nextLabel: 'Siguiente hito',
    ctaLabel: 'Solicitar Dossier de Diligencia',
    items: [
      {
        id: 'regulatory-alignment',
        quote:
          'Las transiciones de sitios se alinean con los marcos del Alberta Energy Regulator (AER) y reglas ambientales provinciales, priorizando plataformas industriales intervenidas fuera de humedales.',
        authorName: 'Gobernanza Subterránea y Regulatoria',
        authorRole: 'Alineamiento Ambiental y Municipal',
        organization: 'Programa Cuenca de Alberta',
        outcomeMetric: 'Hito 01 · Alineamiento AER',
        engagementScope: 'Sujeto a aprobaciones regulatorias formales',
      },
      {
        id: 'residency-posture',
        quote:
          'Los clústeres de cómputo soberano se diseñan para residencia de datos en Canadá y topologías aisladas, evaluando controles frente a estándares federales y corporativos.',
        authorName: 'Cómputo Soberano y Seguridad',
        authorRole: 'Arquitectura de Residencia de Datos',
        organization: 'Sector Empresarial y Público',
        outcomeMetric: 'Hito 02 · Residencia Nacional',
        engagementScope: 'Certificación formal sujeta a auditoría',
      },
      {
        id: 'pilot-program',
        quote:
          'Antes de ampliar los arrendamientos comerciales, un piloto de 180 días valida estabilidad térmica invernal, cinética mineral, gestión hídrica y respaldo a red.',
        authorName: 'Piloto Climático de 180 Días',
        authorRole: 'Verificación de Ingeniería Fase 1',
        organization: 'Vía Diligencia y Sala de Datos',
        outcomeMetric: 'Hito 03 · Verificación Piloto',
        engagementScope: 'Datos técnicos compartidos bajo NDA',
      },
    ],
  },
  faq: {
    eyebrow: 'Preguntas Frecuentes',
    heading: 'Respuestas Claras sobre Madurez, Gobernanza y Protección de PI',
    subheading:
      'Transparencia para inversores institucionales, compradores de cómputo IA, socios minerales y municipios de Alberta.',
    ndaCtaTitle: '¿Requiere expedientes técnicos, contexto hidrogeológico o términos comerciales?',
    ndaCtaBody: 'Las contrapartes calificadas pueden solicitar acceso bajo NDA mutuo a nuestra sala de datos en Calgary.',
    ndaCtaButton: 'Solicitar Sala de Datos NDA',
    items: [
      {
        id: 'groundwater-safety',
        question: '¿La geotermia de circuito cerrado provoca sismicidad inducida o contamina acuíferos?',
        answer:
          'El circuito subterráneo de generación eléctrica está diseñado como un intercambiador térmico sellado que no extrae salmuera de formación, mitigando riesgos de caída de presión. Las revisiones hidrogeológicas siguen sujetas a aprobación regulatoria.',
      },
      {
        id: 'pilot-maturity',
        question: '¿Han sido probadas comercialmente todas las proyecciones de rendimiento y disponibilidad?',
        answer:
          'No. Los modelos combinan contexto público del AGS y AER con modelado determinista. La estabilidad térmica, tasas de extracción y confiabilidad se verificarán durante un piloto de 180 días antes de escalar.',
      },
      {
        id: 'independent-offtake',
        question: '¿Es posible contratar cómputo, minerales críticos o participación de capital por separado?',
        answer:
          'Sí. Aunque los sistemas térmicos estén colocalizados para mayor eficiencia, la capacidad de cómputo IA, el offtake mineral, las alianzas municipales y el capital se contratan de forma independiente.',
      },
      {
        id: 'ip-nda-access',
        question: '¿Por qué se omiten identificadores de sitios, fórmulas y tolerancias técnicas en la web?',
        answer:
          'Para resguardar la estrategia territorial y la propiedad intelectual, los datos de pozos, ecuaciones termodinámicas y lógica de control solo se comparten con contrapartes calificadas bajo NDA mutuo.',
      },
      {
        id: 'privacy-compliance',
        question: '¿Cómo cumplen con las leyes canadienses de privacidad (PIPEDA/PIPA) y CASL?',
        answer:
          'El formulario recoge únicamente datos de contacto profesional necesarios para responder su solicitud. Las actualizaciones electrónicas opcionales bajo CASL requieren autorización independiente.',
      },
      {
        id: 'grid-resilience',
        question: '¿Cómo se garantiza la continuidad eléctrica y operativa frente al clima frío?',
        answer:
          'Cada instalación combina generación cerrada local con almacenamiento energético y orquestación flexible de cómputo. Los protocolos detallados figuran en la sala de datos NDA.',
      },
    ],
  },
  contact: {
    eyebrow: 'Briefings Confidenciales y Sala de Datos NDA',
    heading: 'Programar un Briefing Ejecutivo de Infraestructura',
    subheading:
      'Seleccione su línea de alianza y solicite opcionalmente un NDA mutuo. Nuestro equipo en Calgary responde en un día hábil.',
    stepLabels: ['1. Identidad', '2. Alianza y NDA', '3. Consentimiento'],
    nameLabel: 'Nombre Completo',
    emailLabel: 'Correo Corporativo',
    companyLabel: 'Organización',
    roleLabel: 'Cargo',
    scopeLabel: 'Línea de Alianza',
    budgetLabel: 'Escala de Participación',
    messageLabel: 'Objetivos del Briefing',
    consentLabel:
      'Autorizo el tratamiento de esta solicitud conforme a PIPEDA, Alberta PIPA y nuestra Política de Privacidad para responder a mi briefing.',
    nextStepLabel: 'Continuar',
    prevStepLabel: 'Atrás',
    submitLabel: 'Solicitar Briefing Ejecutivo',
    submittingLabel: 'Registrando...',
    serviceScopes: [
      'Cómputo IA Soberano y Residencia de Datos',
      'Minerales Críticos y Colocalización Térmica',
      'Energía Base Limpia y Capital de Infraestructura',
      'Alianzas Municipales, Territoriales y Regulatorias',
      'Sistemas Especializados de Clima Frío (bajo NDA)',
    ],
    budgetTiers: [
      'Briefing Piloto / Viabilidad',
      '$250k – $1M Offtake / Arrendamiento',
      '$1M – $5M Despliegue de Nodo',
      '$5M+ Capital Institucional',
    ],
    receiptTitle: 'Solicitud de Consulta Confirmada',
    selectedTrackLabel: 'Vía seleccionada:',
    scopeLinkLabel: 'Alcance',
    optionalLabel: 'Opcional',
    requiredHint: 'Campos obligatorios marcados con',
    editLabel: 'Editar',
    termsLabel: 'Términos',
    targetTimelineLabel: 'Plazo Objetivo',
    timelineOptions: ['Inmediato (< 30 días)', '1–3 Meses', '3–6 Meses', 'Exploratorio'],
    ndaRequestLabel: 'Solicitar NDA mutuo y acceso confidencial a sala de datos antes de diligencia',
    caslOptInLabel:
      'Opcional (CASL): Enviar actualizaciones periódicas sobre el programa piloto en Alberta (revocable en cualquier momento).',
    messagePlaceholder:
      'Indique sus objetivos de cómputo, offtake mineral, capital o alianza regional.',
    messageError: 'Por favor comparta un breve resumen de su proyecto.',
    consentError: 'Se requiere su consentimiento de privacidad para enviar la solicitud.',
    nameErrorMin: 'Ingrese al menos 2 caracteres.',
    nameErrorInvalid: 'Ingrese un nombre completo válido.',
    emailErrorInvalid: 'Ingrese un correo corporativo válido.',
    companyErrorMin: 'La organización debe tener al menos 2 caracteres.',
    companyErrorInvalid: 'Ingrese una organización válida.',
    submitErrorTitle: 'No se pudo enviar la solicitud',
    submitErrorSuffix: 'También puede escribirnos directamente a',
    copyIdLabel: 'Copiar ID',
    copiedLabel: 'Copiado',
    receiptLabels: {
      scope: 'Alcance',
      budget: 'Escala',
      timeline: 'Plazo Objetivo',
      nda: 'NDA Mutuo',
      ndaRequested: 'Solicitado',
      standardReview: 'Revisión Estándar',
      nextStepsTitle: 'Próximos Pasos',
      nextStepsBody:
        'Guarde su ID de referencia para consultar el estado en cualquier momento. Un arquitecto principal responderá en un día hábil.',
      submitAnother: 'Enviar Otra Solicitud',
    },
    diligenceGuide: {
      heading: 'Cómo Funcionan los Briefings y Diligencias',
      subheading:
        'Cada solicitud es revisada directamente por nuestro equipo directivo y técnico en Calgary.',
      steps: [
        {
          title: 'Alineación de Vía y Alcance',
          body: 'Asignamos su solicitud al responsable comercial adecuado: cómputo IA, minerales, capital o municipios.',
        },
        {
          title: 'NDA Mutuo y Sala de Datos',
          body: 'Cuando se solicita, emitimos un NDA estándar antes de compartir tolerancias técnicas y expedientes.',
        },
        {
          title: 'Briefing Ejecutivo y Hoja de Ruta Piloto',
          body: 'Revise estructuras contractuales y los hitos de validación de 180 días con la dirección.',
        },
      ],
      lookupToggle: 'Consultar Estado de Solicitud Existente',
      lookupIdPlaceholder: 'ID de Referencia (inq_...)',
      lookupEmailPlaceholder: 'Correo corporativo utilizado',
      lookupChecking: 'Consultando...',
      lookupCheckBtn: 'Verificar Estado',
      lookupStatusLabel: 'Estado:',
      lookupTimelineLabel: 'Plazo:',
      lookupScopeLabel: 'Alcance:',
    },
  },
  cookieConsent: {
    bannerTitle: 'Cero rastreadores de terceros en lxv.app',
    bannerBody:
      'No cargamos píxeles publicitarios ni balizas entre sitios. Según la normativa ePrivacy de la UE/EEE, solicitamos permiso antes de medir métricas técnicas propias.',
    acceptAll: 'Activar diagnósticos',
    rejectOptional: 'Sin rastreadores',
    managePreferences: 'Registro local',
    savePreferences: 'Guardar estado',
    essentialTitle: 'Estado propio de idioma y sesión',
    essentialDesc: 'Solo claves locales (lxv_lang, sovereign.consentPreferences.v1) para recordar idioma y esta elección.',
    analyticsTitle: 'Latencia propia Core Web Vitals',
    analyticsDesc: 'Medición de carga en sesión sin SDKs externos, huella digital ni identificadores comerciales.',
    aiTelemetryTitle: 'Disponibilidad de ruta de briefing',
    aiTelemetryDesc: 'Mide únicamente tiempos de respuesta de /api/contact sin leer el contenido enviado.',
    activeLabel: 'Requerido',
    eyebrowEu: 'Aviso ePrivacy UE',
    eyebrowNonEu: 'Registro de custodia',
    inspectStorageCta: 'Ver claves',
    closeLabel: 'Cerrar registro',
    drawerSubtitle: 'Inventario completo de claves de navegador escritas por LXV Inc. (Λ Ξ V) en este dominio.',
    jurisdictionLabel: 'Región detectada',
    frameworkLabel: 'Marco aplicable',
    signalSourceLabel: 'Señal de detección',
    euFrameworkName: 'Directiva ePrivacy UE y RGPD Art. 6',
    nonEuFrameworkName: 'PIPEDA · Alberta PIPA · Cero rastreo',
    euRegionLabel: 'UE / EEE / R.U. (Aviso activo)',
    nonEuRegionLabel: 'Fuera de UE (Banner suprimido)',
    gpcActiveNotice: 'Señal Global Privacy Control detectada — los diagnósticos opcionales permanecen bloqueados.',
    zeroAdTechNote: 'No existe ningún píxel de Meta, Google Ads, LinkedIn Insight ni rastreador comercial en este sitio.',
    storageInventoryHeading: 'Almacenamiento y diagnósticos opcionales',
    custodyNote: 'Las solicitudes enviadas se custodian en Calgary, Alberta (CA-AB) bajo revisión de NDA.',
    signalLabels: {
      override: 'Parámetro URL',
      'edge-header': 'Cabecera geo Edge',
      timezone: 'Zona horaria',
      'locale-tag': 'Código de país',
      default: 'Postura base',
    },
  },
  legal: {
    privacy: {
      slug: 'privacy',
      title: 'Política de Privacidad Canadiense (PIPEDA y PIPA)',
      subtitle: 'Aviso PIPEDA, Alberta PIPA y Ley 25 de Quebec',
      effectiveDate: 'Vigente desde el 27 de noviembre de 2026',
      summary:
        'Explica cómo se recopilan, protegen y conservan los datos de contacto corporativo según la legislación canadiense.',
      sections: [
        {
          heading: '1. Responsabilidad y Limitación de Finalidad',
          body: 'LXV Inc. (Λ Ξ V) recopila datos de contacto comercial únicamente para responder solicitudes de briefing ejecutivo y evaluar elegibilidad de NDA vía briefings@lxv.app.',
        },
        {
          heading: '2. Medidas de Seguridad',
          body: 'Las solicitudes viajan sobre TLS, se validan en el servidor y se almacenan con consultas parametrizadas sin exponer credenciales en el navegador.',
        },
        {
          heading: '3. Retención y Retiro del Consentimiento',
          body: 'Los registros se conservan hasta 180 días salvo relación comercial o NDA activo.',
        },
      ],
    },
    terms: {
      slug: 'terms',
      title: 'Términos de Acceso y Declaraciones Prospectivas',
      subtitle: 'Uso Informativo y Confidencialidad',
      effectiveDate: 'Vigente desde el 27 de noviembre de 2026',
      summary:
        'Regula el acceso público al sitio, aclara que no constituye oferta de valores y explica la naturaleza piloto.',
      sections: [
        {
          heading: '1. Carácter Informativo',
          body: 'El contenido de este sitio es exclusivamente corporativo y no constituye oferta ni solicitud de compra de valores.',
        },
        {
          heading: '2. Declaraciones Prospectivas',
          body: 'Los programas piloto de 180 días y modelos térmicos están sujetos a validación técnica y aprobaciones regulatorias.',
        },
        {
          heading: '3. Propiedad Intelectual y NDA',
          body: 'Las marcas y textos pertenecen a LXV Inc. (Λ Ξ V). Las tolerancias técnicas solo se comparten bajo NDA mutuo.',
        },
      ],
    },
    cookies: {
      slug: 'cookies',
      title: 'Aviso de Cookies, Almacenamiento y CASL',
      subtitle: 'Almacenamiento Transparente y Comunicaciones Electrónicas',
      effectiveDate: 'Vigente desde el 27 de noviembre de 2026',
      summary:
        'Documenta las claves de almacenamiento local y separa el consentimiento CASL de las consultas directas.',
      sections: [
        {
          heading: '1. Almacenamiento Necesario',
          body: 'Guarda su idioma preferido y elección de privacidad localmente sin cookies publicitarias.',
        },
        {
          heading: '2. Separación CASL',
          body: 'Las comunicaciones comerciales periódicas requieren autorización expresa y reversible.',
        },
      ],
    },
    dpa: {
      slug: 'dpa',
      title: 'Acuerdo de Procesamiento de Datos (DPA RGPD)',
      subtitle: 'Anexo de Protección de Datos Canadá y RGPD Art. 28',
      effectiveDate: 'Vigente desde el 27 de noviembre de 2026',
      summary:
        'Define controles de cifrado, residencia canadiense de datos y gobernanza para clientes empresariales.',
      sections: [
        {
          heading: '1. Residencia en Canadá',
          body: 'Las cargas comerciales están estructuradas para residencia de datos en Canadá.',
        },
        {
          heading: '2. Medidas Técnicas y Organizativas',
          body: 'Incluye consultas parametrizadas, cifrado TLS, validación de origen y límite de frecuencia.',
        },
      ],
    },
    accessibility: {
      slug: 'accessibility',
      title: 'Declaración de Accesibilidad WCAG 2.2 AA y ACA',
      subtitle: 'Alineación con la Ley de Canadá Accesible',
      effectiveDate: 'Vigente desde el 27 de noviembre de 2026',
      summary:
        'Reafirma nuestro compromiso con WCAG 2.2 Nivel AA, navegación por teclado y contraste accesible.',
      sections: [
        {
          heading: '1. Interfaz Accesible',
          body: 'Pestañas, acordeones, carruseles y formularios implementan roles WAI-ARIA y contraste mínimo 4.5:1.',
        },
        {
          heading: '2. Comentarios y Formatos Alternativos',
          body: 'Si necesita materiales en un formato alternativo, escriba a briefings@lxv.app.',
        },
      ],
    },
  },
  organization: {
    brandName: 'LXV Inc.',
    brandMark: 'Λ Ξ V',
    brandPillars: 'Defensa | Energía | Cómputo',
    legalName: 'LXV Inc.',
    tagline:
      'LXV Inc. (Λ Ξ V | Defensa | Energía | Cómputo) es una empresa de Alberta de tecnología profunda, minerales críticos e infraestructura autónoma que opera bajo la marca corporativa Λ Ξ V.',
    email: 'briefings@lxv.app',
    phone: '',
    streetAddress: 'Suite 1400, 333 7 Avenue SW',
    city: 'Calgary, AB',
    postalCode: 'T2P 2Z1',
    country: 'CA',
    openingHours: 'Mo-Fr 08:00-17:00 MST',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). Solo informativo — no constituye oferta de valores.',
  },
  viewHeaders: {
    returnToOverview: 'Volver al Resumen Ejecutivo Completo',
    modes: {
      architecture: {
        eyebrow: 'Arquitecturas de Despliegue y Tipología de Corredores',
        breadcrumb: 'Despliegues',
        title: 'Topologías Modulares y Comerciales de Infraestructura Limpia',
        summary:
          'Explore cómo la recuperación térmica cerrada, el cómputo IA alojado en Canadá y la extracción mineral cohabitan en corredores industriales de Alberta.',
        pillars: [
          'Nodos Soberanos Modulares de Plataforma Única',
          'Centros Comerciales Minerales Multipozos',
          'Generación Eléctrica Sellada en Circuito Cerrado',
        ],
      },
      benchmarks: {
        eyebrow: 'Gobernanza, Alineación Regulatoria y Hitos',
        breadcrumb: 'Gobernanza',
        title: 'Verificación de Ingeniería por Fases y Cumplimiento Canadiense',
        summary:
          'Cada hito avanza mediante puertas regulatorias, hídricas y validación piloto en clima frío de 180 días antes de la expansión.',
        pillars: [
          'Alineación AER y Cuencas Provinciales',
          'Arquitectura de Residencia de Datos en Canadá',
          'Hito de Validación en Clima Frío de 180 Días',
        ],
      },
      'lead-studio': {
        eyebrow: 'Briefings Ejecutivos Confidenciales y Sala NDA',
        breadcrumb: 'Briefings',
        title: 'Diligencia Directa en Cuatro Líneas Comerciales',
        summary:
          'Dirija su mandato a nuestro liderazgo en Calgary para capital, cómputo soberano, minerales críticos o alianzas municipales.',
        pillars: [
          'Sala de Datos Técnica Bajo NDA Mutuo',
          'Respuesta del Equipo en Calgary (< 1 Día Hábil)',
          'Captura Conforme con PIPEDA / PIPA y CASL',
        ],
      },
    },
  },
  footer: {
    legalHeading: 'Legal y Cumplimiento',
    crawlerHeading: 'Índice de Rastreo',
    dpaLinkLabel: 'DPA RGPD (Art. 28)',
    accessibilityLinkLabel: 'Declaración WCAG 2.2 AA',
    htmlSitemapLabel: 'Mapa del Sitio HTML',
    forwardNoticeButton: 'Aviso Prospectivo',
    privacyNoticeButton: 'Privacidad Canadiense y CASL',
    forwardNoticeTitle: 'Aviso Informativo y Prospectivo',
    forwardNoticeBody:
      'El contenido de este sitio es exclusivamente informativo y no constituye oferta ni solicitud de valores.',
    forwardNoticeSub:
      'Los plazos piloto, modelos térmicos y despliegues están sujetos a verificación de campo, permisos y acuerdo NDA mutuo.',
    privacyNoticeTitle: 'Privacidad Canadiense y Aviso CASL',
    privacyNoticeBody:
      'Las solicitudes se tratan conforme a PIPEDA, Alberta PIPA y la legislación anti-spam de Canadá (CASL).',
    privacyNoticeSub:
      'Las actualizaciones opcionales requieren consentimiento separado.',
    closeLabel: 'Cerrar',
  },
  sitemapPage: {
    seoTitle: 'Mapa del Sitio HTML | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Directorio completo de LXV Inc. (Λ Ξ V): vías de alianza, avisos legales canadienses y mapas del sitio legibles por máquina.',
    eyebrow: 'Directorio del Sitio e Índice de Gobernanza',
    title: 'Directorio Corporativo del Sitio',
    subtitle:
      'Índice público de alianzas de infraestructura, hitos de validación, divulgaciones legales canadienses y mapas para buscadores.',
    searchLabel: 'Filtrar directorio',
    searchPlaceholder: 'Filtrar páginas, avisos legales o endpoints...',
    clearSearchLabel: 'Limpiar filtro',
    noResultsLabel: 'Ningún resultado coincide con su búsqueda.',
    executiveViewsTitle: 'Vistas Ejecutivas',
    legalTitle: 'Cumplimiento Legal Canadiense',
    machineEndpointsTitle: 'Puntos de Rastreo',
    overviewTitle: 'Inicio Ejecutivo',
    overviewDesc: 'Energía base, cómputo soberano y colocalización mineral integrados',
    architectureDesc: 'Nodos modulares en plataforma y complejos regionales comerciales',
    benchmarksDesc: 'Alineación AER, residencia de datos e hitos piloto de 180 días',
    leadStudioDesc: 'Formulario confidencial por vía comercial y consulta de estado',
  },
  legalPage: {
    governanceLabel: 'Oficina de Gobernanza Corporativa y Privacidad',
    frameworkHeading: 'Marco Legal y de Gobernanza Empresarial',
  },
  notFoundPage: {
    seoTitle: 'Página no encontrada (404) | LXV Inc. (Λ Ξ V)',
    seoDescription: 'La ruta solicitada no existe en LXV Inc. (Λ Ξ V).',
    eyebrow: 'Ruta No Disponible',
    title: 'No se Pudo Encontrar la Página Solicitada',
    summary:
      'La dirección solicitada no corresponde a una vía activa de briefing ni a un documento legal publicado.',
    returnHomeLabel: 'Volver al Inicio',
    viewSitemapLabel: 'Ver Directorio',
  },
};

export const DEFAULT_LOCALE_BUNDLES: Record<SupportedLocale, EnterpriseLocaleBundle> = {
  en: EN_BUNDLE,
  de: DE_BUNDLE,
  es: ES_BUNDLE,
  fr: FR_BUNDLE,
};
