import type { Permission, SiteThemeTokens, SurfaceVariant } from '@autoweb/core';

export interface PalettePreset {
  id: string;
  name: string;
  tokens: SiteThemeTokens;
}

export interface SiteTemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  themeId: string;
  recommendedPaletteId: string;
  defaultPermissions: Permission[];
  sectionPreview: string[];
  starterSections: Array<{
    templateSlug: string;
    config: { surface?: SurfaceVariant; layout?: string };
    content: Record<string, unknown>;
  }>;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'royal-navy',
    name: 'Royal Navy',
    tokens: {
      primary: '#0037B0',
      primaryContainer: '#1D4ED8',
      navy: '#0B1326',
      navySurface: '#131B2E',
      surface: '#FAF8FF',
      surfaceLow: '#F2F3FF',
      onSurface: '#131B2E',
      onSurfaceMuted: '#434655',
      outline: '#C4C5D7',
      accent: '#F2650C',
      accentDeep: '#C2410C',
      accentSoft: '#FBA31D',
      radiusPreset: 'rounded',
    },
  },
  {
    id: 'emerald-trust',
    name: 'Emerald Trust',
    tokens: {
      primary: '#047857',
      primaryContainer: '#059669',
      navy: '#06281E',
      navySurface: '#0B3A2C',
      surface: '#F7FCFA',
      surfaceLow: '#ECFDF5',
      onSurface: '#0F2922',
      onSurfaceMuted: '#425E55',
      outline: '#BFE0D4',
      accent: '#D97706',
      accentDeep: '#B45309',
      accentSoft: '#F59E0B',
      radiusPreset: 'soft',
    },
  },
  {
    id: 'slate-minimal',
    name: 'Slate Minimal',
    tokens: {
      primary: '#1E293B',
      primaryContainer: '#334155',
      navy: '#0F172A',
      navySurface: '#1E293B',
      surface: '#FFFFFF',
      surfaceLow: '#F8FAFC',
      onSurface: '#0F172A',
      onSurfaceMuted: '#475569',
      outline: '#CBD5E1',
      accent: '#2563EB',
      accentDeep: '#1D4ED8',
      accentSoft: '#60A5FA',
      radiusPreset: 'sharp',
    },
  },
  {
    id: 'indigo-studio',
    name: 'Indigo Studio',
    tokens: {
      primary: '#4338CA',
      primaryContainer: '#4F46E5',
      navy: '#12102E',
      navySurface: '#1C1942',
      surface: '#FAFAFF',
      surfaceLow: '#EEF2FF',
      onSurface: '#1E1B4B',
      onSurfaceMuted: '#4C4A6B',
      outline: '#C7D2FE',
      accent: '#EC4899',
      accentDeep: '#BE185D',
      accentSoft: '#F472B6',
      radiusPreset: 'soft',
    },
  },
  {
    id: 'warm-copper',
    name: 'Warm Copper',
    tokens: {
      primary: '#9A3412',
      primaryContainer: '#C2410C',
      navy: '#1C1917',
      navySurface: '#292524',
      surface: '#FFFDF9',
      surfaceLow: '#FFF7ED',
      onSurface: '#1C1917',
      onSurfaceMuted: '#57534E',
      outline: '#E7D8C9',
      accent: '#EA580C',
      accentDeep: '#9A3412',
      accentSoft: '#FB923C',
      radiusPreset: 'rounded',
    },
  },
];

