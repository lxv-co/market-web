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
    metaTitle: 'LXV Inc. (Λ Ξ V) | Alberta Infrastructure Partnerships',
    metaDescription:
      'LXV Inc. (Λ Ξ V) is an Alberta-based deep-technology and autonomous infrastructure enterprise. We partner with capital providers, compute buyers, mineral offtakers, and municipal stakeholders to deploy closed-loop clean infrastructure on repurposed industrial corridors — under mutual NDA and Canadian data residency.',
    ogSiteName: 'LXV Inc. (Λ Ξ V)',
    imageAlt: 'Obsidian glass monoliths and modular sovereign compute hardware infrastructure',
    professionalServiceType: 'Deep Technology, Critical Minerals & Autonomous Infrastructure',
    areaServed: 'Alberta & Canada',
  },
  nav: {
    architecture: 'Deployments',
    capabilities: 'Solutions',
    clients: 'Governance',
    faq: 'FAQ',
    contact: 'Briefings',
    primaryCta: 'Request Briefing',
    skipToContent: 'Skip to main content',
  },
  hero: {
    eyebrow: 'Λ Ξ V · Alberta Infrastructure',
    headlineLead: 'Infrastructure Built for',
    headlineAccent: 'Business Outcomes',
    subheadline:
      'LXV Inc. (Λ Ξ V) is an Alberta-based deep-technology and autonomous infrastructure enterprise. We help capital partners, compute buyers, mineral offtakers, and municipal stakeholders de-risk infrastructure investment: predictable power costs, faster interconnection on existing corridors, confidential diligence under mutual NDA, and Canadian data residency.',
    primaryCta: 'Request Executive Briefing',
    secondaryCta: 'Explore Partnership Models',
    assetCaptionTitle: 'Co-Located Clean Infrastructure · Mutual NDA Data Room',
    assetCaptionSubtitle:
      'Behind-the-meter baseload power, Canadian data residency, and staged industrial thermal reuse.',
    languageLabel: 'Edition',
    metrics: [
      {
        value: '01 · Baseload Power',
        label: 'Closed-loop subsurface heat recovery engineered for continuous power without brine withdrawal (pilot validation planned)',
        targetScope: 'Clean Baseload Power & Infrastructure Capital',
      },
      {
        value: '02 · Sovereign Compute',
        label: 'Direct liquid-cooled Canadian infrastructure architected for domestic data residency and workload flexibility',
        targetScope: 'Sovereign AI Compute & Data Residency',
      },
      {
        value: '03 · Critical Minerals',
        label: 'Thermally integrated extraction co-located to cut process-heating demand and surface footprint',
        targetScope: 'Critical Minerals & Thermal Co-Location',
      },
    ],
  },
  valueProps: {
    eyebrow: 'Integrated Outcome Architecture',
    heading: 'Built for Capital Partners, Compute Buyers & Municipal Stakeholders',
    subheading:
      'Every facility pairs sealed subsurface energy recovery with complementary industrial loads—shortening development timelines, protecting proprietary engineering controls behind mutual NDA, and giving partners predictable costs and a clear path to revenue.',
    visualCaption: 'Executive briefing room and technical diligence environment in Calgary, Alberta',
    tabs: [
      {
        id: 'power',
        label: 'Baseload Power',
        eyebrow: '01. Behind-the-Meter Power',
        title: 'Closed-Loop Baseload Electricity Without Aquifer Drawdown',
        summary:
          'Sealed subsurface heat recovery supplies continuous power on repurposed Alberta industrial corridors, sited near existing transmission and fiber to shorten interconnection lead times.',
        bullets: [
          'Predictable behind-the-meter power costs with no formation brine withdrawal',
          'Shortened interconnection timelines via existing regional transmission and fiber corridors',
          'Cold-climate energy storage supports grid stability and uptime through Alberta winters',
        ],
        metricValue: 'Closed-Loop',
        metricCaption: 'Zero groundwater withdrawal for power generation (subject to pilot validation)',
      },
      {
        id: 'compute',
        label: 'Sovereign Compute',
        eyebrow: '02. Canadian Data Residency',
        title: 'High-Density AI Compute Co-Located With Thermal Reuse',
        summary:
          'Direct-liquid-cooled compute operates inside Canada, transferring captured thermal energy into adjacent industrial processes instead of exhausting it — structured for domestic data residency and tenancy isolation.',
        bullets: [
          'Canadian data residency and physical tenancy isolation for enterprise and public-sector workloads',
          'Direct liquid thermal capture cuts mechanical chiller dependency across sub-zero winters',
          'Flexible workload scheduling supports grid responsiveness without interrupting thermal handoff',
        ],
        metricValue: 'Canada-Hosted',
        metricCaption: 'Structured for domestic enterprise & public-sector data residency',
      },
      {
        id: 'minerals',
        label: 'Critical Minerals',
        eyebrow: '03. Low-Carbon Processing',
        title: 'Thermally Integrated Direct Lithium Extraction Offtake',
        summary:
          'Co-located extraction uses recovered thermal energy from compute to stabilize process temperatures and displace natural-gas boiler demand, under standalone commercial offtake agreements.',
        bullets: [
          'Replaces fossil-fuel process heating with recovered site thermal output',
          'Eliminates large-footprint surface evaporation ponds on agricultural land',
          'Supports domestic Canadian critical-mineral supply chains via separate commercial offtake',
        ],
        metricValue: 'Integrated Heat',
        metricCaption: 'Engineered to cut process heating emissions (subject to 180-day pilot validation)',
      },
      {
        id: 'stewardship',
        label: 'Water & Site Renewal',
        eyebrow: '04. Regional Stewardship',
        title: 'Circular Water Recovery & Municipal Tax-Base Restoration',
        summary:
          'Repurposing pre-assessed industrial sites converts dormant surface liabilities into active clean-infrastructure assets while safeguarding watersheds and restoring municipal assessment value.',
        bullets: [
          'Closed-loop water management avoids local freshwater aquifer depletion',
          'Prioritizes pre-disturbed industrial footprints outside protected natural wetlands',
          'Restores productive municipal assessment value and skilled regional trades',
        ],
        metricValue: '180-Day Pilot',
        metricCaption: 'Multi-site cold-climate verification gated prior to commercial expansion',
      },
    ],
  },
  testimonials: {
    eyebrow: 'Governance & Pilot Validation',
    heading: 'Disciplined Validation Before Commercial Scale',
    subheading:
      'Every site profile, compliance milestone, and diligence step is structured for phased verification and transparent review under mutual NDA — protecting partner capital and timelines.',
    previousLabel: 'Previous governance checkpoint',
    nextLabel: 'Next governance checkpoint',
    items: [
      {
        id: 'regulatory-alignment',
        quote:
          'Site transitions follow Alberta Energy Regulator (AER) frameworks and provincial stewardship rules, prioritizing disturbed industrial pads outside natural wetlands — reducing permitting risk for partners.',
        authorName: 'Subsurface & Regulatory Governance',
        authorRole: 'Environmental & Municipal Alignment',
        organization: 'Alberta Basin Development Program',
        outcomeMetric: 'Gate 01 · AER Alignment',
        engagementScope: 'Subject to formal regulatory approvals',
      },
      {
        id: 'residency-posture',
        quote:
          'Sovereign compute clusters are architected for Canadian data residency and isolated network topologies, with controls assessed against applicable federal and enterprise baselines — giving enterprise buyers confidence in data sovereignty.',
        authorName: 'Sovereign Compute & Security Posture',
        authorRole: 'Canadian Data Residency Architecture',
        organization: 'Enterprise & Public-Sector Track',
        outcomeMetric: 'Gate 02 · Domestic Residency',
        engagementScope: 'Formal certification subject to audit',
      },
      {
        id: 'pilot-program',
        quote:
          'A constrained 180-day multi-site pilot validates winter thermal stability, mineral recovery, water stewardship, and grid reliability before broader expansion — de-risking capital deployment.',
        authorName: '180-Day Cold-Climate Pilot',
        authorRole: 'Phase 1 Engineering Verification',
        organization: 'Diligence & Data-Room Track',
        outcomeMetric: 'Gate 03 · Pilot Verification',
        engagementScope: 'Technical data shared under NDA',
      },
    ],
  },
  faq: {
    eyebrow: 'Partner FAQ',
    heading: 'Clear Answers on Maturity, Timelines & IP Protection',
    subheading:
      'Straight answers for capital partners, compute buyers, mineral offtakers, and Alberta stakeholders evaluating a briefing.',
    items: [
      {
        id: 'groundwater-safety',
        question: 'Does closed-loop power generation affect groundwater or cause seismic risk?',
        answer:
          'The subsurface loop is a sealed, closed-loop heat-exchange system that does not withdraw formation brines for power generation, mitigating reservoir pressure risks. Site-specific hydrogeological reviews remain subject to formal regulatory approval.',
      },
      {
        id: 'pilot-maturity',
        question: 'Have performance and uptime projections been commercially proven?',
        answer:
          'Not yet—current models combine published Alberta Geological Survey (AGS) and Alberta Energy Regulator (AER) context with deterministic process modeling. Thermal stability, mineral yields, and grid reliability are scheduled for verification during a structured 180-day multi-site pilot before broader expansion.',
      },
      {
        id: 'independent-offtake',
        question: 'Can buyers procure compute, mineral offtake, or capital participation independently?',
        answer:
          'Yes. Although energy and thermal systems are co-located for efficiency, AI compute capacity, critical-mineral offtake, municipal partnerships, and capital participation are contracted separately under standard commercial agreements.',
      },
      {
        id: 'ip-nda-access',
        question: 'Why are site identifiers and engineering details omitted from this website?',
        answer:
          'To protect land-acquisition strategy and proprietary IP, site identifiers, process parameters, and control software are not published publicly. Qualified counterparties access the technical data room upon executing a mutual NDA.',
      },
      {
        id: 'privacy-compliance',
        question: 'How are Canadian privacy rules (PIPEDA/PIPA) and CASL handled for inquiries?',
        answer:
          'This form collects only the business contact and scoping fields needed to respond to your briefing request. Optional electronic updates under CASL require a separate opt-in you may withdraw at any time.',
      },
      {
        id: 'grid-resilience',
        question: 'How is power continuity maintained through grid volatility and cold winters?',
        answer:
          'Each facility pairs behind-the-meter closed-loop generation with cold-climate energy storage and flexible compute orchestration. Dispatch parameters, storage sizing, and redundancy protocols are documented in the mutual-NDA data room.',
      },
    ],
  },
  defense: {
    eyebrow: 'Infrastructure · Air-Gapped & Defense-Grade',
    heading: 'Defense & Critical Infrastructure Briefings',
    summary:
      'Air-gapped, defense-grade infrastructure for qualified government and critical-infrastructure counterparts. Deployment details, site identifiers, and engineering controls are disclosed solely under executed mutual NDA.',
    pillars: [
      'Air-Gapped & Defense-Grade Environments',
      'Canadian Data Residency & Compute',
      'Mutual NDA Technical Data Room',
    ],
    cta: 'Request Defense Briefing',
    subtext:
      'Defense-track engagements are routed directly to our Calgary leadership team and handled under mutual NDA. Site-level identifiers, thermodynamic parameters, and control logic are never published publicly.',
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
      'Sovereign AI Compute & Data Residency',
      'Critical Minerals & Thermal Co-Location',
      'Clean Baseload Power & Infrastructure Capital',
      'Municipal, Landowner & Regulatory Partnerships',
    ],
    budgetTiers: [
      'Pilot / Feasibility Briefing',
      '$250k – $1M Offtake / Lease',
      '$1M – $5M Node Deployment',
      '$5M+ Institutional Capital',
    ],
    receiptTitle: 'Consultation Request Confirmed',
  },
  cookieConsent: {
    bannerTitle: 'Privacy & Consent Controls',
    bannerBody:
      'Essential storage maintains language selection and security state. Optional diagnostics remain disabled unless you opt in.',
    acceptAll: 'Accept Optional',
    rejectOptional: 'Essential Only',
    managePreferences: 'Consent Preferences',
    savePreferences: 'Save Preferences',
    essentialTitle: 'Strictly Necessary State',
    essentialDesc: 'Required for locale preference, form security integrity, and consent persistence.',
    analyticsTitle: 'Core Web Vitals Diagnostics',
    analyticsDesc: 'Aggregated page-load latency measurements without cross-site advertising trackers.',
    aiTelemetryTitle: 'Briefing Routing Diagnostics',
    aiTelemetryDesc: 'Optional server latency diagnostics to maintain consultation availability.',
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
          body: 'LXV Inc. (operating under the corporate mark Λ Ξ V) collects business contact details (name, work email, organization, role, partnership track, and project notes) solely to respond to executive briefing requests and evaluate mutual NDA eligibility. Inquiries are handled under oversight of our Privacy Officer at privacy@lxv.app.',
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
    brandPillars: 'Energy | Compute | Infrastructure',
    legalName: 'LXV Inc.',
    tagline:
      'LXV Inc. (Λ Ξ V) is an Alberta-based deep-technology and autonomous infrastructure enterprise operating under the corporate mark Λ Ξ V.',
    email: 'briefings@lxv.app',
    phone: '+1-403-555-0148',
    streetAddress: 'Suite 1400, 333 7 Avenue SW',
    city: 'Calgary, AB',
    postalCode: 'T2P 2Z1',
    country: 'CA',
    openingHours: 'Mo-Fr 08:00-17:00 MST',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). Informational only — not an offer of securities.',
  },
};

