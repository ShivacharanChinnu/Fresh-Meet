import Image from "next/image";
import { clsx } from "clsx";
import { accentOf } from "@/lib/accent";
import { DEFAULT_SPECIES_ICON, SPECIES_ICONS } from "@/components/ui/icons";

// Shows a real photo when there is one. Otherwise a clean coloured tile with a simple icon,
// so a cut without a photo never shows a misleading picture.
export function ProductImage({
  src,
  alt,
  accent,
  icon,
  className,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  src: string | null;
  alt: string;
  accent?: string | null;
  icon?: string | null;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const style = accentOf(accent);
  const Icon = (icon && SPECIES_ICONS[icon]) || DEFAULT_SPECIES_ICON;
  const positioned = Boolean(className && /\babsolute\b/.test(className));

  return (
    <div className={clsx("overflow-hidden bg-gradient-to-br", !positioned && "relative", style.gradient, className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <Icon className="h-1/3 w-1/3 text-white/85 drop-shadow-lg transition duration-500 group-hover:scale-110" aria-hidden />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" aria-hidden />
    </div>
  );
}