export const SITE_TEMPLATES: SiteTemplateDefinition[] = [
  {
    id: 'corporate-dual-vertical',
    name: 'Corporate B2B (Dual-Vertical)',
    category: 'Enterprise / B2B',
    description:
      'Executive layout for companies offering two core practices with hero architecture visual, service pillars, industries, process, and lead form.',
    themeId: 'corporate-b2b',
    recommendedPaletteId: 'royal-navy',
    defaultPermissions: [
      'site:read',
      'site:theme',
      'site:navigation',
      'site:settings',
      'pages:read',
      'pages:write',
      'pages:publish',
      'collections:read',
      'collections:write',
      'inquiries:read',
      'inquiries:manage',
    ],
    sectionPreview: ['Hero Split', 'About', 'Dual Verticals', 'Industries', 'Process', 'CTA', 'Contact'],
    starterSections: [
      {
        templateSlug: 'hero',
        config: { surface: 'light' },
        content: {
          badge: 'B2B SERVICES & DELIVERY',
          headline: 'Structured Execution for Growing Organizations.',
          description:
            'Present your dual practice areas clearly and turn high-intent B2B visitors into qualified project inquiries.',
          primaryCtaLabel: 'Explore Services',
          primaryCtaHref: '#solutions',
          secondaryCtaLabel: 'Contact Our Team',
          secondaryCtaHref: '#contact',
          entryCards: [
            { number: '01', title: 'Practice One', description: 'Primary operational or advisory service line.', href: '#solutions', tone: 'light' },
            { number: '02', title: 'Practice Two', description: 'Complementary technical or digital capability.', href: '#solutions', tone: 'dark' },
          ],
          architectureTitle: 'DELIVERY FRAMEWORK',
          architectureTag: 'CORE',
          layers: [
            { label: '01 / Core Operations', icon: 'groups', nodes: ['Intake', 'Execution', 'QA'] },
            { label: '02 / Enablement', icon: 'codeBlocks', nodes: ['Systems', 'Reporting', 'Support'] },
          ],
          footerLabel: 'Accountable Governance & Continuous Support',
        },
      },
      {
        templateSlug: 'split-cards',
        config: { surface: 'light' },
        content: {
          anchorId: 'about',
          eyebrow: 'About Us',
          title: 'Two Capabilities Under One Partner.',
          description: 'Replace this copy inside Studio with your company overview and core strengths.',
          cards: [
            { title: 'Core Delivery', subtitle: 'Repeatable execution', description: 'Describe how your primary team delivers consistent quality.', icon: 'diversity' },
            { title: 'Innovation', subtitle: 'Modern systems', description: 'Describe how technology or expertise differentiates your work.', icon: 'memory' },
          ],
        },
      },
      {
        templateSlug: 'dual-verticals',
        config: { surface: 'light' },
        content: {
          anchorId: 'solutions',
          eyebrow: 'Core Solutions',
          title: 'Focused Capabilities Across Both Practices',
          description: 'Engage either practice independently or combine both.',
          verticals: [
            {
              eyebrow: '01 / PRACTICE ONE',
              title: 'Primary Service Line',
              description: 'Summarize your first core service offering.',
              icon: 'assignmentTurnedIn',
              tone: 'light',
              chips: ['Service A', 'Service B', 'Service C', 'Service D'],
              ctaLabel: 'Discuss Scope',
              ctaHref: '#contact',
            },
            {
              eyebrow: '02 / PRACTICE TWO',
              title: 'Secondary Service Line',
              description: 'Summarize your second core service offering.',
              icon: 'terminal',
              tone: 'dark',
              chips: ['Capability A', 'Capability B', 'Capability C', 'Capability D'],
              ctaLabel: 'Discuss Scope',
              ctaHref: '#contact',
            },
          ],
        },
      },
      {
        templateSlug: 'process-steps',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Process',
          title: 'How We Work With Clients',
          steps: [
            { index: '01', title: 'Discover', description: 'Understand goals, scope, and constraints.' },
            { index: '02', title: 'Design', description: 'Outline the right structure and plan.' },
            { index: '03', title: 'Deliver', description: 'Execute with transparent progress updates.' },
            { index: '04', title: 'Support', description: 'Maintain and improve over the long term.' },
          ],
        },
      },
      {
        templateSlug: 'cta-band',
        config: { surface: 'dark' },
        content: {
          headline: 'Ready to Discuss Your Requirements?',
          description: 'Start a conversation with our team for a tailored proposal.',
          buttonLabel: 'Get in Touch',
          buttonHref: '#contact',
        },
      },
      {
        templateSlug: 'contact-form',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Contact Us',
          title: 'Start a Conversation',
          description: 'Share your requirements and our team will follow up.',
          submitLabel: 'Send Inquiry',
          serviceOptions: [
            { value: 'practice-1', label: 'Primary Service Line' },
            { value: 'practice-2', label: 'Secondary Service Line' },
            { value: 'both', label: 'Both Practices' },
          ],
        },
      },
    ],
  },
  {
    id: 'saas-product',
    name: 'Product / SaaS Startup',
    category: 'Technology / SaaS',
    description:
      'High-energy modern landing page built to explain a software product, showcase features, walk through onboarding, and capture demos.',
    themeId: 'corporate-b2b',
    recommendedPaletteId: 'indigo-studio',
    defaultPermissions: ['site:read', 'site:theme', 'pages:read', 'pages:write', 'inquiries:read', 'inquiries:manage'],
    sectionPreview: ['Hero', 'Features Grid', 'Onboarding Steps', 'CTA Band', 'Demo Form'],
    starterSections: [
      {
        templateSlug: 'hero',
        config: { surface: 'light' },
        content: {
          badge: 'NOW AVAILABLE',
          headline: 'Ship Faster With Less Operational Friction.',
          description: 'A crisp product landing page ready for your positioning, feature highlights, and demo request workflow.',
          primaryCtaLabel: 'Request Demo',
          primaryCtaHref: '#contact',
          secondaryCtaLabel: 'See Features',
          secondaryCtaHref: '#features',
          entryCards: [],
          architectureTitle: 'PLATFORM OVERVIEW',
          architectureTag: 'LIVE',
          layers: [
            { label: '01 / Workspace', icon: 'layout', nodes: ['Teams', 'Roles', 'Rules'] },
            { label: '02 / Automation', icon: 'workflow', nodes: ['APIs', 'Events', 'Alerts'] },
          ],
          footerLabel: 'Built for Modern Product Teams',
        },
      },
      {
        templateSlug: 'feature-grid',
        config: { surface: 'dark' },
        content: {
          anchorId: 'features',
          eyebrow: 'Product Features',
          title: 'Everything Your Team Needs in One Place',
          description: '',
          columns: '3',
          items: [
            { title: 'Fast Setup', description: 'Configure workflows and permissions in minutes.', icon: 'sparkles' },
            { title: 'API First', description: 'Connect your existing stack cleanly via REST/JSON.', icon: 'webhook' },
            { title: 'Audit Ready', description: 'Every action is tracked for visibility and control.', icon: 'shieldCheck' },
          ],
        },
      },
      {
        templateSlug: 'process-steps',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Onboarding',
          title: 'Go Live in Four Simple Steps',
          steps: [
            { index: '01', title: 'Connect', description: 'Link your domain and team accounts.' },
            { index: '02', title: 'Configure', description: 'Customize branding, rules, and fields.' },
            { index: '03', title: 'Test', description: 'Preview safely before publishing.' },
            { index: '04', title: 'Launch', description: 'Go live and track inquiries in one hub.' },
          ],
        },
      },
      {
        templateSlug: 'contact-form',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Book a Demo',
          title: 'See It in Action',
          description: 'Tell us about your team and we will schedule a tailored walkthrough.',
          submitLabel: 'Request Demo',
          serviceOptions: [
            { value: 'demo', label: 'Product Demo' },
            { value: 'enterprise', label: 'Enterprise Plan' },
            { value: 'other', label: 'Other' },
          ],
        },
      },
    ],
  },
  {
    id: 'consulting-advisory',
    name: 'Consulting & Advisory Firm',
    category: 'Professional Services',
    description:
      'Trust-led executive website for legal, financial, HR, or management consulting practices focused on clarity and client inquiries.',
    themeId: 'corporate-b2b',
    recommendedPaletteId: 'slate-minimal',
    defaultPermissions: ['site:read', 'site:settings', 'pages:read', 'pages:write', 'inquiries:read', 'inquiries:manage'],
    sectionPreview: ['Hero', 'Firm Overview', 'Advisory Areas', 'CTA Band', 'Consultation Form'],
    starterSections: [
      {
        templateSlug: 'hero',
        config: { surface: 'light' },
        content: {
          badge: 'ADVISORY & STRATEGY',
          headline: 'Clear Counsel for Complex Decisions.',
          description: 'Highlight your firm’s expertise, client sectors, and direct consultation booking.',
          primaryCtaLabel: 'Our Expertise',
          primaryCtaHref: '#expertise',
          secondaryCtaLabel: 'Book Consultation',
          secondaryCtaHref: '#contact',
          entryCards: [],
          architectureTitle: 'PRACTICE FOCUS',
          architectureTag: 'FIRM',
          layers: [
            { label: '01 / Advisory', icon: 'compass', nodes: ['Strategy', 'Risk', 'Growth'] },
            { label: '02 / Governance', icon: 'shield', nodes: ['Compliance', 'Policy', 'Review'] },
          ],
          footerLabel: 'Independent, Partner-Led Engagements',
        },
      },
      {
        templateSlug: 'feature-grid',
        config: { surface: 'light' },
        content: {
          anchorId: 'expertise',
          eyebrow: 'Practice Areas',
          title: 'Advisory Tailored to Your Sector',
          description: '',
          columns: '4',
          items: [
            { title: 'Strategy', description: 'Growth roadmaps and operating models.', icon: 'compass' },
            { title: 'Compliance', description: 'Policy readiness and risk assessment.', icon: 'shieldCheck' },
            { title: 'Finance', description: 'Planning, reporting, and controls.', icon: 'creditCard' },
            { title: 'Operations', description: 'Workflow optimization and execution.', icon: 'slidersHorizontal' },
          ],
        },
      },
      {
        templateSlug: 'contact-form',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Consultation',
          title: 'Speak With a Partner',
          description: 'Share a brief summary of your inquiry for a confidential response.',
          submitLabel: 'Request Consultation',
          serviceOptions: [
            { value: 'advisory', label: 'Strategy & Advisory' },
            { value: 'compliance', label: 'Compliance & Risk' },
            { value: 'other', label: 'General Inquiry' },
          ],
        },
      },
    ],
  },
  {
    id: 'services-clinic',
    name: 'Local Services / Clinic',
    category: 'Healthcare & Local',
    description:
      'Calm, approachable site template for clinics, wellness practices, training institutes, and regional service providers.',
    themeId: 'corporate-b2b',
    recommendedPaletteId: 'emerald-trust',
    defaultPermissions: ['site:read', 'pages:read', 'pages:write', 'inquiries:read', 'inquiries:manage'],
    sectionPreview: ['Hero', 'Services Grid', 'Why Choose Us', 'Appointment Form'],
    starterSections: [
      {
        templateSlug: 'hero',
        config: { surface: 'light' },
        content: {
          badge: 'TRUSTED CARE & SERVICE',
          headline: 'Dependable Service Designed Around You.',
          description: 'Give visitors clear service information, hours, contact details, and a simple inquiry form.',
          primaryCtaLabel: 'View Services',
          primaryCtaHref: '#services',
          secondaryCtaLabel: 'Book Appointment',
          secondaryCtaHref: '#contact',
          entryCards: [],
          architectureTitle: 'PATIENT & CLIENT CARE',
          architectureTag: 'OPEN',
          layers: [
            { label: '01 / Appointments', icon: 'clipboardList', nodes: ['Inquiry', 'Confirm', 'Visit'] },
            { label: '02 / Follow-up', icon: 'heartPulse', nodes: ['Records', 'Guidance', 'Care'] },
          ],
          footerLabel: 'Attentive Support Every Step of the Way',
        },
      },
      {
        templateSlug: 'feature-grid',
        config: { surface: 'light' },
        content: {
          anchorId: 'services',
          eyebrow: 'Our Services',
          title: 'How We Can Help',
          description: '',
          columns: '3',
          items: [
            { title: 'Consultation', description: 'Thorough initial assessment and guidance.', icon: 'heartPulse' },
            { title: 'Core Service', description: 'Describe your primary appointment or treatment.', icon: 'shieldCheck' },
            { title: 'Follow-Up Care', description: 'Ongoing support and progress check-ins.', icon: 'headphones' },
          ],
        },
      },
      {
        templateSlug: 'contact-form',
        config: { surface: 'light' },
        content: {
          eyebrow: 'Get in Touch',
          title: 'Book an Appointment',
          description: 'Submit your details and preferred timing and our desk will confirm.',
          submitLabel: 'Request Appointment',
          serviceOptions: [
            { value: 'consultation', label: 'General Consultation' },
            { value: 'followup', label: 'Follow-Up Visit' },
            { value: 'other', label: 'Other Inquiry' },
          ],
        },
      },
    ],
  },
  {
    id: 'blank-canvas',
    name: 'Blank Canvas',
    category: 'Custom',
    description:
      'Start completely empty and assemble sections one by one inside the Pages & Sections builder.',
    themeId: 'corporate-b2b',
    recommendedPaletteId: 'warm-copper',
    defaultPermissions: ['site:read', 'site:theme', 'pages:read', 'pages:write', 'pages:publish', 'inquiries:read'],
    sectionPreview: ['Header', 'Add Any Sections You Want', 'Footer'],
    starterSections: [],
  },
];

export function getTemplateById(id: string): SiteTemplateDefinition {
  return SITE_TEMPLATES.find((t) => t.id === id) ?? SITE_TEMPLATES[0];
}

export function getPaletteById(id: string): PalettePreset {
  return PALETTE_PRESETS.find((p) => p.id === id) ?? PALETTE_PRESETS[0];
}
