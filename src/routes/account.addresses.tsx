import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/Button";
import { ConfirmLink, Field, INPUT, TEXT_LINK } from "@/components/Form";
import {
  addAddress,
  customerStore,
  removeAddress,
  setDefaultAddress,
  updateAddress,
  validateAddress,
  type Address,
  type AddressFields,
} from "@/lib/customer";
import { privateHead } from "@/lib/head";

export const Route = createFileRoute("/account/addresses")({
  head: () => privateHead("Addresses", "Your saved delivery addresses."),
  component: AddressesPage,
});

const FIELDS: { id: keyof AddressFields; label: string; autoComplete: string; wide?: boolean }[] = [
  { id: "name", label: "Name", autoComplete: "name" },
  { id: "phone", label: "Phone", autoComplete: "tel" },
  { id: "line", label: "Address line", autoComplete: "address-line1", wide: true },
  { id: "area", label: "Area", autoComplete: "address-line2" },
  { id: "city", label: "City", autoComplete: "address-level2" },
  { id: "pincode", label: "Pincode", autoComplete: "postal-code" },
];

const EMPTY: AddressFields = { name: "", phone: "", line: "", area: "", city: "Bengaluru", pincode: "" };

function AddressForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: AddressFields;
  onSave: (fields: AddressFields) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateAddress(values) : {};

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(validateAddress(values)).length > 0) return;
    onSave({
      name: values.name.trim(),
      phone: values.phone.trim(),
      line: values.line.trim(),
      area: values.area.trim(),
      city: values.city.trim(),
      pincode: values.pincode.trim(),
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-box border border-line p-6 max-md:p-4">
      <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
        {FIELDS.map((f) => (
          <Field key={f.id} label={f.label} error={errors[f.id]} className={f.wide ? "md:col-span-2" : ""}>
            <input
              name={f.id}
              autoComplete={f.autoComplete}
              type={f.id === "phone" ? "tel" : "text"}
              inputMode={f.id === "phone" || f.id === "pincode" ? "numeric" : undefined}
              value={values[f.id]}
              onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
              className={INPUT}
            />
          </Field>
        ))}
      </div>
      <div className="mt-6 flex gap-3">
        <Button type="submit">Save address</Button>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function fieldsOf(a: Address): AddressFields {
  return { name: a.name, phone: a.phone, line: a.line, area: a.area, city: a.city, pincode: a.pincode };
}

function AddressesPage() {
  const profile = customerStore.use();
  // "new", an address id being edited, or null when no form is open.
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <div className="max-w-[720px]">
      <h1 className="text-h2">Addresses</h1>
      <div className="mt-8 space-y-4">
        {profile.addresses.length === 0 ? <p className="text-muted">No saved addresses.</p> : null}
        {profile.addresses.map((a) =>
          editing === a.id ? (
            <AddressForm
              key={a.id}
              initial={fieldsOf(a)}
              onCancel={() => setEditing(null)}
              onSave={(fields) => {
                customerStore.update((c) => updateAddress(c, a.id, fields));
                setEditing(null);
              }}
            />
          ) : (
            <div key={a.id} className="rounded-box border border-line p-6 max-md:p-4" data-testid="address">
              <div className="flex items-start justify-between gap-6">
                <div className="text-small leading-relaxed">
                  <div className="text-[16px] font-medium">{a.name}</div>
                  <div>{a.line}</div>
                  <div>{a.area}</div>
                  <div>
                    {a.city} {a.pincode}
                  </div>
                  <div className="text-muted">{a.phone}</div>
                </div>
                {profile.defaultAddressId === a.id ? (
                  <span className="text-label rounded-btn border border-line px-2 py-0.5 text-muted">
                    Default
                  </span>
                ) : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                <button type="button" className={TEXT_LINK} onClick={() => setEditing(a.id)}>
                  Edit
                </button>
                <ConfirmLink
                  label="Remove"
                  question="Remove this address?"
                  onConfirm={() => customerStore.update((c) => removeAddress(c, a.id))}
                />
                {profile.defaultAddressId === a.id ? null : (
                  <button
                    type="button"
                    className={TEXT_LINK}
                    onClick={() => customerStore.update((c) => setDefaultAddress(c, a.id))}
                  >
                    Set as default
                  </button>
                )}
              </div>
            </div>
          ),
        )}
        {editing === "new" ? (
          <AddressForm
            initial={{ ...EMPTY, name: profile.name, phone: profile.phone }}
            onCancel={() => setEditing(null)}
            onSave={(fields) => {
              customerStore.update((c) => addAddress(c, `addr-${Date.now().toString(36)}`, fields));
              setEditing(null);
            }}
          />
        ) : (
          <Button variant="outline" onClick={() => setEditing("new")}>
            Add address
          </Button>
        )}
      </div>
    </div>
  );
}
