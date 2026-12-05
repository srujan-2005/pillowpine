import { createFileRoute } from "@tanstack/react-router";

import { ProductForm } from "@/components/admin/ProductForm";
import { privateHead } from "@/lib/head";

export const Route = createFileRoute("/admin/products/new")({
  head: () => privateHead("Add product", "Add a product to the store."),
  component: NewProductPage,
});

function NewProductPage() {
  return (
    <div>
      <h1 className="text-h2 mb-8">Add product</h1>
      <ProductForm />
    </div>
  );
}
