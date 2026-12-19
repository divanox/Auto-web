import type { SiteSeedPack } from '@autoweb/core';

/**
 * Tenant #1 Seed Pack: SMART MAVEN ORBIT PRIVATE LIMITED.
 * Lives completely outside Auto-web's core packages so the platform stays 100% generic.
 */
export const smartMavenOrbitSeed: SiteSeedPack = {
  site: {
    slug: 'smart-maven-orbit',
    domains: ['smartmavenorbit.com', 'www.smartmavenorbit.com'],
    themeId: 'corporate-b2b',
    brand: {
      legalName: 'SMART MAVEN ORBIT PRIVATE LIMITED',
      shortName: 'SMART MAVEN ORBIT',
      tagline: 'PEOPLE. TECHNOLOGY. DELIVERED.',
      positioning:
        'Delivering structured operational resources and custom enterprise software.',
      logoIconUrl: '/brand/smart-maven-orbit/logo-icon.png',
      logoWordmarkUrl: '/brand/smart-maven-orbit/logo-wordmark.png',
      copyrightNotice: '© SMART MAVEN ORBIT PRIVATE LIMITED. All rights reserved.',
      registrationLabel: 'CIN / GSTIN',
      registrationValue: 'U78100JH2026PTC029475 · 20ABVCS5221J1Z7',
      contactChannels: [
        {
          id: 'email',
          label: 'Business Email',
          value: 'smartmavenorbit@gmail.com',
          href: 'mailto:smartmavenorbit@gmail.com',
          icon: 'mail',
        },
        {
          id: 'phone',
          label: 'Phone Number',
          value: '+91 91892 88499',
          href: 'tel:+919189288499',
          icon: 'phone',
        },
        {
          id: 'address',
          label: 'Registered Office',
          value: 'Chandaghasi, Doranda, Tetri, Namkum, Ranchi, Jharkhand 834010, India',
          icon: 'mapPin',
        },
      ],
    },
    theme: {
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
    navigation: {
      primaryLinks: [
        { label: 'Home', href: '#home' },
        { label: 'About', href: '#about' },
        { label: 'Solutions', href: '#solutions' },
        { label: 'Industries', href: '#industries' },
        { label: 'Contact', href: '#contact' },
      ],
      ctaLabel: "Let's Talk",
      ctaHref: '#contact',
      footerGroups: [
        {
          title: 'Quick Links',
          links: [
            { label: 'Home', href: '#home' },
            { label: 'About', href: '#about' },
            { label: 'Solutions', href: '#solutions' },
            { label: 'Industries', href: '#industries' },
            { label: 'Contact', href: '#contact' },
          ],
        },
        {
          title: 'Resource & Operations',
          links: [
            { label: 'Data Entry & Processing', href: '#solutions' },
            { label: 'Document Digitization', href: '#solutions' },
            { label: 'Back-Office Support', href: '#solutions' },
            { label: 'Dedicated Teams & BPO', href: '#solutions' },
          ],
        },
        {
          title: 'Software & Digital',
          links: [
            { label: 'Web & Mobile Apps', href: '#solutions' },
            { label: 'Enterprise CRM & ERP', href: '#solutions' },
            { label: 'AI & Automation', href: '#solutions' },
            { label: 'Software Maintenance', href: '#solutions' },
          ],
        },
      ],
      legalDocuments: [
        {
          id: 'privacy',
          title: 'Privacy Policy',
          notice: 'Draft placeholder summary pending legal review.',
          sections: [
            {
              heading: 'Contact',
              body: 'For privacy inquiries, reach SMART MAVEN ORBIT PRIVATE LIMITED at smartmavenorbit@gmail.com or +91 91892 88499.',
            },
          ],
        },
        {
          id: 'terms',
          title: 'Terms & Conditions',
          notice: 'Draft placeholder summary pending legal review.',
          sections: [
            {
              heading: 'Agreements',
              body: 'Service scopes, timelines, and confidentiality terms are governed exclusively by signed statements of work.',
            },
          ],
        },
      ],
    },
    seo: {
      title: 'Smart Maven Orbit | Business Operations & Software Solutions',
      titleTemplate: '%s | Smart Maven Orbit',
      description:
        'Smart Maven Orbit provides business operations support, data entry, document digitization, managed resources and custom software, AI and digital solutions.',
      locale: 'en_IN',
    },
  },
  pages: [
    {
      title: 'Home',
      slug: '',
      isHomePage: true,
      order: 0,
      status: 'published',
      seo: {
        title: 'Smart Maven Orbit | Business Operations & Software Solutions',
        description:
          'Smart Maven Orbit provides business operations support, data entry, document digitization, managed resources and custom software, AI and digital solutions.',
      },
      sections: [
        {
          templateSlug: 'hero',
          order: 0,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            badge: 'PEOPLE. TECHNOLOGY. DELIVERED.',
            headline: 'Powering Business Operations. Building Digital Futures.',
            description:
              'Your trusted partner for operational resources, business process support and custom technology solutions. We help organizations work smarter and grow faster.',
            primaryCtaLabel: 'Explore Solutions',
            primaryCtaHref: '#solutions',
            secondaryCtaLabel: 'Talk to Our Team',
            secondaryCtaHref: '#contact',
            entryCards: [
              {
                number: '01',
                title: 'Resource & Operations Solutions',
                description:
                  'Reliable people and operational support for your business processes.',
                href: '#solutions',
                tone: 'light',
              },
              {
                number: '02',
                title: 'Software & Digital Solutions',
                description:
                  'Purpose-built software, AI integrations and digital experiences.',
                href: '#solutions',
                tone: 'dark',
              },
            ],
            architectureTitle: 'UNIFIED DELIVERY ARCHITECTURE',
            architectureTag: 'CORE SYSTEM',
            layers: [
              {
                label: '01 / Operational Layer',
                icon: 'groups',
                nodes: ['Data & Docs', 'Back-Office', 'QA Control'],
              },
              {
                label: '02 / Technology Layer',
                icon: 'codeBlocks',
                nodes: ['Web & Mobile', 'CRM & ERP', 'AI & APIs'],
              },
            ],
            footerLabel: 'Structured Governance & Continuous Support',
          },
        },
        {
          templateSlug: 'split-cards',
          order: 1,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            anchorId: 'about',
            eyebrow: 'About Smart Maven Orbit',
            title: 'One Partner. Two Ways to Move Your Business Forward.',
            description:
              'SMART MAVEN ORBIT PRIVATE LIMITED combines disciplined operational execution with custom software engineering under one accountable partnership.',
            cards: [
              {
                title: 'People & Operations',
                subtitle: 'Trained operational teams & managed execution',
                description:
                  'Skilled personnel and structured process management for data handling, document digitization, records governance, and back-office continuity.',
                icon: 'diversity',
              },
              {
                title: 'Technology & Innovation',
                subtitle: 'Custom software, AI & system integration',
                description:
                  'Practical engineering that turns operational bottlenecks into resilient web applications, enterprise software, automated workflows, and AI-enabled tools.',
                icon: 'memory',
              },
            ],
          },
        },
        {
          templateSlug: 'dual-verticals',
          order: 2,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            anchorId: 'solutions',
            eyebrow: 'Core Solutions',
            title: 'Focused Capabilities Across Operations and Technology',
            description:
              'Engage either practice independently or combine both for end-to-end process and digital transformation.',
            verticals: [
              {
                eyebrow: '01 / RESOURCE & BUSINESS OPERATIONS',
                title: 'Resource & Business Operations',
                description:
                  'Helping organizations manage operational workloads with dependable resources, structured processes and quality-focused execution.',
                icon: 'assignmentTurnedIn',
                tone: 'light',
                chips: [
                  'Data Entry & Bulk Processing',
                  'Document Scanning & Digitization',
                  'Data Conversion & Validation',
                  'Document Indexing & Management',
                  'Back-Office Operations',
                  'Administrative Support',
                  'Data Verification & QA',
                  'Dedicated Operational Teams',
                ],
                ctaLabel: 'Discuss Resource Support',
                ctaHref: '#contact',
              },
              {
                eyebrow: '02 / SOFTWARE & DIGITAL SOLUTIONS',
                title: 'Software & Digital Solutions',
                description:
                  'Designing and developing technology that solves real business problems and enables digital growth.',
                icon: 'terminal',
                tone: 'dark',
                chips: [
                  'Website Development',
                  'Web Application Development',
                  'Mobile Applications',
                  'Custom Business Software',
                  'CRM & ERP Solutions',
                  'AI Chatbots & Integration',
                  'API & Workflow Automation',
                  'Software Maintenance',
                ],
                ctaLabel: 'Discuss Software Scope',
                ctaHref: '#contact',
              },
            ],
          },
        },
        {
          templateSlug: 'feature-grid',
          order: 3,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            anchorId: 'industries',
            eyebrow: 'Industries We Support',
            title: 'Designed for Organizations With Complex Operational Needs',
            description: '',
            columns: '4',
            items: [
              {
                title: 'Education & Institutions',
                description: 'Academic records digitization, student portals, and administrative process support.',
                icon: 'school',
              },
              {
                title: 'Healthcare & Medical Organizations',
                description: 'Structured document indexing, data verification, and custom intake software.',
                icon: 'heartPulse',
              },
              {
                title: 'Government & Public Sector',
                description: 'Large-scale archive digitization, records management, and citizen-facing web platforms.',
                icon: 'landmark',
              },
              {
                title: 'Banking & Financial Services',
                description: 'High-accuracy data validation, back-office processing, and workflow automation.',
                icon: 'creditCard',
              },
              {
                title: 'Retail & Distribution',
                description: 'Catalog data cleansing, ERP integrations, and operational reporting systems.',
                icon: 'store',
              },
              {
                title: 'Logistics & Operations',
                description: 'Dispatch documentation processing, API tracking integrations, and fleet dashboards.',
                icon: 'truck',
              },
              {
                title: 'Startups & Growing Businesses',
                description: 'MVP web and mobile applications paired with scalable back-office support.',
                icon: 'trendingUp',
              },
              {
                title: 'Enterprises & Corporates',
                description: 'Dedicated operational teams, custom CRM/ERP modules, and enterprise AI integrations.',
                icon: 'building',
              },
            ],
          },
        },
        {
          templateSlug: 'feature-grid',
          order: 4,
          isVisible: true,
          config: { surface: 'dark' },
          content: {
            anchorId: 'why-us',
            eyebrow: 'Why Choose Us',
            title: 'Built Around Your Business Requirements.',
            description: '',
            columns: '3',
            items: [
              {
                title: 'Flexible Engagement Models',
                description: 'Choose dedicated operational teams, project-based delivery, or hybrid technology retainers.',
                icon: 'slidersHorizontal',
              },
              {
                title: 'Customized Solutions',
                description: 'Workflows and software architected around your exact data formats, policies, and goals.',
                icon: 'compass',
              },
              {
                title: 'Operational Reliability',
                description: 'Consistent execution backed by clear process documentation and accountable supervision.',
                icon: 'shield',
              },
              {
                title: 'Technology-Driven Approach',
                description: 'Automation, APIs, and practical AI applied where they measurably reduce manual friction.',
                icon: 'cpu',
              },
              {
                title: 'Quality-Focused Execution',
                description: 'Multi-stage verification and structured QA built into every data and software deliverable.',
                icon: 'award',
              },
              {
                title: 'Long-Term Support',
                description: 'Ongoing maintenance, team scaling, and technical assistance as your organization evolves.',
                icon: 'headphones',
              },
            ],
          },
        },
        {
          templateSlug: 'process-steps',
          order: 5,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            eyebrow: 'Our Engagement Process',
            title: 'A Clear Path From Scope to Scale',
            steps: [
              {
                index: '01',
                title: 'Understand Your Requirements',
                description: 'Align on operational volume, technical constraints, timelines, and expected outcomes.',
              },
              {
                index: '02',
                title: 'Define the Right Solution',
                description: 'Structure the team model, system architecture, and quality checkpoints.',
              },
              {
                index: '03',
                title: 'Execute & Deliver',
                description: 'Deploy trained resources or engineering sprints with transparent progress reporting.',
              },
              {
                index: '04',
                title: 'Support & Scale',
                description: 'Maintain system health, refine processes, and expand capacity as demand grows.',
              },
            ],
          },
        },
        {
          templateSlug: 'cta-band',
          order: 6,
          isVisible: true,
          config: { surface: 'dark' },
          content: {
            headline: "Have a Business Challenge? Let's Solve It.",
            description:
              "Whether you need operational support or a custom technology solution, let's discuss how we can help.",
            buttonLabel: 'Start a Conversation',
            buttonHref: '#contact',
          },
        },
        {
          templateSlug: 'contact-form',
          order: 7,
          isVisible: true,
          config: { surface: 'light' },
          content: {
            eyebrow: 'Contact Us',
            title: 'Discuss Your Project',
            description:
              'Share your operational or software requirements and our team will respond with a structured next step.',
            submitLabel: 'Discuss Your Project',
            serviceOptions: [
              { value: 'resource-operations', label: 'Resource & Business Operations' },
              { value: 'software-digital', label: 'Software & Digital Solutions' },
              { value: 'both', label: 'Both Services' },
              { value: 'other', label: 'Other' },
            ],
          },
        },
      ],
    },
  ],
  collections: [
    {
      slug: 'services',
      name: 'Service Catalog',
      description: 'Configurable catalog of offered services across both verticals.',
      fields: [
        { name: 'title', label: 'Service Title', type: 'text', required: true },
        {
          name: 'vertical',
          label: 'Practice Vertical',
          type: 'select',
          required: true,
          options: ['Resource & Operations', 'Software & Digital'],
        },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
        { name: 'featured', label: 'Featured on Home', type: 'boolean', defaultValue: true },
      ],
      items: [
        {
          title: 'Data Entry & Bulk Processing',
          vertical: 'Resource & Operations',
          description: 'High-volume structured data capture with dual-pass verification.',
          featured: true,
        },
        {
          title: 'Document Scanning & Digitization',
          vertical: 'Resource & Operations',
          description: 'Converting physical archives into searchable digital repositories.',
          featured: true,
        },
        {
          title: 'Custom Business Software',
          vertical: 'Software & Digital',
          description: 'Tailored operational software architected around your exact workflows.',
          featured: true,
        },
        {
          title: 'AI Chatbots & Integration',
          vertical: 'Software & Digital',
          description: 'Context-aware assistants and AI embedded directly into existing systems.',
          featured: true,
        },
      ],
    },
  ],
};
