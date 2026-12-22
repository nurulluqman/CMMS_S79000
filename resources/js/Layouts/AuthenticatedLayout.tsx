import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Anchor,
    Boxes,
    CalendarClock,
    ClipboardList,
    FileBarChart,
    Gauge,
    LogOut,
    Menu,
    Settings2,
    ShieldCheck,
    SlidersHorizontal,
    Users,
    Wrench,
    X,
    LucideIcon,
} from 'lucide-react';
import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import { useCan } from '@/Components/Can';
import { cn, initials } from '@/lib/utils';
import { PageProps } from '@/types';

type NavItem = {
    label: string;
    href: string;
    icon: LucideIcon;
    permission: string;
    active: string;
};

type NavSection = {
    label: string;
    items: NavItem[];
};

const navigation: NavSection[] = [
    {
        label: 'Overview',
        items: [
            {
                label: 'Dashboard',
                href: '/dashboard',
                icon: Gauge,
                permission: 'dashboard.view',
                active: 'dashboard',
            },
        ],
    },
    {
        label: 'Maintenance',
        items: [
            {
                label: 'Work Orders',
                href: '/work-orders',
                icon: ClipboardList,
                permission: 'work_orders.view',
                active: 'work-orders.*',
            },
            {
                label: 'Requests',
                href: '/maintenance-requests',
                icon: Wrench,
                permission: 'maintenance_requests.view',
                active: 'maintenance-requests.*',
            },
            {
                label: 'PM Plans',
                href: '/pm-plans',
                icon: CalendarClock,
                permission: 'pm_plans.view',
                active: 'pm-plans.*',
            },
        ],
    },
    {
        label: 'Operations',
        items: [
            {
                label: 'Assets',
                href: '/assets',
                icon: Anchor,
                permission: 'assets.view',
                active: 'assets.*',
            },
            {
                label: 'Inventory',
                href: '/inventory',
                icon: Boxes,
                permission: 'inventory.view',
                active: 'inventory.*',
            },
            {
                label: 'Reports',
                href: '/reports',
                icon: FileBarChart,
                permission: 'reports.view',
                active: 'reports.*',
            },
        ],
    },
    {
        label: 'Administration',
        items: [
            {
                label: 'Users',
                href: '/settings/users',
                icon: Users,
                permission: 'settings.users.view',
                active: 'settings.users.*',
            },
            {
                label: 'Roles',
                href: '/settings/roles',
                icon: ShieldCheck,
                permission: 'settings.roles.view',
                active: 'settings.roles.*',
            },
            {
                label: 'Master Data',
                href: '/settings/master-data/asset_category',
                icon: SlidersHorizontal,
                permission: 'settings.master_data.view',
                active: 'settings.master-data.*',
            },
            {
                label: 'Audit Log',
                href: '/settings/audit',
                icon: Activity,
                permission: 'settings.audit.view',
                active: 'settings.audit.*',
            },
        ],
    },
];

function Sidebar({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const can = useCan();
    const { auth, appName } = usePage<PageProps>().props;

    return (
        <>
            {open && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
                    onClick={onClose}
                />
            )}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 text-slate-300 transition-transform duration-200 lg:translate-x-0',
                    open ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                <div className="flex h-16 items-center justify-between gap-3 border-b border-white/10 px-5">
                    <Link href="/dashboard" className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500 text-white">
                            <Anchor className="h-5 w-5" />
                        </span>
                        <span>
                            <span className="block text-sm font-bold tracking-tight text-white">
                                AAB Shipyard
                            </span>
                            <span className="block text-[10px] font-medium uppercase tracking-widest text-teal-300">
                                CMMS
                            </span>
                        </span>
                    </Link>
                    <button
                        type="button"
                        className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 lg:hidden"
                        onClick={onClose}
                        aria-label="Close navigation menu"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>

                <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
                    {navigation.map((section) => {
                        const items = section.items.filter((item) =>
                            can(item.permission),
                        );
                        if (items.length === 0) return null;

                        return (
                            <div key={section.label}>
                                <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                                    {section.label}
                                </p>
                                <div className="space-y-0.5">
                                    {items.map((item) => {
                                        const Icon = item.icon;
                                        const active = route().current(
                                            item.active,
                                        );

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={onClose}
                                                className={cn(
                                                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300',
                                                    active
                                                        ? 'bg-teal-500/20 font-semibold text-teal-200 ring-1 ring-inset ring-teal-400/20'
                                                        : 'text-slate-300 hover:bg-white/10 hover:text-white',
                                                )}
                                            >
                                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </nav>

                <div className="border-t border-white/10 p-3">
                    <Link
                        href="/profile"
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/5"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-500/20 text-xs font-bold text-teal-300">
                            {initials(auth.user?.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-white">
                                {auth.user?.name}
                            </span>
                            <span className="block truncate text-xs font-medium text-teal-200">
                                {auth.user?.roles?.[0] ?? 'User'}
                            </span>
                        </span>
                        <Settings2 className="h-4 w-4 text-slate-400" />
                    </Link>
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-red-500/15 hover:text-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
                    >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign out
                    </Link>
                    <p className="mt-2 px-3 text-[11px] text-slate-400">
                        {appName} · v1.0
                    </p>
                </div>
            </aside>
        </>
    );
}

export default function AuthenticatedLayout({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const { auth, flash } = usePage<PageProps>().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [toast, setToast] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    useEffect(() => {
        if (flash.success) {
            setToast({ type: 'success', message: flash.success });
        } else if (flash.error) {
            setToast({ type: 'error', message: flash.error });
        }
    }, [flash.success, flash.error]);

    useEffect(() => {
        if (!toast) return;

        const timer = window.setTimeout(() => setToast(null), 5000);

        return () => window.clearTimeout(timer);
    }, [toast]);

    const activeLabel =
        navigation
            .flatMap((section) => section.items)
            .find((item) => route().current(item.active))?.label ?? 'CMMS';

    return (
        <div className="min-h-screen bg-slate-50">
            <Sidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="lg:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 lg:hidden"
                            aria-label="Open navigation menu"
                        >
                            <Menu className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                AAB Shipyard
                            </p>
                            <h1 className="text-base font-bold text-slate-900">
                                {activeLabel}
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-slate-900">
                                {auth.user?.name}
                            </p>
                            <p className="text-xs text-slate-600">
                                {auth.user?.yard ?? 'AAB Shipyard'}
                                {auth.user?.department
                                    ? ` · ${auth.user.department}`
                                    : ''}
                            </p>
                        </div>
                        <Link
                            href="/profile"
                            aria-label="Open profile"
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white ring-2 ring-teal-100 transition hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                        >
                            {initials(auth.user?.name)}
                        </Link>
                    </div>
                </header>

                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    {header}
                    {children}
                </main>
            </div>

            {toast && (
                <div className="fixed bottom-5 right-5 z-[60] max-w-sm">
                    <div
                        className={cn(
                            'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg',
                            toast.type === 'success'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                : 'border-red-300 bg-red-50 text-red-900',
                        )}
                    >
                        <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/70 text-xs font-bold">
                            {toast.type === 'success' ? '✓' : '!'}
                        </span>
                        <p className="flex-1">{toast.message}</p>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            className="text-current opacity-60 hover:opacity-100"
                            aria-label="Dismiss notification"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
