"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { setDeliveryPincodeFromLocation } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/hooks/use-action";

export type LocationFound = { pincode: string; serviceable: boolean; etaMinutes: number | null };

// Reads the phone's position and turns it into a pincode. Typing the pincode always remains available.
export function UseLocationButton({ onFound, className }: { onFound: (found: LocationFound) => void; className?: string }) {
  const [locating, setLocating] = useState(false);
  const { run, pending } = useRunAction();
  const toast = useToast();

  const locate = () => {
    if (!navigator.geolocation) {
      toast.show("This phone cannot share its location. Please type your pincode.", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        run(() => setDeliveryPincodeFromLocation({ lat: coords.latitude, lng: coords.longitude }), {
          onSuccess: (data) => onFound({ pincode: data.pincode, serviceable: data.serviceable, etaMinutes: data.etaMinutes }),
        });
      },
      (error) => {
        setLocating(false);
        toast.show(
          error.code === error.PERMISSION_DENIED
            ? "Location is turned off. Allow it in your phone settings, or type your pincode."
            : "We could not find your location. Please type your pincode.",
          "error",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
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