export const FR_BUNDLE: EnterpriseLocaleBundle = {
  ...EN_BUNDLE,
  locale: SUPPORTED_LOCALES[3],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Partenariats d’infrastructure en Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V) est une entreprise albertaine de technologies de pointe et d’infrastructures autonomes. Nous nous associons à des fournisseurs de capital, des acheteurs de calcul, des partenaires miniers et des intervenants municipaux pour déployer une infrastructure propre en boucle fermée sur des corridors industriels réhabilités — sous NDA mutuel et résidence canadienne des données.',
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
        label: 'Récupération thermique souterraine en boucle fermée sans extraction de saumure pour l’électricité (validation pilote prévue)',
        targetScope: 'Clean Baseload Power & Infrastructure Capital',
      },
      {
        value: '02 · Calcul souverain',
        label: 'Infrastructure canadienne à refroidissement liquide conçue pour la résidence nationale des données',
        targetScope: 'Sovereign AI Compute & Data Residency',
      },
      {
        value: '03 · Minéraux critiques',
        label: 'Extraction thermiquement intégrée réduisant le recours au chauffage par combustibles fossiles',
        targetScope: 'Critical Minerals & Thermal Co-Location',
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
  },
  testimonials: {
    eyebrow: 'Gouvernance et validation pilote',
    heading: 'Une validation rigoureuse avant la mise à l’échelle commerciale',
    subheading:
      'Chaque objectif d’ingénierie et de conformité est structuré pour une vérification par étapes sous accord de confidentialité mutuel.',
    previousLabel: 'Jalon précédent',
    nextLabel: 'Jalon suivant',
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
    ...EN_BUNDLE.contact,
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
  },
  cookieConsent: {
    ...EN_BUNDLE.cookieConsent,
    bannerTitle: 'Confidentialité et consentement',
    bannerBody:
      'Le stockage essentiel préserve la langue et la sécurité. Les diagnostics optionnels restent désactivés sans votre accord.',
    acceptAll: 'Accepter les options',
    rejectOptional: 'Essentiels uniquement',
    managePreferences: 'Préférences',
    savePreferences: 'Enregistrer',
  },
  organization: {
    ...EN_BUNDLE.organization,
    tagline:
      'LXV Inc. (Λ Ξ V) est une entreprise albertaine de technologies de pointe et d’infrastructures autonomes opérant sous la marque d’entreprise Λ Ξ V.',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). À titre informatif uniquement — ne constitue pas une offre de titres.',
  },
};

