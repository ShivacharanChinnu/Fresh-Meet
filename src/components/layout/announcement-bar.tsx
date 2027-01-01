import { Megaphone } from "lucide-react";

export function AnnouncementBar({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="bg-gradient-to-r from-brand-900 via-brand-700 to-brand-800 px-4 py-2 text-center text-xs font-semibold tracking-wide text-white">
      <p className="flex items-center justify-center gap-2">
        <Megaphone className="h-3.5 w-3.5 shrink-0 text-amber-200" aria-hidden />
        <span>{message}</span>
      </p>
    </div>
  );
}
