import { createFileRoute, Link } from "@tanstack/react-router";

import { ProductForm } from "@/components/admin/ProductForm";
import { TEXT_LINK } from "@/components/Form";
import { useCatalogue } from "@/lib/catalogue";
import { privateHead } from "@/lib/head";

export const Route = createFileRoute("/admin/products/$slug")({
  head: () => privateHead("Edit product", "Edit a product of the store."),
  component: EditProductPage,
});

function EditProductPage() {
  const { slug } = Route.useParams();
  const product = useCatalogue().getProduct(slug);

  if (!product) {
    return (
      <div>
        <h1 className="text-h2">Product not found</h1>
        <Link to="/admin/products" className={`mt-6 inline-block ${TEXT_LINK}`}>
          Products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-h2 mb-8">Edit {product.name}</h1>
      {/* Remount per product so the form never carries another product's values. */}
      <ProductForm key={product.slug} original={product} />
    </div>
  );
}
