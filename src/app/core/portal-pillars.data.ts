export type CommercialPillarSlug =
  | 'platform'
  | 'pricing'
  | 'compute'
  | 'power'
  | 'defense'
  | 'materials';

export type CommercialRoutePath = '/' | `/${CommercialPillarSlug}`;

export interface SpecAnchorItem {
  id: string;
  route: CommercialRoutePath;
  pillarTitle: string;
  audienceTag: string;
  headlineMetric: string;
  summary: string;
  ctaLabel: string;
}

export interface IndictmentRow {
  id: string;
  domain: string;
  statusQuoFact: string;
  sourceRef: string;
  lxvCountermeasure: string;
  targetRoute: CommercialRoutePath;
}

export interface NdaDossierCard {
  id: string;
  title: string;
  scope: string;
  classification: string;
  whyRestricted: string;
  includedArtifacts: string[];
  targetTrackIndex: number;
}

export interface ContainmentStep {
  stepNumber: string;
  title: string;
  shopFloorExplanation: string;
  enforcementRule: string;
}

export interface ProfileBill {
  id: string;
  profileName: string;
  teamSize: string;
  legacySaaSAnnual: string;
  lxvMeteredMonthly: string;
  hardCapCeiling: string;
  notes: string;
}

export interface EgressScenario {
  tbPerMonth: 10 | 50 | 100;
  hyperscalerMonthlyUsd: number;
  hyperscalerAnnualUsd: number;
  lxvMonthlyCad: number;
  annualSavingsLabel: string;
}

export interface PrivacyExposureItem {
  statute: string;
  jurisdiction: string;
  usCloudExposure: string;
  lxvPosture: string;
}

export interface TailRiskRow {
  bucket: string;
  annualHours: string;
  shareOfCost: string;
  operationalImpact: string;
}

export interface MissionBoundaryRow {
  missionParameter: string;
  lxvHybridAirframe: string;
  legacyUtilityRotorcraft: string;
  candidWinner: string;
}

export interface ComplianceMatrixRow {
  framework: string;
  authority: string;
  verificationArtifact: string;
  readinessState: string;
}

export interface BrineLedgerRow {
  metric: string;
  evaporationPonds: string;
  lxvBrineLoop: string;
}

export interface PillarMetaCopy {
  slug: CommercialPillarSlug;
  route: `/${CommercialPillarSlug}`;
  seoTitle: string;
  seoDescription: string;
  breadcrumb: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  secondaryRoute: CommercialRoutePath;
  trackIndex: number;
}

export const ROOT_SPEC_ANCHORS: SpecAnchorItem[] = [
  {
    id: 'platform-anchor',
    route: '/platform',
    pillarTitle: '01. Company OS & Hard Spending Caps',
    audienceTag: 'Solo Founders · SMB Operators',
    headlineMetric: '$0 / Seat · Lock & Fix',
    summary:
      'Ten daily tools in sealed rooms, human sign-off before cash leaves the account, and offline shop-floor continuity.',
    ctaLabel: 'Inspect Platform & Pricing',
  },
  {
    id: 'compute-anchor',
    route: '/compute',
    pillarTitle: '02. Bare-Metal Canadian Compute',
    audienceTag: 'CTOs · Regulated Firms · Defence Subs',
    headlineMetric: '$0 / TB Egress · Canadian Custody',
    summary:
      'Your keys, your building, Canadian law. No foreign subpoenas slipping under the door and zero $90/TB exit tolls.',
    ctaLabel: 'Examine Egress & Custody',
  },
  {
    id: 'power-anchor',
    route: '/power',
    pillarTitle: '03. Behind-the-Meter Baseload Pads',
    audienceTag: 'Industrial Operators · Compute Loads',
    headlineMetric: 'Zero Grid Queue · -40°C Rated',
    summary:
      'Bypass the 27.6 GW Alberta grid queue and winter emergency alerts with closed-loop baseload built under BYOG priority.',
    ctaLabel: 'Review Load & Tail-Risk',
  },
  {
    id: 'defense-anchor',
    route: '/defense',
    pillarTitle: '04. Cold-Weather Hybrid Cargo Airframe',
    audienceTag: 'CAF Logistics · Northern Charter',
    headlineMetric: '$1.8M Unit · 8-for-1 Fleet Math',
    summary:
      'Built for -40°C northern cargo resupply, CGP and CPCSC ready, priced so one helicopter line item doesn’t swallow the wing.',
    ctaLabel: 'Verify Fleet & Mission Math',
  },
  {
    id: 'materials-anchor',
    route: '/materials',
    pillarTitle: '05. Closed-Loop Brine Extraction',
    audienceTag: 'Battery & Industrial Off-Takers',
    headlineMetric: '<3% Land Footprint · Hours Not Years',
    summary:
      'Sub-surface extraction inside closed industrial loops with aquifer reinjection—paired with candid brine-chemistry numbers.',
    ctaLabel: 'Check Assay Protocol',
  },
];

