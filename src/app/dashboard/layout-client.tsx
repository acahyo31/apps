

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
  FolderKanban,
  LogOut,
  Users,
  Briefcase,
  ShieldCheck,
  UsersRound,
  Settings,
  CalendarCheck,
  LayoutDashboard,
  Printer,
  ClipboardCheck,
  Wallet,
  WalletCards,
  MapPin,
  Landmark,
  Database,
  ShoppingCart,
  UserPlus,
  UserCheck as UserCheckIcon,
  Store,
  History,
  CircleDollarSign,
  Car,
  Truck,
  ClipboardList,
  Contact,
  AlertTriangle,
  Fuel,
  Archive,
  Book,
  UserCog,
  UserMinus,
  UserSearch,
  UserSquare2,
  FileClock,
  ClipboardEdit,
  Grid3x3,
  Clock,
  Mail,
} from "lucide-react";
import type { AppSettings, User, Role, MenuOrderItem } from "@/lib/types";
import { logout } from "@/actions/auth";


const allNavItemsList = (lang: 'id' | 'en') => [
  { id: 'dashboard', href: "/dashboard", icon: LayoutDashboard, label: lang === 'id' ? "Dasbor" : "Dashboard", exact: true },
  { id: 'operational-dashboard', href: "/dashboard", icon: Truck, label: "Dasbor Operasional", exact: true },
  { id: 'recruitment-dashboard', href: "/dashboard/recruitment", icon: UserPlus, label: "Dasbor Rekrutmen" },
  { id: 'finance-dashboard', href: "/dashboard/finance-dashboard", icon: Landmark, label: "Dasbor Keuangan" },
  { id: 'hse-dashboard', href: "/dashboard/hse", icon: ShieldCheck, label: "Dasbor HSE" },
  { id: 'disciplinary-dashboard', href: "/dashboard/disciplinary-dashboard", icon: UserCog, label: "Dasbor Disipliner" },
  { id: 'management-portal', href: "/management-dashboard", icon: Grid3x3, label: "Portal Manajemen" },
  
  // Kepegawaian
  { id: 'candidate-data', href: "/dashboard/recruitment/candidates", icon: UserSquare2, label: "Data Kandidat"},
  { id: 'employees', href: "/dashboard/employees", icon: Users, label: lang === 'id' ? "Daftar Karyawan" : "Employees" },
  { id: 'employee-register', href: "/dashboard/employees/register", icon: UserPlus, label: "Registrasi Karyawan" },
  { id: 'employee-review', href: "/dashboard/employees/review", icon: UserCheckIcon, label: "Tinjau Registrasi" },
  { id: 'leave-schedule', href: "/dashboard/leave-schedule", icon: CalendarCheck, label: lang === 'id' ? "Jadwal Cuti" : "Leave Schedule" },
  { id: 'shift-management', href: "/dashboard/shift-management", icon: Clock, label: "Kelola Shift" },
  { id: 'separations', href: "/dashboard/separations", icon: UserMinus, label: "Proses Resign/PHK" },
  { id: 'separations-review', href: "/dashboard/separations/review", icon: UserSearch, label: "Tinjau PHK" },
  { id: 'bpjs-id-simper', href: "/dashboard/bpjs-id-simper", icon: Database, label: "BPJS, ID & SIMPER" },
  { id: 'violations', href: "/dashboard/violations", icon: AlertTriangle, label: "Catatan Pelanggaran" },
  { id: 'work-log', href: "/dashboard/work-log", icon: Book, label: "Buku Catatan Kerja" },
  { id: 'letters', href: "/dashboard/letters", icon: Mail, label: "Surat Masuk & Keluar" },
  
  // Payroll & Absensi
  { id: 'attendance', href: "/dashboard/attendance", icon: ClipboardCheck, label: lang === 'id' ? "Input Absensi" : "Attendance Input" },
  { id: 'payroll', href: "/dashboard/payroll", icon: Wallet, label: "Payroll" },
  { id: 'payslip', href: "/dashboard/payslip", icon: Printer, label: lang === 'id' ? "Cetak Slip Gaji" : "Print Payslip" },
  { id: 'payslip-collective', href: "/dashboard/payslip-collective", icon: Printer, label: lang === 'id' ? "Slip Gaji Kolektif" : "Collective Payslip" },
  { id: 'payroll-history', href: "/dashboard/payroll/history", icon: History, label: "Riwayat Payroll" },

  // Purchasing & Gudang
  { id: 'purchasing', href: "/dashboard/purchasing", icon: ShoppingCart, label: "Pengajuan Barang" },
  { id: 'warehouse', href: "/dashboard/warehouse", icon: Archive, label: "Gudang" },
  
  // Keuangan
  { id: 'payment-requests', href: "/dashboard/payment-requests", icon: CircleDollarSign, label: "Pengajuan Pembayaran" },
  { id: 'fuel-requests', href: "/dashboard/fuel-requests", icon: Fuel, label: "Pengajuan BBM" },
  { id: 'koperasi-limit', href: "/dashboard/finance/koperasi-limit", icon: Wallet, label: "Limit Koperasi" },
  { id: 'finance', href: "/dashboard/finance", icon: Landmark, label: "Laporan Transaksi" },
  
  // Penilaian Kinerja
  { id: 'team-review', href: "/dashboard/performance/team-review", icon: ClipboardEdit, label: "Penilaian Tim" },

  // Koperasi
  { id: 'koperasi-items', href: "/dashboard/koperasi/items", icon: Store, label: "Barang Koperasi" },
  { id: 'koperasi-orders', href: "/dashboard/koperasi/orders", icon: ShoppingCart, label: "Pesanan Koperasi" },
  
  // Operasional & Driver
  { id: 'vehicles', href: "/dashboard/vehicles", icon: Truck, label: "Kendaraan" },
  { id: 'driver-attendance', href: "/dashboard/driver-attendance", icon: ClipboardList, label: "Absensi Driver" },
  { id: 'driver-tracking', href: "/dashboard/driver-tracking", icon: MapPin, label: "Pantau Driver" },
  { id: 'pj-attendance', href: "/dashboard/pj-attendance", icon: ClipboardList, label: "Absensi PJ" },

  // Pengaturan & Master Data
  { id: 'department', href: "/dashboard/department", icon: Briefcase, label: lang === 'id' ? "Departemen" : "Department" },
  { id: 'position', href: "/dashboard/position", icon: WalletCards, label: lang === 'id' ? "Jabatan & Gaji" : "Position & Salary" },
  { id: 'project', href: "/dashboard/project", icon: Briefcase, label: "Proyek" },
  
  // Administrasi Sistem
  { id: 'users', href: "/dashboard/users", icon: UsersRound, label: "Users" },
  { id: 'roles', href: "/dashboard/roles", icon: ShieldCheck, label: "Roles & Hak Akses" },
  { id: 'reviewer-access', href: "/dashboard/reviewer-access", icon: UserCog, label: "Hak Akses Penilai" },
  { id: 'driver-access', href: "/dashboard/driver-access", icon: Car, label: "Hak Akses Driver" },
  { id: 'pj-access', href: "/dashboard/pj-access", icon: Contact, label: "Hak Akses Operasional" },
  { id: 'settings', href: "/dashboard/settings", icon: Settings, label: lang === 'id' ? "Pengaturan" : "Settings" },
  { id: 'hse', href: "/dashboard/hse", icon: ShieldCheck, label: "Report HSE" },
  { id: 'hse-fines', href: "/dashboard/hse/fines", icon: CircleDollarSign, label: "Pengaturan Denda" },
  { id: 'activity-log', href: "/dashboard/activity-log", icon: FileClock, label: "Log Aktivitas" },
];