export const DE_BUNDLE: EnterpriseLocaleBundle = {
  ...EN_BUNDLE,
  locale: SUPPORTED_LOCALES[1],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Infrastruktur-Partnerschaften in Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V) ist ein in Alberta ansässiges Deep-Tech- und autonomes Infrastrukturunternehmen. Wir arbeiten mit Kapitalgebern, Rechenzentrumskäufern, Mineralstoffabnehmern und kommunalen Partnern zusammen, um geschlossene saubere Infrastruktur auf revitalisierten Industriekorridoren zu deployen — unter gegenseitiger NDA und kanadischer Datensouveränität.',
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
  },
  hero: {
    ...EN_BUNDLE.hero,
    eyebrow: 'Saubere Infrastruktur Alberta · Grundlaststrom · Souveränes Computing',
    headlineLead: 'Verwandeln Sie ruhende Energie-Infrastruktur in',
    headlineAccent: 'Grundlaststrom, KI-Rechenleistung & Kritische Rohstoffe',
    subheadline:
      'Wir entwickeln geschlossene Geothermie- und Wärmerückgewinnungs-Hubs auf revitalisierten Industriestandorten in Alberta – für sauberen Grundlaststrom, kanadisches KI-Hosting und emissionsarme Rohstoffverarbeitung ohne Grundwasserentnahme.',
    primaryCta: 'Executive Briefing anfragen',
    secondaryCta: 'Partnerschaftsmodelle erkunden',
    languageLabel: 'Sprache',
  },
  valueProps: {
    ...EN_BUNDLE.valueProps,
    eyebrow: 'Ergebnisorientierte Architektur',
    heading: 'Entwickelt für institutionelles Kapital, Abnehmer & öffentliche Träger',
    subheading:
      'Jeder Standort verbindet geschlossene Wärmerückgewinnung mit komplementären Industrielasten – für kürzere Anbindungszeiten unter striktem IP-Schutz.',
  },
  testimonials: {
    ...EN_BUNDLE.testimonials,
    eyebrow: 'Governance & Pilotvalidierung',
    heading: 'Disziplinierte Validierung vor der kommerziellen Skalierung',
    subheading:
      'Jedes Ingenieurmodell und jeder Genehmigungsmeilenstein wird stufenweise und unter gegenseitigem NDA verifiziert.',
    previousLabel: 'Vorheriger Prüfpunkt',
    nextLabel: 'Nächster Prüfpunkt',
  },
  faq: {
    ...EN_BUNDLE.faq,
    eyebrow: 'Häufige Fragen',
    heading: 'Klare Antworten zu Reifegrad, Governance & IP-Schutz',
    subheading:
      'Transparenz für institutionelle Investoren, Rechenzentrumskunden, Rohstoffabnehmer und kommunale Partner.',
  },
  contact: {
    ...EN_BUNDLE.contact,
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
    receiptTitle: 'Beratungsanfrage bestätigt',
  },
  cookieConsent: {
    ...EN_BUNDLE.cookieConsent,
    bannerTitle: 'Datenschutz- & Einwilligungssteuerung',
    bannerBody:
      'Notwendiger Speicher sichert Sprache und Sicherheit. Optionale Diagnosen bleiben deaktiviert.',
    acceptAll: 'Optionale akzeptieren',
    rejectOptional: 'Nur Notwendige',
    managePreferences: 'Einstellungen',
    savePreferences: 'Speichern',
  },
  organization: {
    ...EN_BUNDLE.organization,
    tagline:
      'LXV Inc. (Λ Ξ V) ist ein in Alberta ansässiges Deep-Tech- und autonomes Infrastrukturunternehmen unter der Unternehmensmarke Λ Ξ V.',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). Nur zu Informationszwecken – kein Wertpapierangebot.',
  },
};