export const PUBLIC_RECORD_INDICTMENTS: IndictmentRow[] = [
  {
    id: 'seat-inflation',
    domain: 'Per-Seat Software Rent',
    statusQuoFact:
      'Zylo and Vertice 2026 benchmarks document double-digit annual renewal hikes across bloated 100+ app company stacks—charging headcount tolls whether people open the tab or not.',
    sourceRef: 'Zylo / Vertice 2026 SaaS Inflation Reports',
    lxvCountermeasure: 'Ten core tools at $0 per head plus one hard monthly spending cap set by you.',
    targetRoute: '/pricing',
  },
  {
    id: 'egress-toll',
    domain: 'Outbound Cloud Egress',
    statusQuoFact:
      'Major hyperscalers still bill $0.09/GB ($90 per terabyte) to carry your own backups and invoices out of their building—a remarkably creative toll booth on the exit door.',
    sourceRef: '2026 Public Hyperscaler Tariff Schedules',
    lxvCountermeasure: 'Bare-metal Canadian cages with local network transfers at $0/TB.',
    targetRoute: '/compute',
  },
  {
    id: 'cloud-act-illusion',
    domain: 'The Residency Illusion',
    statusQuoFact:
      'Roughly 80% of domestic enterprise workloads sit on US-parented hyperscalers subject to extraterritorial U.S. CLOUD Act demands regardless of a "Canada-Central" sticker.',
    sourceRef: 'U.S. CLOUD Act (18 U.S.C. § 2713) & PIPEDA Exposure',
    lxvCountermeasure: '100% Canadian hardware custody, Canadian corporate domicile, zero U.S. parent control.',
    targetRoute: '/compute',
  },
  {
    id: 'aeso-waitlist',
    domain: 'Grid Waitlist & Tail-Risk',
    statusQuoFact:
      'AESO’s interconnection queue sits past 27.6 GW (23× peak load headroom) while the top 5% of winter peak hours account for 42% of annual spot power bills.',
    sourceRef: 'AESO 2026 Connection Queue & Pool Price Distribution',
    lxvCountermeasure: 'Behind-the-meter baseload pads aligned with Bill 8 / AR 117/2026 BYOG dispatch.',
    targetRoute: '/power',
  },
  {
    id: 'rotorcraft-math',
    domain: 'Northern Cargo Economics',
    statusQuoFact:
      'Standard utility helicopter acquisition and depot upkeep run upwards of $14M+ per hull equivalent, forcing northern wings to delay routine cold-weather resupply.',
    sourceRef: 'Published DND Rotorcraft Lifecycle & Charter Budgets',
    lxvCountermeasure: '$1.8M -40°C hybrid cargo airframes delivering an 8-for-1 procurement ratio.',
    targetRoute: '/defense',
  },
  {
    id: 'evap-lag',
    domain: 'Evaporation Pond Lag',
    statusQuoFact:
      'Conventional surface solar evaporation locks mineral capital in 12–24 month arid open-pit cycles across fragile water tables.',
    sourceRef: 'Global Lithium Brine Recovery Benchmarks',
    lxvCountermeasure: 'Thermal-paired Western Canadian brine extraction measured in hours with <3% land use.',
    targetRoute: '/materials',
  },
];

