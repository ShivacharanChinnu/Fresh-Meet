"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { setDeliveryPincodeFromLocation } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/hooks/use-action";
import { LOCATION_PROBLEM_MESSAGES, readCurrentPosition } from "@/lib/browser-location";

export type LocationFound = { pincode: string; serviceable: boolean; etaMinutes: number | null };

// Reads the phone's position and turns it into a pincode. Typing the pincode always remains available.
export function UseLocationButton({ onFound, className }: { onFound: (found: LocationFound) => void; className?: string }) {
  const [locating, setLocating] = useState(false);
  const { run, pending } = useRunAction();
  const toast = useToast();

  const locate = async () => {
    setLocating(true);
    const position = await readCurrentPosition();
    setLocating(false);
    if (!position.ok) {
      toast.show(LOCATION_PROBLEM_MESSAGES[position.problem], "error");
      return;
    }
    const { lat, lng } = position;
    run(() => setDeliveryPincodeFromLocation({ lat, lng }), {
      onSuccess: (data) => onFound({ pincode: data.pincode, serviceable: data.serviceable, etaMinutes: data.etaMinutes }),
    });
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      block
      pending={locating || pending}
      onClick={locate}
      icon={<LocateFixed className="h-5 w-5" aria-hidden />}
      className={className}
    >
      {locating ? "Finding you..." : "Use my current location"}
    </Button>
  );
}
