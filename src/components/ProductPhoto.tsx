import { useEffect, useRef, useState } from "react";
import { allPhotoPaths, photoPath, type Product } from "@/data/products";
import { useUploadedPhotos } from "@/lib/photos";

interface ProductPhotoProps {
  product: Product;
  finishId: string;
  /** Chosen option per group; missing groups show their default. */
  choices?: Record<string, string>;
  /** Load other photos up front so a swap crossfades without a gap. */
  preload?: "none" | "finishes" | "all";
  /** First-screen photo: load eagerly at high priority. */
  priority?: boolean;
  /** Flip left to right (L-shape with the chaise on the left). */
  mirror?: boolean;
}

/**
 * Photos stacked in one fixed box: contain, multiply blend, 250ms crossfade. Each
 * combination has its own photo and is never scaled.
 * The fade and the mirror sit on a wrapper and the blend on the <img>: Safari drops a blend
 * that shares an element with a transform. Each wrapper repeats the box colour, so the
 * blend has the same backdrop whether or not the wrapper is fading or mirrored.
 * The parent sets the box size. A missing photo shows the product name, never a broken icon.
 */
export function ProductPhoto({
  product,
  finishId,
  choices,
  preload = "none",
  priority = false,
  mirror = false,
}: ProductPhotoProps) {
  const current = photoPath(product, finishId, choices);
  const others =
    preload === "all"
      ? allPhotoPaths(product)
      : preload === "finishes"
        ? product.finishes.map((f) => photoPath(product, f.id, choices))
        : [];
  const paths = others.includes(current) ? others : [...others, current];
  const uploaded = useUploadedPhotos();
  const [broken, setFailed] = useState<Record<string, boolean>>({});
  // A photo the admin uploaded replaces a missing or broken file.
  const failed: Record<string, boolean> = {};
  for (const path of paths) failed[path] = Boolean(broken[path]) && !uploaded[path];
  const box = useRef<HTMLDivElement>(null);

  // Catch photos that failed before the page became interactive.
  useEffect(() => {
    const found: Record<string, boolean> = {};
    box.current?.querySelectorAll("img").forEach((img) => {
      const path = img.dataset["photo"];
      if (path && img.complete && img.naturalWidth === 0) found[path] = true;
    });
    if (Object.keys(found).length > 0) setFailed((f) => ({ ...f, ...found }));
  }, [product.slug, current, preload]);

  const finishName = product.finishes.find((f) => f.id === finishId)?.name ?? "";

  return (
    <div ref={box} className="relative isolate size-full" style={{ backgroundColor: "inherit" }}>
      {paths.map((path) =>
        failed[path] ? null : (
          <div
            key={path}
            className="absolute inset-0 transition-opacity duration-[250ms]"
            style={{
              backgroundColor: "inherit",
              opacity: path === current ? 1 : 0,
              // The current photo is last in paint order, whatever its place in the list.
              zIndex: path === current ? 1 : 0,
              transform: mirror ? "scaleX(-1)" : undefined,
            }}
          >
          <img
            data-photo={path}
            src={uploaded[path] ?? path}
            alt={path === current ? `${product.name}, ${finishName}` : ""}
            aria-hidden={path === current ? undefined : true}
            width={1024}
            height={1024}
            loading={priority && path === current ? "eager" : "lazy"}
            fetchPriority={priority && path === current ? "high" : "auto"}
            onError={() => setFailed((f) => ({ ...f, [path]: true }))}
            className="block size-full object-contain mix-blend-multiply"
          />
          </div>
        ),
      )}
      {failed[current] ? (
        <div className="absolute inset-0 z-[2] flex items-center justify-center p-2 text-center text-small text-muted">
          {product.name}
        </div>
      ) : null}
    </div>
  );
}