export const NDA_VERIFICATION_DOSSIERS: NdaDossierCard[] = [
  {
    id: 'nda-redteam',
    title: 'Compartment Isolation & [ Lock & Fix ] Audit Trail',
    scope: 'Company OS & Bare-Metal Control Plane',
    classification: 'Restricted Under Mutual NDA',
    whyRestricted:
      'Publishing kernel containment maps and firewall rules on the open web hands attackers a blueprint. Signed evaluators inspect full source and independent test logs under NDA.',
    includedArtifacts: [
      'Process namespace & egress-deny verification trace',
      'Human-approval quorum cryptographic ledger',
      'Offline SQLite/LibSQL failover replay capture',
    ],
    targetTrackIndex: 0,
  },
  {
    id: 'nda-coldsoak',
    title: '-40°C Cold-Soak & Hybrid Airframe Envelope',
    scope: 'Northern Cargo Airframe & Arctic Logistics',
    classification: 'Controlled Technical Data · CGP / Mutual NDA',
    whyRestricted:
      'Dual-use propulsion schematics and composite wing castings are controlled under Canada’s Controlled Goods Program to protect supply-chain integrity.',
    includedArtifacts: [
      'Cold-chamber cold-start & battery thermal log',
      'Payload-range envelope at -40°C ambient density altitude',
      'CPCSC Level 2 & Buy Canadian bill-of-materials ledger',
    ],
    targetTrackIndex: 3,
  },
  {
    id: 'nda-assay',
    title: 'Independent Laboratory Brine Assay & Reinjection Mass Balance',
    scope: 'Western Canadian Closed-Loop Extraction',
    classification: 'Restricted Under Mutual NDA',
    whyRestricted:
      'Wellsite lease coordinates and selective sorbent regeneration chemistry are proprietary; unredacted third-party lab splits release once mutual NDA clears.',
    includedArtifacts: [
      'ICP-MS elemental purity & impurity split report',
      'Sorbent cycle degradation over 200+ brine passes',
      'Deep formation reinjection pressure stability curve',
    ],
    targetTrackIndex: 1,
  },
];

export const PLATFORM_CONTAINMENT_STEPS: ContainmentStep[] = [
  {
    stepNumber: '01',
    title: 'Sealed Rooms Between Tools',
    shopFloorExplanation:
      'Payroll, CRM, bid sheets, and shop inventory live in separate locked rooms. An intern’s broken CSV upload or noisy marketing plugin cannot wander across the hall to inspect your bank ledger.',
    enforcementRule: 'Zero shared memory bus · capability tokens scoped per task',
  },
  {
    stepNumber: '02',
    title: 'Human Check Before Cash or Files Move',
    shopFloorExplanation:
      'Drafts, PO summaries, and dispatch plans run automatically in the background. Nothing wires money, emails a customer, or wipes a record without a named human clicking approve.',
    enforcementRule: 'Two-phase commit gate · immutable local audit line per sign-off',
  },
  {
    stepNumber: '03',
    title: 'Works When the Shop Wi-Fi Drops',
    shopFloorExplanation:
      'No 30-day multi-consultant "rip-and-replace" cutover. Keep your current files, run local-first on your own machine or Calgary box, and sync cleanly whenever connectivity returns.',
    enforcementRule: 'Local SQLite write-ahead queue · zero forced SaaS migration',
  },
];

export const PRICING_PROFILE_BILLS: ProfileBill[] = [
  {
    id: 'solo',
    profileName: 'Solo Contractor / Consultant',
    teamSize: '1 operator · 0 extra seat fees',
    legacySaaSAnnual: '$3,840 / yr across 7 fragmented apps',
    lxvMeteredMonthly: '$14 – $38 / mo actual metered compute',
    hardCapCeiling: '$50 / mo hard cap (or $0 free tier)',
    notes: 'Replaces separate CRM, invoicing, quoting, doc vault, and AI subscription rents.',
  },
  {
    id: 'shop-15',
    profileName: '15-Staff Trades / Engineering Shop',
    teamSize: '15 staff · $0 per seat',
    legacySaaSAnnual: '$24,600 / yr (~$137/user/mo average)',
    lxvMeteredMonthly: '$110 – $240 / mo total shop bill',
    hardCapCeiling: '$300 / mo hard cap locked by owner',
    notes: 'Adding two apprentices or seasonal drivers costs literally $0 extra in software seats.',
  },
  {
    id: 'regional-50',
    profileName: '50-Staff Multi-Site Operator',
    teamSize: '50 staff · $0 per seat',
    legacySaaSAnnual: '$86,400 / yr ($144/seat/mo portfolio bloat)',
    lxvMeteredMonthly: '$420 – $780 / mo metered usage',
    hardCapCeiling: '$950 / mo hard cap + CFO email alert at 80%',
    notes: 'Includes dedicated compartment isolation, dispatch queues, and CSV/SQL ownership.',
  },
];

