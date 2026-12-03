export function cn(...classes: Array<string | false | null | undefined>): string {
    return classes.filter(Boolean).join(' ');
}

export function formatCurrency(
    value: number | string | null | undefined,
    currency = 'MYR',
): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat('en-MY', {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(
    value: number | string | null | undefined,
    digits = 0,
): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat('en-MY', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value?: string | null): string {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatDateTime(value?: string | null): string {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function initials(name?: string | null): string {
    if (!name) return '?';

    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('');
}

export function statusTone(code?: string | null): string {
    switch (code) {
        case 'OPERATIONAL':
        case 'COMPLETED':
        case 'CLOSED':
        case 'APPROVED':
            return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
        case 'IN_PROGRESS':
            return 'bg-blue-50 text-blue-700 ring-blue-600/20';
        case 'PENDING_APPROVAL':
        case 'PENDING':
        case 'ON_HOLD':
            return 'bg-amber-50 text-amber-700 ring-amber-600/20';
        case 'UNDER_MAINT':
        case 'HIGH':
        case 'URGENT':
            return 'bg-orange-50 text-orange-700 ring-orange-600/20';
        case 'OUT_OF_SERVICE':
        case 'CANCELLED':
        case 'REJECTED':
        case 'CRITICAL':
            return 'bg-red-50 text-red-700 ring-red-600/20';
        case 'DRAFT':
        case 'LOW':
        case 'RETIRED':
            return 'bg-slate-100 text-slate-600 ring-slate-500/20';
        default:
            return 'bg-slate-100 text-slate-600 ring-slate-500/20';
    }
}
