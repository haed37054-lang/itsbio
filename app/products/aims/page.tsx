import AimsCatalog from "@/components/products/aims/AimsCatalog";
import { AIMS_PRODUCTS } from "@/lib/aims/catalog";
import { paginatedCatalogMetadata } from "@/lib/catalog-category-metadata";

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props) {
  const query = await searchParams;
  return paginatedCatalogMetadata({
    title: "Lab Products", brand: "AIMS", path: "/products/aims",
    description: "Browse AIMS laboratory animal equipment and animal tattoo identification systems.",
    noIndex: Boolean(query.q),
  }, query.page, AIMS_PRODUCTS.length);
}

export default async function AimsPage({ searchParams }: Props) {
  return <AimsCatalog filters={await searchParams} />;
}
