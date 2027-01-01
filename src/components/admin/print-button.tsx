"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button variant="outline" size="md" onClick={() => window.print()} icon={<Printer className="h-4 w-4" aria-hidden />}>
      Print
    </Button>
  );
}
