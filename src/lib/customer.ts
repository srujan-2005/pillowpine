// The demo customer's profile and saved addresses, kept in this browser.
import { createLocalStore } from "@/lib/localStore";

export interface Address {
  id: string;
  name: string;
  phone: string;
  line: string;
  area: string;
  city: string;
  pincode: string;
}

export type AddressFields = Omit<Address, "id">;

export interface CustomerProfile {
  name: string;
  email: string;
  phone: string;
  addresses: Address[];
  defaultAddressId: string | null;
}

export const SEED_CUSTOMER: CustomerProfile = {
  name: "Arjun Rao",
  email: "customer@pillowandpine.demo",
  phone: "98450 12345",
  addresses: [
    {
      id: "addr-1",
      name: "Arjun Rao",
      phone: "98450 12345",
      line: "24, 12th Main Road",
      area: "Indiranagar",
      city: "Bengaluru",
      pincode: "560038",
    },
  ],
  defaultAddressId: "addr-1",
};

export const customerStore = createLocalStore<CustomerProfile>("pp-customer-v1", SEED_CUSTOMER);

export function defaultAddress(c: CustomerProfile): Address | undefined {
  return c.addresses.find((a) => a.id === c.defaultAddressId) ?? c.addresses[0];
}

/** The first address added becomes the default. */
export function addAddress(c: CustomerProfile, id: string, fields: AddressFields): CustomerProfile {
  return {
    ...c,
    addresses: [...c.addresses, { id, ...fields }],
    defaultAddressId: c.defaultAddressId ?? id,
  };
}

export function updateAddress(c: CustomerProfile, id: string, fields: AddressFields): CustomerProfile {
  return { ...c, addresses: c.addresses.map((a) => (a.id === id ? { id, ...fields } : a)) };
}

/** Removing the default address makes the first remaining one the default. */
export function removeAddress(c: CustomerProfile, id: string): CustomerProfile {
  const addresses = c.addresses.filter((a) => a.id !== id);
  const defaultAddressId =
    c.defaultAddressId === id ? (addresses[0]?.id ?? null) : c.defaultAddressId;
  return { ...c, addresses, defaultAddressId };
}

export function setDefaultAddress(c: CustomerProfile, id: string): CustomerProfile {
  return c.addresses.some((a) => a.id === id) ? { ...c, defaultAddressId: id } : c;
}

/** Field → error for the address form; empty when valid. */
export function validateAddress(f: AddressFields): Partial<Record<keyof AddressFields, string>> {
  const errors: Partial<Record<keyof AddressFields, string>> = {};
  if (f.name.trim().length < 2) errors.name = "Enter a name.";
  if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, ""))) errors.phone = "Enter a 10-digit mobile number.";
  if (f.line.trim().length < 3) errors.line = "Enter the address line.";
  if (f.area.trim().length < 2) errors.area = "Enter the area.";
  if (f.city.trim().length < 2) errors.city = "Enter the city.";
  if (!/^\d{6}$/.test(f.pincode.trim())) errors.pincode = "Enter a 6-digit pincode.";
  return errors;
}
