"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { signOut } from "next-auth/react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  KeyRound,
  LayoutDashboard,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { ADMIN_NAV, ADMIN_NAV_FLAT } from "@/lib/admin-nav";
import { can, ROLE_LABELS, type Role } from "@/lib/rbac";
import { adminFetch } from "@/lib/client-api";

export interface ShellUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustResetPassword: boolean;
}

interface Notifications {
  unread: { demos: number; contacts: number; subscribers: number };
  recent: { id: string; title: string; status: string; createdAt: string }[];
  audit: { id: string; title: string; createdAt: string }[];
}

const THEME_KEY = "admin-theme";

export function AdminShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notifications | null>(null);

  // Theme: restore from localStorage, apply to the shell element. Adjusting
  // state during render (the documented pattern) avoids cascading effects.
  const [themeRead, setThemeRead] = useState(false);
  if (!themeRead) {
    setThemeRead(true);
    if (typeof window !== "undefined") {
      const initial = localStorage.getItem(THEME_KEY) === "dark";
      setDark(initial);
    }
  }
  useEffect(() => {
    document.getElementById("admin-shell")?.classList.toggle("dark", dark);
  }, [dark]);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      return next;
    });
  }, []);

  // Persist sidebar state (same render-phase restore pattern).
  const [sidebarRead, setSidebarRead] = useState(false);
  if (!sidebarRead) {
    setSidebarRead(true);
    if (typeof window !== "undefined" && localStorage.getItem("admin-sidebar") === "collapsed") {
      setCollapsed(true);
    }
  }
  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      localStorage.setItem("admin-sidebar", !prev ? "collapsed" : "expanded");
      return !prev;
    });
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + K opens the command palette.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close the mobile drawer on navigation (adjust state during render).
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setMobileOpen(false);
  }

  // Notifications: load once + on route change (light polling).
  useEffect(() => {
    let cancelled = false;
    adminFetch<Notifications>("/api/admin/notifications")
      .then((n) => !cancelled && setNotifications(n))
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const allowedNav = useMemo(
    () =>
      ADMIN_NAV.map((group) => ({
        ...group,
        items: group.items.filter((item) => can(user.role, item.permission)),
      })).filter((group) => group.items.length > 0),
    [user.role]
  );

  const unreadCount = notifications
    ? notifications.unread.demos + notifications.unread.contacts
    : 0;

  const breadcrumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean); // ["admin", "content", "modules"]
    const crumbs: { label: string; href: string }[] = [{ label: "Admin", href: "/admin" }];
    let acc = "/admin";
    for (const seg of segments.slice(1)) {
      acc = `${acc}/${seg}`;
      const nav = ADMIN_NAV_FLAT.find((n) => n.href === acc);
      crumbs.push({ label: nav?.title ?? seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), href: acc });
    }
    return crumbs;
  }, [pathname]);

  const navList = (onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="flex h-full flex-col gap-1 px-2 py-3">
      {allowedNav.map((group) => (
        <div key={group.label} className="mb-1">
          {!collapsed ? (
            <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
              {group.label}
            </p>
          ) : (
            <div className="mx-3 my-2 border-t border-sidebar-border" />
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.title : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-sidebar-primary/90 font-medium text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    {!collapsed ? <span className="truncate">{item.title}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto px-2 pb-4 pt-4">
        <Link
          href="/"
          target="_blank"
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          {!collapsed ? "View public site" : null}
        </Link>
      </div>
    </nav>
  );

  return (
    <div id="admin-shell" className="admin-shell">
      {/* Skip link for keyboard users */}
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] lg:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className={`flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4 ${collapsed ? "justify-center px-2" : ""}`}>
          <Image src="/images/brand/logo.png" alt="Danphe Health" width={30} height={30} className="rounded-lg" priority />
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">Danphe Health</p>
              <p className="text-[10px] text-sidebar-foreground/60">Admin Console</p>
            </div>
          ) : null}
        </div>
        <div className="flex-1 overflow-y-auto">{navList()}</div>
        <button
          type="button"
          onClick={toggleCollapsed}
          className="flex items-center justify-center gap-2 border-t border-sidebar-border py-2.5 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" aria-hidden /> : <ChevronsLeft className="h-4 w-4" aria-hidden />}
          {!collapsed ? "Collapse" : null}
        </button>
      </aside>

      <div className={`flex min-h-screen flex-col transition-[padding] lg:pl-[240px] ${collapsed ? "lg:pl-16" : "lg:pl-60"}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-card/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/60 sm:px-6">
          {/* Mobile drawer */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu className="h-5 w-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-sidebar-border bg-sidebar p-0">
              <SheetTitle className="sr-only">Admin navigation</SheetTitle>
              <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
                <Image src="/images/brand/logo.png" alt="" width={30} height={30} className="rounded-lg" />
                <p className="text-sm font-semibold text-white">Danphe Health</p>
              </div>
              {navList()}
            </SheetContent>
          </Sheet>

          <Breadcrumb aria-label="Breadcrumb" className="hidden md:block">
            <BreadcrumbList>
              {breadcrumbs.map((c, i) => (
                <span key={c.href} className="flex items-center gap-1.5">
                  {i > 0 ? <BreadcrumbSeparator /> : null}
                  <BreadcrumbItem>
                    {i === breadcrumbs.length - 1 ? (
                      <BreadcrumbPage className="max-w-[220px] truncate text-sm font-medium">{c.label}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={c.href} className="text-sm text-muted-foreground">
                          {c.label}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </span>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <p className="truncate text-sm font-medium md:hidden">{breadcrumbs[breadcrumbs.length - 1]?.label}</p>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {/* Global search / command palette trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground sm:flex"
              aria-label="Open command palette (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" aria-hidden />
              Search...
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
            </button>
            <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setPaletteOpen(true)} aria-label="Search">
              <Search className="h-4 w-4" aria-hidden />
            </Button>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Notifications (${unreadCount} unread)`}>
                  <div className="relative">
                    <Bell className="h-4 w-4" aria-hidden />
                    {unreadCount > 0 ? (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    ) : null}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  Notifications
                  {notifications ? (
                    <Badge variant="secondary" className="font-normal">
                      {notifications.unread.demos} demo / {notifications.unread.contacts} contact
                    </Badge>
                  ) : null}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(notifications?.recent ?? []).map((r) => (
                  <DropdownMenuItem key={r.id} asChild>
                    <Link href="/admin/leads" className="flex flex-col items-start gap-0.5">
                      <span className="text-xs font-medium text-foreground">{r.title}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(r.createdAt).toLocaleString()} - {r.status}
                      </span>
                    </Link>
                  </DropdownMenuItem>
                ))}
                {notifications && notifications.recent.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs text-muted-foreground">No recent leads</p>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/audit-log" className="text-xs text-muted-foreground">
                    View audit trail
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Theme toggle */}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
              {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </Button>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-accent"
                  aria-label="Account menu"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[140px] truncate text-xs font-medium">{user.name}</span>
                    <span className="block text-[10px] text-muted-foreground">{ROLE_LABELS[user.role]}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col">
                  <span className="text-sm font-medium">{user.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/profile">
                    <User className="mr-2 h-4 w-4" aria-hidden /> Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/admin/profile">
                    <KeyRound className="mr-2 h-4 w-4" aria-hidden /> Change password
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    void signOut({ callbackUrl: "/admin/login" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {user.mustResetPassword ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200 sm:px-6">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            <span className="font-medium">Password change required.</span>
            <span className="text-amber-800 dark:text-amber-300">Please set a new password before continuing.</span>
            <Button asChild size="sm" variant="outline" className="ml-auto h-7">
              <Link href="/admin/profile">Change now</Link>
            </Button>
          </div>
        ) : null}

        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Command palette */}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        role={user.role}
        onToggleTheme={toggleTheme}
        onSignOut={() => void signOut({ callbackUrl: "/admin/login" })}
        onNavigate={(href) => {
          router.push(href);
          setPaletteOpen(false);
        }}
      />
    </div>
  );
}

function CommandPalette({
  open,
  onOpenChange,
  role,
  onToggleTheme,
  onSignOut,
  onNavigate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  role: Role;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onNavigate: (href: string) => void;
}) {
  const items = ADMIN_NAV_FLAT.filter((i) => can(role, i.permission));
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Command palette" description="Jump to a section or run an action">
      <CommandInput placeholder="Type a command or search sections..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Jump to">
          {items.map((item) => (
            <CommandItem
              key={item.id}
              value={`${item.title} ${item.href}`}
              onSelect={() => onNavigate(item.href)}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" aria-hidden />
              {item.title}
              <span className="ml-auto text-xs text-muted-foreground">{item.href}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Actions">
          <CommandItem
            value="toggle dark light theme"
            onSelect={() => {
              onToggleTheme();
              onOpenChange(false);
            }}
          >
            <Moon className="mr-2 h-4 w-4" aria-hidden />
            Toggle dark / light mode
          </CommandItem>
          <CommandItem
            value="sign out logout"
            onSelect={() => {
              onSignOut();
              onOpenChange(false);
            }}
          >
            <LogOut className="mr-2 h-4 w-4" aria-hidden />
            Sign out
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
