import {
  LayoutDashboard,
  Search,
  Library,
  FolderHeart,
  Sparkles,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

// MVP 내비게이션 (설계 §1). Set Builder 등은 Phase 2.
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/digging", label: "Digging", icon: Search },
  { href: "/library", label: "Library", icon: Library },
  { href: "/collection", label: "Collection", icon: FolderHeart },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];
