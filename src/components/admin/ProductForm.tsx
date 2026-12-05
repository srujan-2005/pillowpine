import { useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/Button";
import { TableScroll } from "@/components/TableScroll";
import { ConfirmLink, Field, INPUT, TEXT_LINK } from "@/components/Form";
import { Swatch } from "@/components/Swatch";
import { photoSlots, type CategoryId, type Product } from "@/data/products";
import { catalogueStore, hasPhoto, useCatalogue, withoutProduct, withProduct } from "@/lib/catalogue";
import { photos, UPLOADS_UNAVAILABLE, usePhotoStorageAvailable, useUploadedPhotos } from "@/lib/photos";
import {
  emptyDraft,
  fromDraft,
  NEW_TYPE,
  slugify,
  toDraft,
  validateDraft,
  type ChoiceDraft,
  type FinishDraft,
  type OptionDraft,
  type ProductDraft,
} from "@/lib/productForm";
import { cn } from "@/lib/utils";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="text-h3">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const HEAD = "text-label pb-2 text-left font-medium";
const REMOVE = cn(TEXT_LINK, "whitespace-nowrap");

function replaceAt<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

/** One form for adding and editing a product. Photos upload straight into this browser. */
export function ProductForm({ original }: { original?: Product }) {
  const catalogue = useCatalogue();
  const uploaded = useUploadedPhotos();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<ProductDraft>(() =>
    original ? toDraft(original) : emptyDraft("sofas", "3-seater"),
  );
  // The slug follows the name until the admin types a slug of their own.
  const [slugTouched, setSlugTouched] = useState(Boolean(original));
  const [errors, setErrors] = useState<string[]>([]);
  const storageAvailable = usePhotoStorageAvailable();
  const [uploadError, setUploadError] = useState("");

  const set = (patch: Partial<ProductDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setFinish = (i: number, patch: Partial<FinishDraft>) =>
    set({ finishes: replaceAt(draft.finishes, i, patch) });
  const setOption = (i: number, patch: Partial<OptionDraft>) =>
    set({ options: replaceAt(draft.options, i, patch) });
  const setChoice = (oi: number, ci: number, patch: Partial<ChoiceDraft>) => {
    const option = draft.options[oi];
    if (option) setOption(oi, { choices: replaceAt(option.choices, ci, patch) });
  };

  const types = catalogue.getCategory(draft.category)?.types ?? [];
  const { product, newType } = fromDraft(draft, original);

  // Slots exist once the slug and every finish and choice id are filled in.
  const idsReady =
    product.slug !== "" &&
    product.finishes.length > 0 &&
    product.finishes.every((f) => f.id !== "") &&
    product.options.every((g) => g.choices.length > 0 && g.choices.every((c) => c.id !== ""));
  const slots = idsReady ? photoSlots(product) : [];
  const missing = slots.filter((s) => !hasPhoto(s.path, uploaded));
  const canActivate = idsReady && missing.length === 0;

  const upload = async (path: string, file: File | undefined) => {
    if (!file) return;
    setUploadError("");
    try {
      await photos.put(path, file);
    } catch {
      setUploadError(photos.isAvailable() ? "This photo could not be stored in the browser." : UPLOADS_UNAVAILABLE);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const taken = catalogue.all.map((p) => p.slug).filter((s) => s !== original?.slug);
    const found = validateDraft(draft, taken);
    if (draft.status === "active" && !canActivate)
      found.push("Add a photo to every slot before setting this product Active, or save it as Hidden.");
    setErrors(found);
    if (found.length > 0) return;
    catalogueStore.update((o) => withProduct(o, product, original?.slug, newType));
    void navigate({ to: "/admin/products" });
  };

  const onDelete = () => {
    if (!original) return;
    void photos.remove(photoSlots(original).map((s) => s.path));
    catalogueStore.update((o) => withoutProduct(o, original.slug));
    void navigate({ to: "/admin/products" });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-[960px]">
      <Section title="Basics">
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(e) =>
                set(
                  slugTouched
                    ? { name: e.target.value }
                    : { name: e.target.value, slug: slugify(e.target.value) },
                )
              }
              className={INPUT}
            />
          </Field>
          <Field label="Slug">
            <input
              value={draft.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set({ slug: e.target.value });
              }}
              className={INPUT}
            />
          </Field>
          <Field label="Category">
            <select
              value={draft.category}
              onChange={(e) => {
                const category = e.target.value as CategoryId;
                set({ category, typeId: catalogue.getCategory(category)?.types[0]?.id ?? NEW_TYPE });
              }}
              className={INPUT}
            >
              {catalogue.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select value={draft.typeId} onChange={(e) => set({ typeId: e.target.value })} className={INPUT}>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                <option value={NEW_TYPE}>Add new type…</option>
              </select>
            </Field>
            {draft.typeId === NEW_TYPE ? (
              <Field label="New type name">
                <input value={draft.newType} onChange={(e) => set({ newType: e.target.value })} className={INPUT} />
              </Field>
            ) : null}
          </div>
          <Field label="Short description" className="md:col-span-2">
            <textarea
              value={draft.shortDescription}
              onChange={(e) => set({ shortDescription: e.target.value })}
              rows={2}
              className={cn(INPUT, "h-auto py-2")}
            />
          </Field>
          <Field label="Materials & care (one per line)" className="md:col-span-2">
            <textarea
              value={draft.care}
              onChange={(e) => set({ care: e.target.value })}
              rows={4}
              className={cn(INPUT, "h-auto py-2")}
            />
          </Field>
          <Field label="Base price (₹)">
            <input
              inputMode="numeric"
              value={draft.basePrice}
              onChange={(e) => set({ basePrice: e.target.value })}
              className={INPUT}
            />
          </Field>
        </div>
      </Section>

      <Section title="Dimensions">
        <div className="grid max-w-[480px] grid-cols-3 gap-6">
          <Field label="W (cm)">
            <input inputMode="numeric" value={draft.w} onChange={(e) => set({ w: e.target.value })} className={INPUT} />
          </Field>
          <Field label="D (cm)">
            <input inputMode="numeric" value={draft.d} onChange={(e) => set({ d: e.target.value })} className={INPUT} />
          </Field>
          <Field label="H (cm)">
            <input inputMode="numeric" value={draft.h} onChange={(e) => set({ h: e.target.value })} className={INPUT} />
          </Field>
        </div>
      </Section>

      <Section title="Finishes">
        <TableScroll minWidth={760}>
        <table className="w-full border-separate border-spacing-x-0 border-spacing-y-2">
          <thead>
            <tr>
              <th className={HEAD} />
              <th className={HEAD}>Id</th>
              <th className={HEAD}>Label</th>
              <th className={HEAD}>Swatch colour 1</th>
              <th className={HEAD}>Swatch colour 2</th>
              <th className={HEAD}>Price delta (₹)</th>
              <th className={HEAD} />
            </tr>
          </thead>
          <tbody>
            {draft.finishes.map((f, i) => (
              <tr key={i} data-testid="finish-row">
                <td className="pr-3">
                  <Swatch colours={[f.colour1, ...(f.colour2 ? [f.colour2] : [])]} size={24} />
                </td>
                <td className="pr-3">
                  <input
                    aria-label={`Finish ${i + 1} id`}
                    value={f.id}
                    onChange={(e) => setFinish(i, { id: e.target.value })}
                    className={INPUT}
                  />
                </td>
                <td className="pr-3">
                  <input
                    aria-label={`Finish ${i + 1} label`}
                    value={f.label}
                    onChange={(e) => setFinish(i, { label: e.target.value })}
                    className={INPUT}
                  />
                </td>
                <td className="pr-3">
                  <input
                    aria-label={`Finish ${i + 1} swatch colour 1`}
                    value={f.colour1}
                    placeholder="#CFC3AE"
                    onChange={(e) => setFinish(i, { colour1: e.target.value })}
                    className={INPUT}
                  />
                </td>
                <td className="pr-3">
                  <input
                    aria-label={`Finish ${i + 1} swatch colour 2`}
                    value={f.colour2}
                    placeholder="Optional"
                    onChange={(e) => setFinish(i, { colour2: e.target.value })}
                    className={INPUT}
                  />
                </td>
                <td className="pr-3">
                  <input
                    aria-label={`Finish ${i + 1} price delta`}
                    inputMode="numeric"
                    value={f.delta}
                    onChange={(e) => setFinish(i, { delta: e.target.value })}
                    className={INPUT}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className={REMOVE}
                    onClick={() => set({ finishes: draft.finishes.filter((_, j) => j !== i) })}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
        <Button
          variant="outline"
          className="mt-4 h-10!"
          onClick={() =>
            set({ finishes: [...draft.finishes, { id: "", label: "", colour1: "#CFC3AE", colour2: "", delta: "0" }] })
          }
        >
          Add finish
        </Button>
      </Section>

      <Section title="Second option (optional)">
        <div className="space-y-8">
          {draft.options.map((o, oi) => (
            <div key={oi} data-testid="option-block">
              <div className="flex items-end gap-6">
                <Field label="Option name" className="w-full max-w-[320px]">
                  <input
                    value={o.label}
                    placeholder="Legs"
                    onChange={(e) => setOption(oi, { label: e.target.value })}
                    className={INPUT}
                  />
                </Field>
                <button
                  type="button"
                  className={cn(REMOVE, "mb-2")}
                  onClick={() => set({ options: draft.options.filter((_, j) => j !== oi) })}
                >
                  Remove option
                </button>
              </div>
              <TableScroll minWidth={520} className="mt-4">
              <table className="w-full max-w-[720px] border-separate border-spacing-x-0 border-spacing-y-2">
                <thead>
                  <tr>
                    <th className={HEAD}>Id</th>
                    <th className={HEAD}>Label</th>
                    <th className={HEAD}>Price delta (₹)</th>
                    <th className={HEAD} />
                  </tr>
                </thead>
                <tbody>
                  {o.choices.map((c, ci) => (
                    <tr key={ci} data-testid="choice-row">
                      <td className="pr-3">
                        <input
                          aria-label={`Choice ${ci + 1} id`}
                          value={c.id}
                          onChange={(e) => setChoice(oi, ci, { id: e.target.value })}
                          className={INPUT}
                        />
                      </td>
                      <td className="pr-3">
                        <input
                          aria-label={`Choice ${ci + 1} label`}
                          value={c.label}
                          onChange={(e) => setChoice(oi, ci, { label: e.target.value })}
                          className={INPUT}
                        />
                      </td>
                      <td className="pr-3">
                        <input
                          aria-label={`Choice ${ci + 1} price delta`}
                          inputMode="numeric"
                          value={c.delta}
                          onChange={(e) => setChoice(oi, ci, { delta: e.target.value })}
                          className={INPUT}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className={REMOVE}
                          onClick={() => setOption(oi, { choices: o.choices.filter((_, j) => j !== ci) })}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </TableScroll>
              <Button
                variant="outline"
                className="mt-2 h-10!"
                onClick={() => setOption(oi, { choices: [...o.choices, { id: "", label: "", delta: "0" }] })}
              >
                Add choice
              </Button>
            </div>
          ))}
          {draft.options.length === 0 ? (
            <Button
              variant="outline"
              className="h-10!"
              onClick={() =>
                set({
                  options: [
                    { id: "", label: "", choices: [{ id: "", label: "", delta: "0" }, { id: "", label: "", delta: "0" }] },
                  ],
                })
              }
            >
              Add option
            </Button>
          ) : null}
        </div>
      </Section>

      <Section title="Photos">
        {slots.length === 0 ? (
          <p className="text-small text-muted">
            Fill in the slug and every finish and choice id to see the photo slots.
          </p>
        ) : (
          <>
            <p className="text-small text-muted">
              One photo for every combination: {slots.length} {slots.length === 1 ? "slot" : "slots"},{" "}
              {missing.length} missing.
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {slots.map((slot) => {
                const own = uploaded[slot.path];
                const has = hasPhoto(slot.path, uploaded);
                return (
                  <li key={slot.path} className="rounded-box border border-line p-3" data-testid="photo-slot">
                    <div className="isolate flex aspect-square items-center justify-center rounded-btn bg-paper">
                      {has ? (
                        <img
                          src={own ?? slot.path}
                          alt={slot.label}
                          width={1024}
                          height={1024}
                          loading="lazy"
                          className="size-full object-contain mix-blend-multiply"
                        />
                      ) : (
                        <span className="text-small font-medium text-error">Photo missing</span>
                      )}
                    </div>
                    <div className="mt-3 text-small font-medium">{slot.label}</div>
                    <div className="text-[12px] text-muted">
                      {own ? "Uploaded image" : has ? "Existing file" : "No photo yet"}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <label className={TEXT_LINK}>
                        {has ? "Replace image" : "Upload image"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          aria-label={`Upload image for ${slot.label}`}
                          onChange={(e) => {
                            void upload(slot.path, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {own ? (
                        <button type="button" className={TEXT_LINK} onClick={() => void photos.remove([slot.path])}>
                          Remove upload
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            {!storageAvailable ? (
              <p className="mt-3 text-small text-error" data-testid="uploads-unavailable">
                {UPLOADS_UNAVAILABLE}
              </p>
            ) : uploadError ? (
              <p className="mt-3 text-small text-error">{uploadError}</p>
            ) : null}
          </>
        )}
      </Section>

      <Section title="Status">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          {(["active", "hidden"] as const).map((status) => {
            const selected = draft.status === status;
            const blocked = status === "active" && !canActivate;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={selected}
                disabled={blocked && !selected}
                onClick={() => set({ status })}
                className={cn(
                  "cursor-pointer rounded-btn border px-4 py-2 text-small transition-colors duration-150 disabled:cursor-not-allowed disabled:text-muted",
                  selected ? "border-pine bg-tile text-pine" : "border-line hover:border-pine disabled:hover:border-line",
                )}
              >
                {status === "active" ? "Active" : "Hidden"}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-small text-muted">
          {canActivate
            ? "Hidden products disappear from the store."
            : "A product can be Active only when every photo slot has a photo."}
        </p>
      </Section>

      <div className="border-t border-line pt-8">
        {errors.length > 0 ? (
          <ul className="mb-6 space-y-1 text-small text-error" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button type="submit">Save product</Button>
          <Button variant="outline" onClick={() => void navigate({ to: "/admin/products" })}>
            Cancel
          </Button>
          {original ? (
            <ConfirmLink
              label="Delete product"
              question={`Delete ${original.name}? This can't be undone.`}
              onConfirm={onDelete}
              tone="error"
            />
          ) : null}
        </div>
      </div>
    </form>
  );
}