export const COMPUTE_EGRESS_SCENARIOS: EgressScenario[] = [
  {
    tbPerMonth: 10,
    hyperscalerMonthlyUsd: 900,
    hyperscalerAnnualUsd: 10800,
    lxvMonthlyCad: 0,
    annualSavingsLabel: '$10,800 USD/yr outbound penalty eliminated',
  },
  {
    tbPerMonth: 50,
    hyperscalerMonthlyUsd: 4500,
    hyperscalerAnnualUsd: 54000,
    lxvMonthlyCad: 0,
    annualSavingsLabel: '$54,000 USD/yr outbound penalty eliminated',
  },
  {
    tbPerMonth: 100,
    hyperscalerMonthlyUsd: 9000,
    hyperscalerAnnualUsd: 108000,
    lxvMonthlyCad: 0,
    annualSavingsLabel: '$108,000 USD/yr outbound penalty eliminated',
  },
];

export const PRIVACY_EXPOSURE_CHECKLIST: PrivacyExposureItem[] = [
  {
    statute: 'PIPEDA (Federal)',
    jurisdiction: 'Cross-Canada Commercial Data',
    usCloudExposure:
      'U.S.-parented cloud entities remain reachable under 18 U.S.C. § 2713 (CLOUD Act) regardless of Canadian datacentre branding.',
    lxvPosture:
      'Canadian-owned bare metal with customer-held decryption keys and zero parent-company foreign compulsion.',
  },
  {
    statute: 'Alberta PIPA',
    jurisdiction: 'Alberta Private-Sector Operations',
    usCloudExposure:
      'Requires explicit notification when outsourcing personal data outside Canada; fragmented SaaS subprocessors complicate audits.',
    lxvPosture:
      'Physical hardware custody verified inside Alberta; zero cross-border backup replication by default.',
  },
  {
    statute: 'Quebec Law 25',
    jurisdiction: 'Quebec Residents & Counterparties',
    usCloudExposure:
      'Mandates strict Privacy Impact Assessments (EFVP) before transferring personal information outside Quebec or Canada.',
    lxvPosture:
      'Data never leaves Canadian jurisdictional custody; deterministic audit tables simplify EFVP sign-off.',
  },
  {
    statute: 'Proposed Bill C-36 & CGP',
    jurisdiction: 'Critical Infrastructure & Defence Supply Chain',
    usCloudExposure:
      'Multi-tenant shared hypervisors create compliance friction for controlled goods and cybersecurity reporting readiness.',
    lxvPosture:
      'Single-tenant isolated cages with physical key custody and immutable local telemetry ledgers.',
  },
];

export const ALBERTA_TAIL_RISK_ROWS: TailRiskRow[] = [
  {
    bucket: 'Normal Baseload Window (95% of hours)',
    annualHours: '8,322 hrs',
    shareOfCost: '58% of annual bill',
    operationalImpact: 'Grid looks calm enough to lull multi-megawatt facilities into under-hedging.',
  },
  {
    bucket: 'Winter Emergency & Peak Spikes (Top 5% of hours)',
    annualHours: '438 hrs',
    shareOfCost: '42% of annual bill',
    operationalImpact:
      '-40°C cold snaps trigger AESO Grid Alerts, curtailment notices, and triple-digit pool spikes.',
  },
  {
    bucket: 'AESO Connection Queue Waitlist',
    annualHours: '3–5 yr lead',
    shareOfCost: '27.6 GW (23× headroom)',
    operationalImpact:
      'Industrial compute or extraction schedules sit parked on utility paperwork while hardware depreciates.',
  },
];

