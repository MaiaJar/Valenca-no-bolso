/** Project-wide settings. Change here, not inside components. */
export const SITE_NAME = 'Valença no Bolso';

/** Public repository: used for the "found an error?" link (GitHub issue form). */
export const REPO_URL = 'https://github.com/MaiaJar/valenca-no-bolso';

/** Visit counter (ADR 0007). Enabled only when the code is set at build time. */
export const GOATCOUNTER_CODE: string | undefined = import.meta.env.PUBLIC_GOATCOUNTER_CODE || undefined;

/** Link to the prefilled correction form for a page. */
export function reportErrorUrl(pageTitle: string, pageUrl: string): string {
  const params = new URLSearchParams({
    template: 'correcao.yml',
    title: `[Correção] ${pageTitle}`,
    page: pageUrl,
  });
  return `${REPO_URL}/issues/new?${params}`;
}

/** Photo id (data/photos.json) shown at the top of the home page. Without it, a solid dark band is shown. */
export const HOME_PHOTO = 'valenca-vista-geral';
