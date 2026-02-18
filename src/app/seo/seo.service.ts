import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../environments/environment';

export interface RouteSeoData {
  title?: string;
  description?: string;
  keywords?: string;
  robots?: string;
  ogType?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private readonly siteName = environment.siteName;
  private readonly siteUrl = environment.siteUrl;
  private readonly defaultTitle = 'Mimio Recruit | Candidate Application Portal';
  private readonly defaultDescription =
    'Submit your candidate profile to Mimio Recruit with resume, skills, and experience details.';
  private readonly defaultKeywords =
    'mimio recruit, candidate application, tech recruitment, software hiring';
  private readonly schemaScriptId = 'mimio-recruit-seo-schema';

  constructor(
    private readonly titleService: Title,
    private readonly metaService: Meta,
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {}

  applySeo(routeSeo: RouteSeoData = {}, rawUrl = '/'): void {
    const path = this.normalizePath(rawUrl);
    const canonicalUrl = this.toAbsoluteUrl(path);
    const title = routeSeo.title ?? this.defaultTitle;
    const description = routeSeo.description ?? this.defaultDescription;
    const keywords = routeSeo.keywords ?? this.defaultKeywords;
    const robots = routeSeo.robots ?? 'index,follow';
    const ogType = routeSeo.ogType ?? 'website';
    const imageUrl = this.toAbsoluteUrl('/e.png');

    this.titleService.setTitle(title);

    this.metaService.updateTag({ name: 'description', content: description });
    this.metaService.updateTag({ name: 'keywords', content: keywords });
    this.metaService.updateTag({ name: 'robots', content: robots });

    this.metaService.updateTag({ property: 'og:title', content: title });
    this.metaService.updateTag({ property: 'og:description', content: description });
    this.metaService.updateTag({ property: 'og:type', content: ogType });
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });
    this.metaService.updateTag({ property: 'og:site_name', content: this.siteName });
    this.metaService.updateTag({ property: 'og:image', content: imageUrl });

    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.updateTag({ name: 'twitter:title', content: title });
    this.metaService.updateTag({ name: 'twitter:description', content: description });
    this.metaService.updateTag({ name: 'twitter:image', content: imageUrl });

    this.upsertCanonical(canonicalUrl);
    this.upsertStructuredData(canonicalUrl, title, description);
  }

  private normalizePath(rawUrl: string): string {
    const withoutQuery = (rawUrl || '/').split('?')[0].split('#')[0].trim();
    if (!withoutQuery) {
      return '/';
    }
    return withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  }

  private toAbsoluteUrl(path: string): string {
    return new URL(path, this.getBaseUrl()).toString();
  }

  private getBaseUrl(): string {
    if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
      return `${window.location.origin}/`;
    }
    return `${this.siteUrl}/`;
  }

  private upsertCanonical(href: string): void {
    let canonical = this.document.head.querySelector(
      'link[rel="canonical"]'
    ) as HTMLLinkElement | null;

    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      this.document.head.appendChild(canonical);
    }

    canonical.setAttribute('href', href);
  }

  private upsertStructuredData(canonicalUrl: string, pageTitle: string, description: string): void {
    const existing = this.document.getElementById(this.schemaScriptId);
    if (existing) {
      existing.remove();
    }

    const payload = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${this.siteUrl}/#organization`,
          name: this.siteName,
          url: this.siteUrl,
          logo: this.toAbsoluteUrl('/m-favicon.svg')
        },
        {
          '@type': 'WebSite',
          '@id': `${this.siteUrl}/#website`,
          url: this.siteUrl,
          name: this.siteName,
          publisher: { '@id': `${this.siteUrl}/#organization` }
        },
        {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: pageTitle,
          description,
          isPartOf: { '@id': `${this.siteUrl}/#website` }
        }
      ]
    };

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.id = this.schemaScriptId;
    script.text = JSON.stringify(payload);
    this.document.head.appendChild(script);
  }
}