export const MISSION_BOUNDARY_TABLE: MissionBoundaryRow[] = [
  {
    missionParameter: 'Unit Procurement Cost',
    lxvHybridAirframe: '$1.8M CAD target unit',
    legacyUtilityRotorcraft: '~$14.4M+ equivalent lifecycle hull',
    candidWinner: 'LXV Hybrid (8-for-1 Wing Math)',
  },
  {
    missionParameter: '-40°C Cold-Soak Resupply Endurance',
    lxvHybridAirframe: 'Long-range fixed-wing + hybrid reserve',
    legacyUtilityRotorcraft: 'High fuel burn in extreme arctic density',
    candidWinner: 'LXV Hybrid',
  },
  {
    missionParameter: 'Zero-Runway Vertical Sling Extraction',
    lxvHybridAirframe: 'Requires compact unprepared/ice strip',
    legacyUtilityRotorcraft: 'Unmatched out-of-ground-effect hover hoist',
    candidWinner: 'Helicopter (Right Tool for Vertical Hoist)',
  },
  {
    missionParameter: 'Per-Flight-Hour Maintenance Burden',
    lxvHybridAirframe: 'Low-complexity hybrid propulsion',
    legacyUtilityRotorcraft: 'Heavy gearbox & blade TBO intervals',
    candidWinner: 'LXV Hybrid',
  },
];

export const DEFENSE_COMPLIANCE_MATRIX: ComplianceMatrixRow[] = [
  {
    framework: 'Controlled Goods Program (CGP)',
    authority: 'PSPC Canada',
    verificationArtifact: 'Registration alignment & custody gate checklist (NDA)',
    readinessState: 'Ready for Registered Evaluation',
  },
  {
    framework: 'CPCSC Level 2 Readiness',
    authority: 'Canadian Program for Cyber Security Certification',
    verificationArtifact: 'Isolated Canadian bare-metal enclave + access ledger',
    readinessState: 'Architecture Aligned',
  },
  {
    framework: 'Buy Canadian Industrial Participation',
    authority: 'ISED / Defence Procurement Policy',
    verificationArtifact: 'Domestic airframe & cold-chamber assembly bill of materials',
    readinessState: 'Alberta-Led Supply Chain',
  },
];

export const MATERIALS_BRINE_LEDGER: BrineLedgerRow[] = [
  {
    metric: 'Extraction Cycle Duration',
    evaporationPonds: '12 to 24 months open-air weather dependency',
    lxvBrineLoop: 'Measured in hours inside enclosed thermal modules',
  },
  {
    metric: 'Surface Land Footprint',
    evaporationPonds: 'Tens of square kilometres of lined evaporation basins',
    lxvBrineLoop: '<3% land footprint utilizing existing industrial pad geometry',
  },
  {
    metric: 'Aquifer & Water Stewardship',
    evaporationPonds: 'Millions of tonnes evaporated permanently into desert air',
    lxvBrineLoop: 'Spent brine returned directly to deep formation via reinjection',
  },
  {
    metric: 'Brine Chemistry Reality (Candid Note)',
    evaporationPonds: 'Struggles when Mg/Ca/TDS ratios shift across formations',
    lxvBrineLoop:
      'Selective sorbent regeneration tuned to Alberta salinity; assayed per formation under NDA before sizing',
  },
];

