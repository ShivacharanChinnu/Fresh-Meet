"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-black tracking-tight text-ink">Something went wrong</h1>
      <p className="mt-2 text-stone-600">Your cart is safe. Please try again in a moment.</p>
      <Button className="mt-6" size="lg" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
