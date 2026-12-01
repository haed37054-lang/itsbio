import AffinityCatalog, { type AffinityFilters } from "@/components/products/affinity/AffinityCatalog";
import { AFFINITY_PRODUCTS } from "@/lib/affinityimmuno/catalog";
import { paginatedCatalogMetadata } from "@/lib/catalog-category-metadata";

type Props = { searchParams: Promise<AffinityFilters> };

export async function generateMetadata({ searchParams }: Props) {
  const filters = await searchParams;
  return paginatedCatalogMetadata({
    title: "Product Catalog", brand: "AffinityImmuno", path: "/products/affinity",
    description: "Browse AffinityImmuno ELISA kits and research antibodies by target, clone, application and catalog number.",
    noIndex: Boolean(filters.q || filters.host || filters.application || filters.clonality),
  }, filters.page, AFFINITY_PRODUCTS.length);
}

export default async function AffinityPage({ searchParams }: Props) {
  return <AffinityCatalog filters={await searchParams} />;
}
