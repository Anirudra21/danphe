import {
  LayoutDashboard,
  Users,
  Newspaper,
  Puzzle,
  Building2,
  Quote,
  HelpCircle,
  Home,
  Globe2,
  Tags,
  FileDown,
  FileText,
  Search,
  Image as ImageIcon,
  Settings,
  ShieldCheck,
  History,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/rbac";

export interface AdminNavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  /** unique id used by the command palette */
  id: string;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

/**
 * Sidebar + command palette navigation. Items are filtered by permission
 * (rbac.ts). Keep ids stable - the command palette jumps by href.
 */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { id: "overview", title: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: "dashboard:read" },
      { id: "leads", title: "Leads", href: "/admin/leads", icon: Newspaper, permission: "leads:read" },
    ],
  },
  {
    label: "Content",
    items: [
      { id: "modules", title: "Modules", href: "/admin/content/modules", icon: Puzzle, permission: "content:read" },
      { id: "clients", title: "Clients", href: "/admin/content/clients", icon: Building2, permission: "content:read" },
      { id: "testimonials", title: "Testimonials", href: "/admin/content/testimonials", icon: Quote, permission: "content:read" },
      { id: "faqs", title: "FAQs", href: "/admin/content/faqs", icon: HelpCircle, permission: "content:read" },
      { id: "homepage", title: "Homepage", href: "/admin/content/homepage", icon: Home, permission: "content:read" },
      { id: "pages", title: "Pages", href: "/admin/content/pages", icon: FileText, permission: "content:read" },
      { id: "seo", title: "SEO", href: "/admin/content/seo", icon: Search, permission: "content:read" },
      { id: "globe", title: "Globe & Regions", href: "/admin/content/globe", icon: Globe2, permission: "content:read" },
      { id: "pricing", title: "Pricing Plans", href: "/admin/content/pricing", icon: Tags, permission: "content:read" },
      { id: "downloads", title: "Downloads", href: "/admin/content/downloads", icon: FileDown, permission: "content:read" },
    ],
  },
  {
    label: "Assets",
    items: [
      { id: "media", title: "Media Library", href: "/admin/media", icon: ImageIcon, permission: "media:read" },
    ],
  },
  {
    label: "Administration",
    items: [
      { id: "settings", title: "Site Settings", href: "/admin/settings", icon: Settings, permission: "settings:read" },
      { id: "users", title: "Users & Roles", href: "/admin/users", icon: ShieldCheck, permission: "users:read" },
      { id: "audit", title: "Audit Log", href: "/admin/audit-log", icon: History, permission: "audit:read" },
    ],
  },
];

export const ADMIN_NAV_FLAT: AdminNavItem[] = ADMIN_NAV.flatMap((g) => g.items);
