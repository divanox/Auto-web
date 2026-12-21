import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { z } from 'zod';
import { sanitizeSafeUrl } from '@autoweb/core';
import {
  defineSection,
  defineThemePack,
  themeTokensFieldMeta,
  themeTokensSchema,
} from '@autoweb/theme-sdk';
import { ContactFormClient } from './ContactFormClient';
import { ThemeIcon } from './icons';

function Eyebrow({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider ${
        dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
      }`}
    >
      <span className="h-[2px] w-4 rounded-full bg-[var(--aw-accent)]" aria-hidden="true" />
      {text}
    </span>
  );
}

const heroSchema = z.object({
  badge: z.string().trim().optional(),
  headline: z.string().trim().min(4),
  description: z.string().trim().min(10),
  primaryCtaLabel: z.string().trim().min(1),
  primaryCtaHref: z.string().trim().min(1),
  secondaryCtaLabel: z.string().trim().min(1),
  secondaryCtaHref: z.string().trim().min(1),
  entryCards: z.array(
    z.object({
      number: z.string().trim().min(1),
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      href: z.string().trim().min(1),
      tone: z.enum(['light', 'dark']),
    })
  ),
  architectureTitle: z.string().trim().min(1),
  architectureTag: z.string().trim().min(1),
  layers: z.array(
    z.object({
      label: z.string().trim().min(1),
      icon: z.string().trim().min(1),
      nodes: z.array(z.string().trim().min(1)),
    })
  ),
  footerLabel: z.string().trim().min(1),
});

const heroSection = defineSection({
  slug: 'hero',
  label: 'Hero Split Architecture',
  category: 'hero',
  description: 'Split corporate hero with dual entry cards and layered architecture diagram.',
  schema: heroSchema,
  fieldMeta: {
    badge: { hidden: true },
    description: { widget: 'textarea', rows: 3, colSpan: 2 },
    headline: { colSpan: 2 },
  },
  defaultSurface: 'light',
  defaultContent: {
    badge: '',
    headline: 'Your Headline Goes Here',
    description: 'Configure this hero description directly from Studio.',
    primaryCtaLabel: 'Explore Solutions',
    primaryCtaHref: '#solutions',
    secondaryCtaLabel: 'Contact Us',
    secondaryCtaHref: '#contact',
    entryCards: [],
    architectureTitle: 'UNIFIED ARCHITECTURE',
    architectureTag: 'CORE SYSTEM',
    layers: [],
    footerLabel: 'Structured Governance & Support',
  },
  Renderer: ({ content, ctx }) => (
    <section
      id="home"
      className="bg-[var(--aw-surface)] border-b border-[var(--aw-outline)]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col gap-7">
          <div className="flex flex-col gap-5">
            {(ctx.brand.tagline || content.badge) && (
              <span className="self-start inline-flex items-center gap-2 rounded-full border border-[var(--aw-outline)] bg-[var(--aw-surface-low)] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wide text-[var(--aw-on-surface-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--aw-accent)]" />
                {ctx.brand.tagline || content.badge}
              </span>
            )}
            <h1 className="text-4xl lg:text-[54px] lg:leading-[60px] font-bold tracking-tight text-[var(--aw-on-surface)]">
              {content.headline}
            </h1>
            <p className="text-lg leading-7 text-[var(--aw-on-surface-muted)] max-w-prose">
              {content.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <a
              href={sanitizeSafeUrl(content.primaryCtaHref)}
              className="inline-flex items-center gap-2 rounded bg-[var(--aw-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--aw-primary-container)]"
            >
              {content.primaryCtaLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={sanitizeSafeUrl(content.secondaryCtaHref)}
              className="inline-flex items-center gap-2 rounded border border-[var(--aw-outline)] bg-white px-5 py-3 text-sm font-semibold text-[var(--aw-on-surface)] hover:bg-[var(--aw-surface-low)]"
            >
              {content.secondaryCtaLabel}
            </a>
          </div>

          {content.entryCards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {content.entryCards.map((card) => {
                const dark = card.tone === 'dark';
                return (
                  <a
                    key={card.number}
                    href={sanitizeSafeUrl(card.href)}
                    className={`rounded-xl border p-5 flex flex-col gap-2 transition-colors ${
                      dark
                        ? 'bg-[var(--aw-navy-surface)] border-[#434655] text-[#DAE2FD] hover:border-[#B7C4FF]'
                        : 'bg-white border-[var(--aw-outline)] text-[var(--aw-on-surface)] hover:border-[var(--aw-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
                        }`}
                      >
                        {card.number}
                      </span>
                      <ArrowUpRight className="h-4 w-4 opacity-70" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-semibold">{card.title}</h2>
                    <p
                      className={`text-sm ${
                        dark ? 'text-[#C4C5D7]' : 'text-[var(--aw-on-surface-muted)]'
                      }`}
                    >
                      {card.description}
                    </p>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#434655] bg-[var(--aw-navy)] p-6 lg:p-7 flex flex-col gap-5 text-[#DAE2FD]">
            <div className="flex items-center justify-between border-b border-[#434655] pb-4 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <ThemeIcon name="hub" className="h-4 w-4 text-[#B7C4FF]" />
                <span className="font-mono text-xs font-semibold uppercase truncate">
                  {content.architectureTitle}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--aw-accent-soft)] shrink-0">
                {content.architectureTag}
              </span>
            </div>

            {content.layers.map((layer, idx) => (
              <div key={layer.label} className="flex flex-col gap-4">
                {idx > 0 && (
                  <div className="flex justify-center" aria-hidden="true">
                    <div className="h-4 w-px bg-[#434655] relative">
                      <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-full bg-[var(--aw-accent)]" />
                    </div>
                  </div>
                )}
                <div className="rounded-xl border border-[#434655] bg-[#171F33] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#B7C4FF]">
                      {layer.label}
                    </span>
                    <ThemeIcon name={layer.icon} className="h-4 w-4 text-[#C4C5D7]" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {layer.nodes.map((node) => (
                      <div
                        key={node}
                        className="rounded border border-[#434655] bg-[#222A3D] p-2.5 text-center text-xs text-[#DAE2FD]"
                      >
                        {node}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-[#434655] bg-[#060E20] px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <ThemeIcon name="verified" className="h-4 w-4 text-[#B7C4FF]" />
                <span>{content.footerLabel}</span>
              </div>
              <span className="font-mono text-xs font-semibold text-[#B7C4FF]">B2B</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  ),
});

const splitCardsSchema = z.object({
  anchorId: z.string().optional(),
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  description: z.string().trim().min(5),
  cards: z.array(
    z.object({
      title: z.string().trim().min(1),
      subtitle: z.string().optional(),
      description: z.string().trim().min(1),
      icon: z.string().trim().min(1),
    })
  ),
});

const splitCardsSection = defineSection({
  slug: 'split-cards',
  label: 'Split Intro & Pillar Cards',
  category: 'content',
  description: 'Left editorial narrative paired with 2 elevated pillar cards.',
  schema: splitCardsSchema,
  fieldMeta: { description: { widget: 'textarea', colSpan: 2 } },
  defaultSurface: 'light',
  defaultContent: {
    anchorId: 'about',
    eyebrow: 'About Us',
    title: 'One Partner. Two Ways Forward.',
    description: 'Configure your company story in Studio.',
    cards: [],
  },
  Renderer: ({ content, ctx }) => (
    <section
      id={content.anchorId || undefined}
      className={`border-b ${
        ctx.surface === 'dark'
          ? 'bg-[var(--aw-navy)] border-[#434655] text-[#DAE2FD]'
          : 'bg-[var(--aw-surface-low)] border-[var(--aw-outline)] text-[var(--aw-on-surface)]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 flex flex-col gap-3">
          <Eyebrow text={content.eyebrow} dark={ctx.surface === 'dark'} />
          <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight">
            {content.title}
          </h2>
          <p className="text-[15px] leading-6 text-[var(--aw-on-surface-muted)]">
            {content.description}
          </p>
        </div>
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
          {content.cards.map((card) => (
            <article
              key={card.title}
              className="rounded-xl border border-[var(--aw-outline)] bg-white p-6 flex flex-col gap-4 h-full"
            >
              <span className="h-10 w-10 rounded inline-flex items-center justify-center bg-[var(--aw-surface-low)] border border-[var(--aw-outline)] text-[var(--aw-primary)]">
                <ThemeIcon name={card.icon} />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-semibold text-[var(--aw-on-surface)]">
                  {card.title}
                </h3>
                {card.subtitle && (
                  <p className="text-sm text-[var(--aw-primary)]">{card.subtitle}</p>
                )}
              </div>
              <p className="text-[15px] leading-6 text-[var(--aw-on-surface-muted)]">
                {card.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  ),
});

const dualVerticalSchema = z.object({
  anchorId: z.string().optional(),
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  description: z.string().optional(),
  verticals: z.array(
    z.object({
      eyebrow: z.string().trim().min(1),
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      icon: z.string().trim().min(1),
      tone: z.enum(['light', 'dark']),
      chips: z.array(z.string().trim().min(1)),
      ctaLabel: z.string().trim().min(1),
      ctaHref: z.string().trim().min(1),
    })
  ),
});

const dualVerticalSection = defineSection({
  slug: 'dual-verticals',
  label: 'Dual Service Verticals',
  category: 'services',
  description: 'Side-by-side light and dark cards comparing two core practices.',
  schema: dualVerticalSchema,
  fieldMeta: { description: { widget: 'textarea', colSpan: 2 } },
  defaultSurface: 'light',
  defaultContent: {
    anchorId: 'solutions',
    eyebrow: 'Core Solutions',
    title: 'Focused Capabilities',
    description: 'Engage either practice independently or combine both.',
    verticals: [],
  },
  Renderer: ({ content }) => (
    <section
      id={content.anchorId || undefined}
      className="bg-[var(--aw-surface)] border-b border-[var(--aw-outline)]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 flex flex-col gap-12">
        <div className="flex flex-col gap-3 max-w-2xl">
          <Eyebrow text={content.eyebrow} />
          <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight text-[var(--aw-on-surface)]">
            {content.title}
          </h2>
          {content.description && (
            <p className="text-[15px] leading-6 text-[var(--aw-on-surface-muted)]">
              {content.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {content.verticals.map((v) => {
            const dark = v.tone === 'dark';
            return (
              <article
                key={v.title}
                className={`rounded-2xl border p-8 flex flex-col justify-between gap-8 h-full ${
                  dark
                    ? 'bg-[var(--aw-navy-surface)] border-[#434655] text-[#DAE2FD]'
                    : 'bg-white border-[var(--aw-outline)] text-[var(--aw-on-surface)]'
                }`}
              >
                <div className="flex flex-col gap-6">
                  <header className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className={`font-mono text-xs font-semibold uppercase ${
                          dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
                        }`}
                      >
                        {v.eyebrow}
                      </span>
                      <ThemeIcon
                        name={v.icon}
                        className={`h-6 w-6 ${
                          dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
                        }`}
                      />
                    </div>
                    <h3 className="text-2xl font-semibold">{v.title}</h3>
                    <p
                      className={`text-[15px] leading-6 ${
                        dark ? 'text-[#C4C5D7]' : 'text-[var(--aw-on-surface-muted)]'
                      }`}
                    >
                      {v.description}
                    </p>
                  </header>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {v.chips.map((chip) => (
                      <li
                        key={chip}
                        className={`flex items-center gap-2 rounded border px-3.5 py-2.5 text-xs font-medium ${
                          dark
                            ? 'bg-[#171F33] border-[#434655] text-[#DAE2FD]'
                            : 'bg-[var(--aw-surface-low)] border-[var(--aw-outline)] text-[var(--aw-on-surface)]'
                        }`}
                      >
                        <ThemeIcon
                          name="checkCircle"
                          className={`h-4 w-4 ${
                            dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
                          }`}
                        />
                        {chip}
                      </li>
                    ))}
                  </ul>
                </div>

                <footer
                  className={`pt-5 border-t ${
                    dark ? 'border-[#434655]' : 'border-[var(--aw-outline)]'
                  }`}
                >
                  <a
                    href={sanitizeSafeUrl(v.ctaHref)}
                    className={`inline-flex items-center gap-2 text-sm font-semibold ${
                      dark
                        ? 'text-[#B7C4FF] hover:text-white'
                        : 'text-[var(--aw-primary)] hover:text-[var(--aw-primary-container)]'
                    }`}
                  >
                    {v.ctaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  ),
});

const featureGridSchema = z.object({
  anchorId: z.string().optional(),
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  description: z.string().optional(),
  columns: z.enum(['3', '4']),
  items: z.array(
    z.object({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      icon: z.string().trim().min(1),
      badge: z.string().optional(),
    })
  ),
});

const featureGridSection = defineSection({
  slug: 'feature-grid',
  label: 'Feature / Industry / Service Grid',
  category: 'content',
  description: 'Responsive 3 or 4 column card grid driven dynamically by items array.',
  schema: featureGridSchema,
  fieldMeta: { description: { widget: 'textarea', colSpan: 2 } },
  defaultSurface: 'light',
  defaultContent: {
    anchorId: '',
    eyebrow: 'Capabilities',
    title: 'Key Highlights',
    description: '',
    columns: '4',
    items: [],
  },
  Renderer: ({ content, ctx }) => {
    const dark = ctx.surface === 'dark';
    return (
      <section
        id={content.anchorId || undefined}
        className={`border-b ${
          dark
            ? 'bg-[var(--aw-navy)] border-[#434655] text-[#DAE2FD]'
            : 'bg-[var(--aw-surface)] border-[var(--aw-outline)] text-[var(--aw-on-surface)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 flex flex-col gap-12">
          <div className="flex flex-col gap-3 max-w-2xl">
            <Eyebrow text={content.eyebrow} dark={dark} />
            <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight">
              {content.title}
            </h2>
            {content.description && (
              <p
                className={`text-[15px] leading-6 ${
                  dark ? 'text-[#C4C5D7]' : 'text-[var(--aw-on-surface-muted)]'
                }`}
              >
                {content.description}
              </p>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-5 items-stretch ${
              content.columns === '4'
                ? 'sm:grid-cols-2 lg:grid-cols-4'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {content.items.map((item) => (
              <article
                key={item.title}
                className={`rounded-xl border p-6 flex flex-col gap-3 h-full ${
                  dark
                    ? 'bg-[#171F33] border-[#434655]'
                    : 'bg-white border-[var(--aw-outline)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <ThemeIcon
                    name={item.icon}
                    className={`h-6 w-6 ${
                      dark ? 'text-[#B7C4FF]' : 'text-[var(--aw-primary)]'
                    }`}
                  />
                  {item.badge && (
                    <span className="font-mono text-xs font-semibold text-[var(--aw-accent-deep)]">
                      {item.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p
                  className={`text-sm leading-5 ${
                    dark ? 'text-[#C4C5D7]' : 'text-[var(--aw-on-surface-muted)]'
                  }`}
                >
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  },
});

const processStepsSchema = z.object({
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  steps: z.array(
    z.object({
      index: z.string().trim().min(1),
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
    })
  ),
});

const processStepsSection = defineSection({
  slug: 'process-steps',
  label: 'Numbered Process Steps',
  category: 'content',
  description: '4-column numbered execution process row.',
  schema: processStepsSchema,
  defaultSurface: 'light',
  defaultContent: {
    eyebrow: 'Engagement Process',
    title: 'A Clear Path From Scope to Scale',
    steps: [],
  },
  Renderer: ({ content }) => (
    <section className="bg-[var(--aw-surface-low)] border-b border-[var(--aw-outline)]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 flex flex-col gap-12">
        <div className="flex flex-col gap-3 max-w-2xl">
          <Eyebrow text={content.eyebrow} />
          <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight text-[var(--aw-on-surface)]">
            {content.title}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {content.steps.map((step) => (
            <article
              key={step.index}
              className="rounded-xl border border-[var(--aw-outline)] bg-white p-6 flex flex-col gap-3 h-full"
            >
              <span className="font-mono text-xs font-semibold text-[var(--aw-accent-deep)]">
                {step.index}
              </span>
              <h3 className="text-lg font-semibold text-[var(--aw-on-surface)]">
                {step.title}
              </h3>
              <p className="text-sm leading-5 text-[var(--aw-on-surface-muted)]">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  ),
});

const ctaSchema = z.object({
  headline: z.string().trim().min(4),
  description: z.string().trim().min(5),
  buttonLabel: z.string().trim().min(1),
  buttonHref: z.string().trim().min(1),
});

const ctaSection = defineSection({
  slug: 'cta-band',
  label: 'Call to Action Band',
  category: 'conversion',
  description: 'High-contrast conversion banner with primary button.',
  schema: ctaSchema,
  fieldMeta: { description: { widget: 'textarea', colSpan: 2 } },
  defaultSurface: 'dark',
  defaultContent: {
    headline: 'Ready to Get Started?',
    description: 'Share your goals and our team will respond with next steps.',
    buttonLabel: 'Start a Conversation',
    buttonHref: '#contact',
  },
  Renderer: ({ content }) => (
    <section className="bg-[var(--aw-navy)] border-b border-[#434655] text-[#DAE2FD]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex flex-col gap-3 max-w-2xl">
          <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight">
            {content.headline}
          </h2>
          <p className="text-lg text-[#C4C5D7]">{content.description}</p>
        </div>
        <a
          href={sanitizeSafeUrl(content.buttonHref)}
          className="inline-flex items-center gap-2 rounded bg-[var(--aw-primary)] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[var(--aw-primary-container)] shrink-0"
        >
          {content.buttonLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  ),
});

const contactSchema = z.object({
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  description: z.string().trim().min(5),
  submitLabel: z.string().trim().min(1),
  serviceOptions: z.array(
    z.object({
      value: z.string().trim().min(1),
      label: z.string().trim().min(1),
    })
  ),
});

const contactSection = defineSection({
  slug: 'contact-form',
  label: 'Contact & Inquiry Form',
  category: 'conversion',
  description: 'Company details pulled from Site Brand plus validated lead form.',
  schema: contactSchema,
  fieldMeta: { description: { widget: 'textarea', colSpan: 2 } },
  defaultSurface: 'light',
  defaultContent: {
    eyebrow: 'Contact Us',
    title: 'Discuss Your Project',
    description: 'Share your requirements and our team will follow up.',
    submitLabel: 'Send Inquiry',
    serviceOptions: [
      { value: 'general', label: 'General Inquiry' },
      { value: 'other', label: 'Other' },
    ],
  },
  Renderer: ({ content, ctx }) => (
    <section
      id="contact"
      className="bg-[var(--aw-surface-low)] border-b border-[var(--aw-outline)]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 min-w-0 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <Eyebrow text={content.eyebrow} />
            <h2 className="text-3xl lg:text-[36px] lg:leading-[42px] font-semibold tracking-tight text-[var(--aw-on-surface)]">
              {content.title}
            </h2>
            <p className="text-[15px] leading-6 text-[var(--aw-on-surface-muted)]">
              {content.description}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--aw-outline)] bg-white p-6 flex flex-col gap-4 min-w-0 overflow-hidden">
            <span className="font-mono text-xs font-semibold uppercase text-[var(--aw-primary)]">
              Company Details
            </span>
            {ctx.brand.contactChannels.map((ch) => (
              <div key={ch.id} className="flex items-start gap-3 min-w-0">
                <ThemeIcon name={ch.icon} className="h-4 w-4 shrink-0 text-[var(--aw-primary)] mt-1" />
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[var(--aw-on-surface)]">
                    {ch.label}
                  </span>
                  {ch.href ? (
                    <a
                      href={sanitizeSafeUrl(ch.href)}
                      className="text-sm text-[var(--aw-primary)] hover:underline break-all"
                    >
                      {ch.value}
                    </a>
                  ) : (
                    <span className="text-sm text-[var(--aw-on-surface-muted)] break-words">
                      {ch.value}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {ctx.brand.registrationLabel && ctx.brand.registrationValue && (
              <div className="pt-3 border-t border-[var(--aw-outline)] flex flex-col gap-1 text-xs min-w-0">
                <span className="font-semibold text-[var(--aw-on-surface)]">
                  {ctx.brand.registrationLabel}
                </span>
                <span className="font-mono text-[11px] text-[var(--aw-on-surface-muted)] break-words">
                  {ctx.brand.registrationValue}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0">
          <ContactFormClient
            siteSlug={ctx.siteSlug}
            serviceOptions={content.serviceOptions}
            submitLabel={content.submitLabel}
          />
        </div>
      </div>
    </section>
  ),
});

export const corporateB2bTheme = defineThemePack({
  id: 'corporate-b2b',
  name: 'Corporate Dual-Vertical',
  description:
    'Generic, high-contrast enterprise B2B theme supporting light/dark alternating sections, dual service verticals, process timelines, and lead capture.',
  defaultTokens: {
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
  tokenSchema: themeTokensSchema,
  tokenFieldMeta: themeTokensFieldMeta,
  sections: [
    heroSection,
    splitCardsSection,
    dualVerticalSection,
    featureGridSection,
    processStepsSection,
    ctaSection,
    contactSection,
  ],
});

export function getThemeSection(slug: string) {
  return corporateB2bTheme.sections.find((s) => s.slug === slug);
}