const staticMenuOrder: MenuOrderItem[] = [
    { id: 'dashboard' },
    { id: 'operational-dashboard' },
    { id: 'recruitment-dashboard' },
    { id: 'finance-dashboard' },
    { id: 'hse-dashboard' },
    { id: 'disciplinary-dashboard' },
    { id: 'management-portal' },
    { id: 'finance' },
    { id: 'candidate-data' },
    { id: 'employees' },
    { id: 'employee-register' },
    { id: 'employee-review' },
    { id: 'leave-schedule' },
    { id: 'shift-management' },
    { id: 'separations' },
    { id: 'separations-review' },
    { id: 'bpjs-id-simper' },
    { id: 'violations' },
    { id: 'work-log' },
    { id: 'letters' },
    { id: 'attendance' },
    { id: 'payroll' },
    { id: 'payslip' },
    { id: 'payslip-collective' },
    { id: 'payroll-history' },
    { id: 'purchasing' },
    { id: 'warehouse' },
    { id: 'payment-requests' },
    { id: 'fuel-requests' },
    { id: 'koperasi-limit' },
    { id: 'team-review' },
    { id: 'koperasi-items' },
    { id: 'koperasi-orders' },
    { id: 'vehicles' },
    { id: 'driver-attendance' },
    { id: 'driver-tracking' },
    { id: 'pj-attendance' },
    { id: 'hse' },
    { id: 'hse-fines' },
    { id: 'department' },
    { id: 'position' },
    { id: 'project' },
    { id: 'users' },
    { id: 'roles' },
    { id: 'reviewer-access' },
    { id: 'driver-access' },
    { id: 'pj-access' },
    { id: 'settings' },
    { id: 'activity-log' },
];


