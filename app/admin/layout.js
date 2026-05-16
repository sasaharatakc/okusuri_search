import { AdminWorkspace } from "@/app/_components/admin-ui.jsx";
import { CatalogShell } from "@/app/_components/catalog-ui.jsx";
import { getCategoriesIndex } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminLayout({ children }) {
  const { categories } = await getCategoriesIndex();

  return (
    <CatalogShell categories={categories}>
      <AdminWorkspace>{children}</AdminWorkspace>
    </CatalogShell>
  );
}
