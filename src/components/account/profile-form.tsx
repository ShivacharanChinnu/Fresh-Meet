"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { logout, updateProfile } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { profileInput } from "@/lib/validation";

export function ProfileForm({
  initialName,
  initialEmail,
  phone,
}: {
  initialName: string;
  initialEmail: string;
  phone: string;
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const { run, pending } = useRunAction();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = profileInput.safeParse({ name, email });
    if (!parsed.success) {
      const next: { name?: string; email?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "name" || key === "email") next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    run(() => updateProfile(parsed.data), { success: "Profile updated" });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="Full name" htmlFor="profile-name" required error={errors.name} hint="Used on your orders and by the rider">
        <Input id="profile-name" autoComplete="name" value={name} invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email" htmlFor="profile-email" error={errors.email} hint="Optional. We use it for receipts.">
        <Input id="profile-email" type="email" autoComplete="email" value={email} invalid={Boolean(errors.email)} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Mobile number" htmlFor="profile-phone" hint="Your number for delivery updates. Contact us to change it.">
        <Input id="profile-phone" value={phone} placeholder="Not added yet" readOnly disabled className="bg-stone-50 text-stone-600" />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" pending={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const signOut = async () => {
    setPending(true);
    try {
      await logout();
      router.replace("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  };

  return (
    <Button variant="outline" onClick={signOut} pending={pending} icon={<LogOut className="h-4 w-4" aria-hidden />}>
      Sign out
    </Button>
  );
}
