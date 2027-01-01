"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Upload, X } from "lucide-react";
import { saveProduct } from "@/actions/admin/catalog";
import { uploadProductImage } from "@/actions/admin/uploads";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { useToast } from "@/components/ui/toast";
import { productInput } from "@/lib/validation";
import { UNIT_META, UNITS, type Unit } from "@/lib/units";
import { ProductImage } from "@/components/shop/product-image";
import { type GroupOption, type ProductFormValues, emptyProductValues } from "@/lib/product-defaults";

export function ProductForm({
  groups,
  id,
  initial,
}: {
  groups: GroupOption[];
  id?: string;
  initial?: ProductFormValues;
}) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending } = useRunAction();
  const [values, setValues] = useState<ProductFormValues>(initial ?? emptyProductValues(groups));
  const [errors, setErrors] = useState<Partial<Record<keyof ProductFormValues, string>>>({});
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const changeUnit = (unit: Unit) => {
    setValues((current) => ({
      ...current,
      unit,
      minQty: String(UNIT_META[unit].defaultMin),
      stepQty: String(UNIT_META[unit].defaultStep),
      maxQty: String(UNIT_META[unit].defaultMax),
    }));
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProductImage(formData);
      if (result.ok) {
        set("imageUrl", result.data.url);
        toast.show("Image uploaded", "success");
      } else {
        toast.show(result.error, "error");
      }
    } catch {
      toast.show("Upload failed. Try a smaller image.", "error");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = productInput.safeParse({
      id,
      name: values.name,
      slug: values.slug || undefined,
      description: values.description || undefined,
      servingHint: values.servingHint || undefined,
      imageUrl: values.imageUrl,
      categoryId: values.categoryId,
      unit: values.unit,
      priceRupees: Number(values.priceRupees),
      minQty: Number(values.minQty),
      stepQty: Number(values.stepQty),
      maxQty: Number(values.maxQty),
      tags: values.tags || undefined,
      isFeatured: values.isFeatured,
      isActive: values.isActive,
      sortOrder: Number(values.sortOrder || 0),
    });
    if (!parsed.success) {
      const next: Partial<Record<keyof ProductFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ProductFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.show("Please fix the highlighted fields.", "error");
      return;
    }
    run(() => saveProduct(parsed.data), {
      success: id ? "Product saved" : "Product created",
      refresh: false,
      onSuccess: (data) => {
        if (!id) router.replace(`/admin/products/${data.id}`);
        else router.refresh();
      },
    });
  };

  const scaled = UNIT_META[values.unit].scaled;
  const unitWord = values.unit === "KG" ? "grams" : values.unit === "LITRE" ? "ml" : "count";

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Product name" htmlFor="p-name" required error={errors.name}>
              <Input id="p-name" value={values.name} invalid={Boolean(errors.name)} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Goat Head (Cleaned)" />
            </Field>
            <Field label="Group" htmlFor="p-group" required error={errors.categoryId} hint="Which cut group this belongs to">
              <Select id="p-group" value={values.categoryId} invalid={Boolean(errors.categoryId)} onChange={(e) => set("categoryId", e.target.value)}>
                {groups.length === 0 && <option value="">Create a group first</option>}
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>{group.label}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Serving hint" htmlFor="p-serving" error={errors.servingHint} hint="Shown under the name, e.g. Serves 3 per kg">
              <Input id="p-serving" value={values.servingHint} onChange={(e) => set("servingHint", e.target.value)} />
            </Field>
            <Field label="Tags" htmlFor="p-tags" hint="Comma separated: bestseller, premium, special, combo">
              <Input id="p-tags" value={values.tags} onChange={(e) => set("tags", e.target.value)} />
            </Field>
          </div>
          <Field label="Description" htmlFor="p-desc" error={errors.description}>
            <Textarea id="p-desc" value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="What makes this cut special, how it is cleaned, who it suits." />
          </Field>
          <Field label="URL slug" htmlFor="p-slug" error={errors.slug} hint="Leave blank to create it from the name">
            <Input id="p-slug" value={values.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} placeholder="goat-head-cleaned" />
          </Field>
        </section>

        <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
          <div>
            <h2 className="text-lg font-bold text-ink">Pricing and quantity</h2>
            <p className="mt-1 text-sm text-stone-600">Prices are in rupees per unit. Quantities are stored in {unitWord}.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Sold by" htmlFor="p-unit" required>
              <Select id="p-unit" value={values.unit} onChange={(e) => changeUnit(e.target.value as Unit)}>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit === "KG" ? "Per kg" : unit === "LITRE" ? "Per litre" : unit === "PIECE" ? "Per piece" : unit === "PACK" ? "Per pack" : "Per dozen"}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={`Price (₹ per ${UNIT_META[values.unit].singular})`} htmlFor="p-price" required error={errors.priceRupees}>
              <Input
                id="p-price"
                type="number"
                inputMode="decimal"
                min={1}
                step={0.5}
                value={values.priceRupees}
                invalid={Boolean(errors.priceRupees)}
                onChange={(e) => set("priceRupees", e.target.value)}
              />
            </Field>
            <Field label="Sort order" htmlFor="p-sort" error={errors.sortOrder} hint="Lower numbers show first">
              <Input id="p-sort" type="number" min={0} value={values.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label={`Minimum (${scaled ? (values.unit === "KG" ? "g" : "ml") : "count"})`} htmlFor="p-min" error={errors.minQty}>
              <Input id="p-min" type="number" min={1} value={values.minQty} invalid={Boolean(errors.minQty)} onChange={(e) => set("minQty", e.target.value)} />
            </Field>
            <Field label="Step" htmlFor="p-step" error={errors.stepQty} hint="Customers add in these steps">
              <Input id="p-step" type="number" min={1} value={values.stepQty} invalid={Boolean(errors.stepQty)} onChange={(e) => set("stepQty", e.target.value)} />
            </Field>
            <Field label="Maximum per order" htmlFor="p-max" error={errors.maxQty}>
              <Input id="p-max" type="number" min={1} value={values.maxQty} invalid={Boolean(errors.maxQty)} onChange={(e) => set("maxQty", e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <Toggle checked={values.isActive} onChange={(value) => set("isActive", value)} label="Show in store" description="Hidden products stay in your records but customers cannot buy them." />
          <Toggle checked={values.isFeatured} onChange={(value) => set("isFeatured", value)} label="Feature on the homepage" description="Shows in bestsellers and today's rates." />
        </section>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
        <section className="space-y-4 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink">Photo</h2>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
            <ProductImage src={values.imageUrl || null} alt={values.name || "Product"} accent="rose" icon="beef" className="absolute inset-0" sizes="340px" />
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              id="p-image"
              onChange={(e) => void upload(e.target.files?.[0])}
            />
            <Button variant="outline" size="sm" pending={uploading} icon={<Upload className="h-4 w-4" aria-hidden />} onClick={() => fileInput.current?.click()}>
              {uploading ? "Uploading" : "Upload photo"}
            </Button>
            {values.imageUrl && (
              <Button variant="ghost" size="sm" icon={<X className="h-4 w-4" aria-hidden />} onClick={() => set("imageUrl", "")}>
                Remove
              </Button>
            )}
          </div>
          <Field label="Or paste an image link" htmlFor="p-image-url" error={errors.imageUrl} hint="JPG, PNG or WebP, up to 3 MB for uploads">
            <Input id="p-image-url" value={values.imageUrl} invalid={Boolean(errors.imageUrl)} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://…" />
          </Field>
          <p className="flex items-center gap-2 text-xs text-stone-500">
            <ImagePlus className="h-3.5 w-3.5" aria-hidden /> Without a photo, the cut shows a branded placeholder.
          </p>
        </section>

        <div className="sticky bottom-24 md:static">
          <Button type="submit" size="lg" block pending={pending}>
            {id ? "Save changes" : "Create product"}
          </Button>
        </div>
      </aside>
    </form>
  );
}
