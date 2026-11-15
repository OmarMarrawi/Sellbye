import {
  Armchair,
  Baby,
  Bike,
  Car,
  Dumbbell,
  Flower2,
  Gift,
  Guitar,
  Image as ImageIcon,
  Laptop,
  PawPrint,
  Shirt,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

/** Icon registry keyed by the icon name stored on Category rows. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Laptop,
  Car,
  Bike,
  Armchair,
  Flower2,
  Shirt,
  Guitar,
  Baby,
  Dumbbell,
  PawPrint,
  Gift,
};

export function categoryIcon(name: string): LucideIcon {
  return CATEGORY_ICONS[name] ?? ImageIcon;
}
