import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/Button";
import { Field, INPUT } from "@/components/Form";
import { customerStore } from "@/lib/customer";
import { privateHead } from "@/lib/head";

export const Route = createFileRoute("/account/")({
  head: () => privateHead("Profile", "Your Pillow & Pine profile."),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = customerStore.use();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    customerStore.update((c) => ({ ...c, name: name.trim(), phone: phone.trim() }));
    setSaved(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-[480px]">
      <h1 className="text-h2">Profile</h1>
      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={INPUT} />
        </Field>
        <Field label="Email">
          <input type="email" value={profile.email} readOnly autoComplete="email" className={INPUT} />
        </Field>
        <Field label="Phone">
          <input
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            className={INPUT}
          />
        </Field>
        <Button type="submit">{saved ? "Saved" : "Save changes"}</Button>
      </form>
    </div>
  );
}
