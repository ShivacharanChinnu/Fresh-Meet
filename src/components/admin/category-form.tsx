"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCategory } from "@/actions/admin/catalog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { categoryInput } from "@/lib/validation";

export type CategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  parentId: string;
  icon: string;
  accent: string;
  sortOrder: string;
  isActive: boolean;
  isComingSoon: boolean;
};

export function CategoryForm({
  id,
  initial,
  species,
}: {
  id?: string;
  initial: CategoryFormValues;
  species: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [values, setValues] = useState<CategoryFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof CategoryFormValues, string>>>({});
  const isGroup = values.parentId !== "";

  const set = <K extends keyof CategoryFormValues>(key: K, value: CategoryFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = categoryInput.safeParse({
      id,
      name: values.name,
      slug: values.slug || undefined,
      description: values.description || undefined,
      icon: values.icon || undefined,
      accent: values.accent || undefined,
      parentId: values.parentId || null,
      isActive: values.isActive,
      isComingSoon: isGroup ? false : values.isComingSoon,
      sortOrder: Number(values.sortOrder || 0),
    });
    if (!parsed.success) {
      const next: Partial<Record<keyof CategoryFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CategoryFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    run(() => saveCategory(parsed.data), {
      success: id ? "Category saved" : "Category created",
      refresh: false,
      onSuccess: () => {
        router.push("/admin/categories");
        router.refresh();
      },
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" htmlFor="c-name" required error={errors.name}>
          <Input id="c-name" value={values.name} invalid={Boolean(errors.name)} onChange={(e) => set("name", e.target.value)} placeholder={isGroup ? "e.g. Head & Brain" : "e.g. Goat"} />
        </Field>
        <Field label="Belongs to" htmlFor="c-parent" error={errors.parentId} hint="Pick an animal to make this a group inside it">
          <Select id="c-parent" value={values.parentId} onChange={(e) => set("parentId", e.target.value)}>
            <option value="">Top-level animal (e.g. Goat)</option>
            {species.map((item) => (
              <option key={item.id} value={item.id}>
                Group inside {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="URL slug" htmlFor="c-slug" error={errors.slug} hint="Leave blank to generate from the name">
          <Input id="c-slug" value={values.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} placeholder="goat-head" />
        </Field>
        <Field label="Sort order" htmlFor="c-sort" error={errors.sortOrder} hint="Lower numbers appear first">
          <Input id="c-sort" type="number" min={0} value={values.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
        </Field>
      </div>

      {!isGroup && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Icon" htmlFor="c-icon" error={errors.icon}>
            <Select id="c-icon" value={values.icon} onChange={(e) => set("icon", e.target.value)}>
              <option value="">Default</option>
              <option value="beef">Meat</option>
              <option value="drumstick">Chicken</option>
              <option value="milk">Milk</option>
              <option value="egg">Egg</option>
              <option value="leaf">Leaf</option>
              <option value="chef-hat">Chef</option>
            </Select>
          </Field>
          <Field label="Colour" htmlFor="c-accent" error={errors.accent}>
            <Select id="c-accent" value={values.accent} onChange={(e) => set("accent", e.target.value)}>
              <option value="">Default (red)</option>
              <option value="amber">Amber</option>
              <option value="rose">Rose</option>
              <option value="orange">Orange</option>
              <option value="sky">Sky</option>
              <option value="emerald">Emerald</option>
              <option value="stone">Stone</option>
            </Select>
          </Field>
        </div>
      )}

      <Field label="Description" htmlFor="c-desc" error={errors.description}>
        <Textarea id="c-desc" value={values.description} onChange={(e) => set("description", e.target.value)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Toggle checked={values.isActive} onChange={(value) => set("isActive", value)} label="Visible in store" description="Turn off to hide this category and everything under it." />
        {!isGroup && (
          <Toggle checked={values.isComingSoon} onChange={(value) => set("isComingSoon", value)} label="Coming soon" description="Shows a teaser tile without letting customers order yet." />
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-stone-100 pt-5">
        <Button variant="ghost" type="button" onClick={() => router.push("/admin/categories")}>
          Cancel
        </Button>
        <Button type="submit" pending={pending}>
          {id ? "Save changes" : "Create category"}
        </Button>
      </div>
    </form>
  );
}
