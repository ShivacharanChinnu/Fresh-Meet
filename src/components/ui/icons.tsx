import { Beef, ChefHat, Drumstick, Egg, Leaf, Milk, type LucideIcon } from "lucide-react";

// Lookup table for category icons. Components index it directly, which keeps icon selection
// out of render-time function calls.
export const SPECIES_ICONS: Record<string, LucideIcon> = {
  beef: Beef,
  drumstick: Drumstick,
  egg: Egg,
  milk: Milk,
  leaf: Leaf,
  "chef-hat": ChefHat,
};

export const DEFAULT_SPECIES_ICON: LucideIcon = Beef;
