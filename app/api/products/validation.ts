/** Shared server-side validation for product create/update payloads. */

/** Column selection for product reads (kept here so route.ts exports stay valid). */
export const PRODUCT_SELECT = [
  "id",
  "seller_id",
  "category_id",
  "title",
  "description",
  "price_kobo",
  "unit",
  "stock",
  "image_url",
  "location",
  "is_active",
  "created_at",
  "seller:as_profiles!as_products_seller_id_fkey(full_name, location, business_name)",
  "category:as_categories!as_products_category_id_fkey(name, slug)",
].join(",");

const UUID_RE = /^[0-9a-f-]{36}$/i;
const URL_RE = /^https?:\/\/.{1,2000}$/i;

/**
 * Validate a product payload. For PATCH pass partial=true (only provided
 * fields are validated). Returns a clean field object safe to send to Supabase.
 */
export function validateProductInput(body: Record<string, unknown>, partial = false) {
  const out: Record<string, unknown> = {};

  if (!partial || body.title !== undefined) {
    const title = String(body.title ?? "").trim();
    if (title.length < 2 || title.length > 120)
      throw new Error("Title must be 2–120 characters");
    out.title = title;
  }
  if (body.description !== undefined) {
    const description = String(body.description ?? "").trim();
    if (description.length > 4000) throw new Error("Description is too long");
    out.description = description || null;
  }
  if (!partial || body.price_kobo !== undefined) {
    const price = Number(body.price_kobo);
    if (!Number.isInteger(price) || price < 0 || price > 100_000_000_000)
      throw new Error("price_kobo must be a non-negative integer number of kobo");
    out.price_kobo = price;
  }
  if (body.unit !== undefined) {
    const unit = String(body.unit ?? "").trim().slice(0, 40);
    if (!unit) throw new Error("Unit is required");
    out.unit = unit;
  }
  if (body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000)
      throw new Error("Stock must be a non-negative integer");
    out.stock = stock;
  }
  if (body.location !== undefined) {
    const location = String(body.location ?? "").trim();
    if (location.length > 120) throw new Error("Location is too long");
    out.location = location || null;
  }
  if (body.image_url !== undefined) {
    const imageUrl = String(body.image_url ?? "").trim();
    if (imageUrl && !URL_RE.test(imageUrl))
      throw new Error("image_url must be a valid http(s) URL");
    out.image_url = imageUrl || null;
  }
  if (body.category_id !== undefined) {
    const categoryId = body.category_id ? String(body.category_id).trim() : "";
    if (categoryId && !UUID_RE.test(categoryId))
      throw new Error("category_id must be a valid id");
    out.category_id = categoryId || null;
  }
  if (body.is_active !== undefined) {
    out.is_active = Boolean(body.is_active);
  }
  return out;
}
