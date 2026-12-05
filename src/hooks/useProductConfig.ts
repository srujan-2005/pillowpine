import { getRouteApi } from "@tanstack/react-router";
import { useMemo } from "react";

import type { Product } from "@/data/products";
import { useCatalogue } from "@/lib/catalogue";
import {
  deriveConfig,
  selectionFromSearch,
  selectionToSearch,
  type Selection,
} from "@/lib/config";

const route = getRouteApi("/product/$slug");

/**
 * The single source of configuration state on the product page. The URL holds the
 * selection; photo path, mirror, dimensions, drawing flags and price are all
 * derived from it here, so the visual and the price cannot disagree.
 */
export function useProductConfig(product: Product) {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { categories } = useCatalogue();

  const config = useMemo(
    () => deriveConfig(product, selectionFromSearch(product, search), categories),
    [product, search, categories],
  );

  const update = (patch: Partial<Selection>) => {
    void navigate({
      to: ".",
      search: selectionToSearch(product, { ...config.selection, ...patch }),
      replace: true,
      resetScroll: false,
    });
  };

  return {
    ...config,
    setFinish: (finish: string) => update({ finish }),
    setChoice: (groupId: string, choiceId: string) =>
      update({ choices: { ...config.selection.choices, [groupId]: choiceId } }),
  };
}