export const ES_BUNDLE: EnterpriseLocaleBundle = {
  ...EN_BUNDLE,
  locale: SUPPORTED_LOCALES[2],
  seo: {
    metaTitle: 'LXV Inc. (Λ Ξ V) | Alianzas de Infraestructura en Alberta',
    metaDescription:
      'LXV Inc. (Λ Ξ V) es una empresa de Alberta de tecnología profunda e infraestructura autónoma. Nos asociamos con proveedores de capital, compradores de cómputo, socios mineros y actores municipales para desplegar infraestructura limpia en circuito cerrado en corredores industriales rehabilitados — bajo NDA mutuo y residencia de datos canadiense.',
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
  },
  hero: {
    ...EN_BUNDLE.hero,
    eyebrow: 'Infraestructura Limpia en Alberta · Energía Base · Cómputo Soberano',
    headlineLead: 'Convierta Infraestructura Energética Inactiva en',
    headlineAccent: 'Energía Base, Cómputo IA y Minerales Críticos',
    subheadline:
      'Desarrollamos centros geotérmicos de circuito cerrado y recuperación térmica en emplazamientos industriales rehabilitados en Alberta, integrando electricidad limpia continua, infraestructura de IA alojada en Canadá y procesamiento mineral bajo en carbono sin extraer acuíferos locales.',
    primaryCta: 'Solicitar Briefing Ejecutivo',
    secondaryCta: 'Explorar Modelos de Alianza',
    languageLabel: 'Idioma',
  },
  valueProps: {
    ...EN_BUNDLE.valueProps,
    eyebrow: 'Arquitectura Orientada a Resultados',
    heading: 'Diseñado para Capital Institucional, Compradores Industriales y Sector Público',
    subheading:
      'Cada centro acopla recuperación térmica cerrada con cargas industriales complementarias, reduciendo desperdicio térmico bajo estricta protección de propiedad intelectual.',
  },
  testimonials: {
    ...EN_BUNDLE.testimonials,
    eyebrow: 'Gobernanza y Validación Piloto',
    heading: 'Validación Disciplinada Antes de Escalar Comercialmente',
    subheading:
      'Cada modelo de ingeniería y hito regulatorio se estructura para una verificación progresiva bajo acuerdo NDA mutuo.',
    previousLabel: 'Hito anterior',
    nextLabel: 'Siguiente hito',
  },
  faq: {
    ...EN_BUNDLE.faq,
    eyebrow: 'Preguntas Frecuentes',
    heading: 'Respuestas Claras sobre Madurez, Gobernanza y Protección de PI',
    subheading:
      'Transparencia para inversores institucionales, compradores de cómputo IA, socios minerales y municipios de Alberta.',
  },
  contact: {
    ...EN_BUNDLE.contact,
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
    receiptTitle: 'Solicitud de Consulta Confirmada',
  },
  cookieConsent: {
    ...EN_BUNDLE.cookieConsent,
    bannerTitle: 'Privacidad y Consentimiento',
    bannerBody:
      'El almacenamiento esencial mantiene el idioma y la seguridad. Los diagnósticos opcionales permanecen desactivados.',
    acceptAll: 'Aceptar Opcional',
    rejectOptional: 'Solo Esenciales',
    managePreferences: 'Preferencias',
    savePreferences: 'Guardar Preferencias',
  },
  organization: {
    ...EN_BUNDLE.organization,
    tagline:
      'LXV Inc. (Λ Ξ V) es una empresa de Alberta de tecnología profunda e infraestructura autónoma que opera bajo la marca corporativa Λ Ξ V.',
    copyrightNotice:
      '© 2026 LXV Inc. (Λ Ξ V). Solo informativo — no constituye oferta de valores.',
  },
};

export const DEFAULT_LOCALE_BUNDLES: Record<SupportedLocale, EnterpriseLocaleBundle> = {
  en: EN_BUNDLE,
  de: DE_BUNDLE,
  es: ES_BUNDLE,
  fr: FR_BUNDLE,
};
