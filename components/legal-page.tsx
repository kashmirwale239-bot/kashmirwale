import type { Metadata } from 'next';
import { siteConfig } from '@/lib/site-config';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';

interface LegalPageProps {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
}

interface LegalContent {
  metadata: Metadata;
  Page: () => React.ReactElement;
}

export function createLegalPage(meta: Metadata, content: Omit<LegalPageProps, 'updated'> & { updated: string }): LegalContent {
  function Page() {
    return (
      <SiteChrome>
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
            {content.title}
          </h1>
          <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">
            Last updated: {content.updated}
          </p>
          <p className="mt-6 leading-relaxed text-foreground/85">{content.intro}</p>
          <div className="mt-10 space-y-8">
            {content.sections.map((section) => (
              <div key={section.heading}>
                <h2 className="font-serif-display text-2xl font-semibold text-primary">
                  {section.heading}
                </h2>
                {section.body.map((paragraph, i) => (
                  <p key={i} className="mt-3 text-sm leading-relaxed text-foreground/80 sm:text-base">
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-12 rounded-2xl border bg-muted/40 p-5 text-sm leading-relaxed text-muted-foreground">
            This is template policy content provided as a starting point — please review it and adapt
            it to your actual business practices before relying on it, and have it checked by a
            professional where required. Questions? Write to {siteConfig.email} or message us on
            WhatsApp.
          </p>
        </section>
        <SiteFooter />
      </SiteChrome>
    );
  }
  return { metadata: meta, Page };
}
