import { z } from "zod";

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number."),
  email: z.string().trim().email("Enter a valid email address."),
  address: z.string().trim().min(5, "Enter your address."),
  city: z.string().trim().min(2, "Enter your city."),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a 6-digit pincode."),
});

export type CheckoutValues = z.infer<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutValues;

/** Field → first error message, or an empty object when the form is valid. */
export function validateCheckout(values: CheckoutValues): Partial<Record<CheckoutField, string>> {
  const result = checkoutSchema.safeParse(values);
  if (result.success) return {};
  const errors: Partial<Record<CheckoutField, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as CheckoutField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** "PP-" followed by five digits. */
export function newOrderId(): string {
  return `PP-${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
}
