

'use client';

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useEffect } from "react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarTrigger,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from "@/components/ui/sidebar";
import {
  LogOut,
  LayoutDashboard,
  ClipboardEdit,
  Book,
  ShieldAlert,
  UserPlus,
  FileClock,
} from "lucide-react";
import type { AppSettings, User, Role } from "@/lib/types";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const getNavItems = (lang: 'id' | 'en') => [
  { id: 'dashboard', href: "/management-dashboard", icon: LayoutDashboard, label: "Dasbor", exact: true },
  { id: 'incidents', href: "/management-dashboard/incidents", icon: ShieldAlert, label: "Insiden & Pelanggaran" },
  { id: 'recruitment-stats', href: "/management-dashboard/recruitment-stats", icon: UserPlus, label: "Statistik Rekrutmen" },
  { id: 'work-log', href: "/management-dashboard/work-log", icon: Book, label: "Catatan Kerja" },
  { id: 'team-review', href: "/management-dashboard/team-review", icon: ClipboardEdit, label: "Penilaian Tim" },
  { id: 'activity-log', href: "/management-dashboard/activity-log", icon: FileClock, label: "Log Aktivitas" },
];

const BottomNavItem = ({ href, icon: Icon, label, isActive }: { href: string; icon: React.ElementType; label: string; isActive: boolean }) => (
  <Link href={href} className={cn(
    "flex flex-col items-center justify-center gap-1 w-full h-full p-2 transition-colors duration-200",
    isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
  )}>
    <Icon className="h-6 w-6" />
    <span className="text-xs font-medium text-center">{label}</span>
  </Link>
);


export default function ManagementClientLayout({
  children,
  settings,
  user,
  role,
}: {
  children: React.ReactNode;
  settings: AppSettings;
  user: User;
  role: Role | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const lang = settings.language || 'id';
  
  const navItems = useMemo(() => getNavItems(lang), [lang]);

  const getActiveLabel = () => {
    for (const item of navItems) {
        if (item.href && (item.exact ? pathname === item.href : pathname.startsWith(item.href))) {
            return item.label;
        }
    }
    return 'Portal Manajemen';
  }

  const handleLogout = async () => {
      await logout('admin');
      router.push('/');
      router.refresh();
  }

  const activeLabel = getActiveLabel();
  const logoutLabel = lang === 'id' ? 'Keluar' : 'Log Out';

  return (
    <SidebarProvider>
      {/* --- Desktop Sidebar --- */}
      <Sidebar>
        <SidebarHeader>
          <Link href="/management-dashboard" className="flex items-center gap-2">
            <Avatar className="h-8 w-8 rounded-md">
                {settings.logo && <AvatarImage src={settings.logo} alt={settings.appName} />}
                <AvatarFallback className="rounded-md bg-primary text-primary-foreground">
                    M
                </AvatarFallback>
            </Avatar>
            <span className="text-lg font-semibold text-sidebar-foreground">
              {settings.appName}
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item, index) => (
              <SidebarMenuItem key={`${item.id}-${index}`}>
                <Link href={item.href} passHref>
                    <SidebarMenuButton
                        isActive={item.exact ? pathname === item.href : pathname.startsWith(item.href)}
                        tooltip={{ children: item.label }}
                    >
                        <item.icon />
                        <span>{item.label}</span>
                    </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-sm">
              <span className="font-semibold text-sidebar-foreground">
                {user.name}
              </span>
              <span className="text-sidebar-foreground/70">
                {user.email}
              </span>
            </div>
          </div>
          <SidebarMenuButton onClick={handleLogout} tooltip={{ children: logoutLabel }}>
              <LogOut />
              <span>{logoutLabel}</span>
            </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sticky top-0 z-10 md:relative">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8 rounded-full md:hidden">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
             <h1 className="text-lg font-semibold">
                {activeLabel}
            </h1>
          </div>
          <div className="flex-1" />
           <Button onClick={handleLogout} variant="ghost" size="icon" className="md:hidden">
            <LogOut className="h-5 w-5" />
           </Button>
        </header>
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">{children}</main>
      </SidebarInset>
      
      {/* --- Mobile Bottom Navigation --- */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-background border-t border-border shadow-t-lg z-50">
        <div className="grid grid-cols-6 h-full">
          {navItems.map(item => (
            <BottomNavItem
              key={item.id}
              href={item.href}
              icon={item.icon}
              label={item.label}
              isActive={item.exact ? pathname === item.href : pathname.startsWith(item.href)}
            />
          ))}
        </div>
      </div>
    </SidebarProvider>
  );
}