export const PILLAR_METADATA: Record<CommercialPillarSlug, PillarMetaCopy> = {
  platform: {
    slug: 'platform',
    route: '/platform',
    seoTitle: 'Company OS — $0/Seat & Sealed Compartments | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Ten core tools in sealed compartments with human approval before cash moves, plain-English Lock & Fix isolation, and $0 per head.',
    breadcrumb: 'Company OS',
    eyebrow: '01 · Solo Founders & SMB Operators',
    headline: 'Ten tools. Locked doors between them. Zero dollars per seat.',
    subheadline:
      'Software vendors charge per head for bloated tabs that leak data across integrations. We built the heavy-duty shop-floor alternative: sealed rooms, human check before cash moves, and offline continuity.',
    primaryCta: 'Deploy $0/Seat Company OS',
    secondaryCta: 'Check Your Seat-Tax Math',
    secondaryRoute: '/pricing',
    trackIndex: 0,
  },
  pricing: {
    slug: 'pricing',
    route: '/pricing',
    seoTitle: 'Transparent Pricing & Hard Spending Caps | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'End per-seat SaaS rent and surprise overage bills with one-sentence metered billing, real shop profile bills, and a hard monthly spending cap.',
    breadcrumb: 'Pricing & Caps',
    eyebrow: '02 · Solo Founders, SMB Owners & CFOs',
    headline: 'Never pay a headcount tax or a surprise cloud bill again.',
    subheadline:
      'One-sentence billing rule: you pay only wholesale metered compute tokens at cost—zero per-seat tolls—and a hard monthly dollar cap stops execution cold if it ever touches your ceiling.',
    primaryCta: 'Start Free — Set Your Hard Cap',
    secondaryCta: 'Need Dedicated Bare-Metal?',
    secondaryRoute: '/compute',
    trackIndex: 0,
  },
  compute: {
    slug: 'compute',
    route: '/compute',
    seoTitle: 'Bare-Metal Canadian Compute & $0 Egress | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Physical Canadian bare-metal custody immune to foreign CLOUD Act orders with $0/TB outbound egress under PIPEDA, Alberta PIPA, and Quebec Law 25.',
    breadcrumb: 'Bare-Metal Compute',
    eyebrow: '03 · SMB CTOs, Regulated Firms & Defence Subs',
    headline: 'Your keys, your building, Canadian law. $0 to take your own files home.',
    subheadline:
      'Paying $90 a terabyte just to carry your own invoices out of a cloud vendor’s building is a remarkably creative business model—mostly for the vendor. Keep your keys inside Canadian custody.',
    primaryCta: 'Request Bare-Metal Allocation',
    secondaryCta: 'Test the $0/Seat OS First',
    secondaryRoute: '/platform',
    trackIndex: 0,
  },
  power: {
    slug: 'power',
    route: '/power',
    seoTitle: 'Behind-the-Meter Baseload Power Pads | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Bypass Alberta’s 27.6 GW AESO grid queue and -40°C winter curtailment alerts with private behind-the-meter baseload power aligned with Bill 8 BYOG.',
    breadcrumb: 'Baseload Power',
    eyebrow: '04 · Industrial SMBs, Compute & Northern Planners',
    headline: 'Bypass the 23× grid waitlist and -40°C winter curtailment alerts.',
    subheadline:
      'Waiting three years on a utility spreadsheet while the top 5% of winter hours consume 42% of your energy budget is mildly inconvenient. Pair compute directly with behind-the-meter baseload.',
    primaryCta: 'Request Site & Load Assessment',
    secondaryCta: 'Pair With Air-Gapped Compute',
    secondaryRoute: '/compute',
    trackIndex: 2,
  },
  defense: {
    slug: 'defense',
    route: '/defense',
    seoTitle: 'Cold-Weather Hybrid Cargo Airframe & CGP Readiness | LXV Inc. (Λ Ξ V)',
    seoDescription:
      '$1.8M -40°C hybrid cargo airframe delivering an 8-for-1 procurement advantage, honest mission boundaries, and CGP / CPCSC / Buy Canadian readiness.',
    breadcrumb: 'Northern Defense',
    eyebrow: '05 · CAF Logistics, Arctic Charter & Procurement',
    headline: 'Built for -40°C northern resupply—priced for 8-for-1 fleet math.',
    subheadline:
      'Priced at $1.8M so a single helicopter line item doesn’t swallow the entire wing. Zero chest-thumping, candid flight-envelope limits, and full CGP and CPCSC documentation ready.',
    primaryCta: 'Reserve Slot & Request NDA Spec',
    secondaryCta: 'Download Clean 1-Page Command Summary',
    secondaryRoute: '/defense',
    trackIndex: 3,
  },
  materials: {
    slug: 'materials',
    route: '/materials',
    seoTitle: 'Closed-Loop Brine Extraction & Lab Assays | LXV Inc. (Λ Ξ V)',
    seoDescription:
      'Western Canadian critical mineral extraction in hours using <3% land footprint with deep brine reinjection and transparent third-party assay diligence.',
    breadcrumb: 'Critical Materials',
    eyebrow: '06 · Battery Executives & Industrial Off-Takers',
    headline: 'Extraction measured in hours—without the two-year evaporation pond.',
    subheadline:
      'Closed-loop brine processing on existing industrial pads keeps land disturbance under 3% and returns spent brine back downhole—accompanied by honest formation chemistry numbers.',
    primaryCta: 'Request Assay & Off-Take Briefing',
    secondaryCta: 'Explore Power-Paired Pads',
    secondaryRoute: '/power',
    trackIndex: 1,
  },
};
