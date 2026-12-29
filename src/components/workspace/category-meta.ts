import {
  BriefcaseBusiness,
  CircleDollarSign,
  Compass,
  Dumbbell,
  GraduationCap,
  Heart,
  Palette,
  Target,
  Users,
} from "lucide-react";
import type { Category } from "@/lib/workspace-types";

// Muted, earthy tints that harmonize with both dark ink-and-gold and light paper-and-bronze themes.
export const CATEGORY_ITEMS: { name: Category; icon: typeof Target; tint: string }[] = [
  { name: "Financial", icon: CircleDollarSign, tint: "text-[#6b9a81]" },
  { name: "Academic", icon: GraduationCap, tint: "text-[#6b8fa8]" },
  { name: "Career", icon: BriefcaseBusiness, tint: "text-[#8e82ad]" },
  { name: "Personal", icon: Compass, tint: "text-[#b69862]" },
  { name: "Health", icon: Dumbbell, tint: "text-[#b27470]" },
  { name: "Relationships", icon: Users, tint: "text-[#b07e8c]" },
  { name: "Creative", icon: Palette, tint: "text-[#bc8a63]" },
  { name: "Spiritual", icon: Heart, tint: "text-[#7d84a6]" },
];