export default function DashboardClientLayout({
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
  
  useEffect(() => {
    // Define paths where auto-refresh should be disabled to prevent data loss
    const noRefreshPaths = [
      '/dashboard/attendance',
      '/edit', // This will match any path ending with /edit, like the employee edit page
    ];

    const shouldDisableRefresh = noRefreshPaths.some(path => 
        path.endsWith('/edit') ? pathname.endsWith(path) : pathname === path
    );

    if (shouldDisableRefresh) {
      return;
    }

    const interval = setInterval(() => {
      router.refresh();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [router, pathname]);
  
  const allNavItemsMap = useMemo(() => {
    const map = new Map();
    allNavItemsList(lang).forEach(item => map.set(item.id, item));
    return map;
  }, [lang]);

  const orderedNavItems = useMemo(() => {
    const menuOrder = settings.menuOrder && settings.menuOrder.length > 0 ? settings.menuOrder : staticMenuOrder;
    return menuOrder
      .map(orderItem => {
        const menuItem = allNavItemsMap.get(orderItem.id);
        if (!menuItem) return null;
        return { ...menuItem, ...orderItem }; // Combine static data with saved settings
      })
      .filter(Boolean);
  }, [allNavItemsMap, settings.menuOrder]);
  
  const navItems = useMemo(() => {
    if (!role) return [];

    // Filter out disabled menus first, except for the dashboard
    const enabledItems = orderedNavItems.filter(item => item.id === 'dashboard' || !item.disabled);

    if (role.name.toLowerCase() === 'administrator') {
      return enabledItems;
    }

    const accessibleMenus = new Set(role.accessibleMenus || []);
    // Ensure dashboard is always accessible if a user has any other menu access
    if (accessibleMenus.size > 0) {
        accessibleMenus.add('dashboard');
        // Add specific dashboards based on role
        if (role.name === 'Rekrutmen' || role.name === 'HR') {
            accessibleMenus.add('recruitment-dashboard');
            accessibleMenus.add('candidate-data');
        }
        if (role.name === 'Finance') {
            accessibleMenus.add('finance-dashboard');
        }
        if (role.name === 'Staf Operasional') {
            accessibleMenus.add('operational-dashboard');
            accessibleMenus.add('driver-tracking');
        }
        if (role.name === 'HSE') {
            accessibleMenus.add('hse-dashboard');
        }
        if (role.name === 'Disipliner') {
            accessibleMenus.add('disciplinary-dashboard');
        }
        if (role.name === 'Staf GA') {
            accessibleMenus.add('bpjs-id-simper');
        }
        if (user.reviewerRole === 'Direksi') {
            accessibleMenus.add('management-portal');
        }
        if (role.name === 'Admin Proyek') {
            accessibleMenus.add('shift-management');
        }
    }


    return enabledItems.filter(item => accessibleMenus.has(item.id));
  }, [orderedNavItems, role, user.reviewerRole]);


  const getActiveLabel = () => {
    for (const item of allNavItemsList(lang)) {
        if (item.href && (item.exact ? pathname === item.href : pathname.startsWith(item.href))) {
            return item.label;
        }
    }
    return settings.appName || 'Dashboard';
  }

  const handleLogout = async () => {
      await logout('admin');
      router.push('/');
      router.refresh();
  }

  const activeLabel = getActiveLabel();


  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Avatar className="h-8 w-8 rounded-md">
                {settings.logo && <AvatarImage src={settings.logo} alt={settings.appName} />}
                <AvatarFallback className="rounded-md bg-primary text-primary-foreground">
                    <FolderKanban className="h-5 w-5" />
                </AvatarFallback>
            </Avatar>
            <span className="text-lg font-semibold text-sidebar-foreground">
              {settings.appName}
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item: any, index) => (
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
          <SidebarMenuButton onClick={handleLogout} tooltip={{ children: lang === 'id' ? 'Keluar' : 'Log Out' }}>
              <LogOut />
              <span>{lang === 'id' ? 'Keluar' : 'Log Out'}</span>
            </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6">
          <SidebarTrigger className="flex md:hidden" />
          <div className="flex-1">
             <h1 className="text-lg font-semibold">
                {activeLabel}
            </h1>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

    