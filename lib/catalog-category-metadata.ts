import type { Metadata } from "next";

type CategoryMetadata = {
  title: string;
  brand: string;
  path: string;
  description?: string;
  noIndex?: boolean;
};

/** One canonical URL per browsable category; search results remain followable. */
export function catalogCategoryMetadata({ title, brand, path, description, noIndex = false }: CategoryMetadata): Metadata {
  const heading = `${title} | ${brand}`;
  const summary = description?.trim() || `Explore ${title} from ${brand}, including product information and specifications at ITSBio.`;
  return {
    title: heading,
    description: summary,
    alternates: { canonical: path },
    openGraph: { title: heading, description: summary, url: path },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

export function catalogPagination(pageValue: string | undefined, total: number) {
  const pageSize = 24;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number(pageValue);
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, pageCount) : 1;
  return { page, pageCount, pageSize };
}

export function paginatedCatalogMetadata(info: CategoryMetadata, pageValue: string | undefined, total: number): Metadata {
  const { page } = catalogPagination(pageValue, total);
  if (info.noIndex || page === 1) return catalogCategoryMetadata(info);
  return catalogCategoryMetadata({ ...info, title: `${info.title} · Page ${page}`, path: `${info.path}?page=${page}` });
}
