import { ProductPhoto } from "@/components/ProductPhoto";
import type { DerivedConfig } from "@/lib/config";

/** Main product photo: the exact photo of the chosen combination, crossfaded, mirrored for a left chaise. */
export function ProductVisual({ config }: { config: DerivedConfig }) {
  const { product, selection, mirror } = config;
  return (
    <div className="aspect-square w-full overflow-hidden rounded-box border border-line bg-paper p-[6%]">
      <ProductPhoto
        product={product}
        finishId={selection.finish}
        choices={selection.choices}
        preload="all"
        priority
        mirror={mirror}
      />
    </div>
  );
}
