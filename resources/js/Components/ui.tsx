import { Link } from '@inertiajs/react';
import { LucideIcon, X } from 'lucide-react';
import {
    ButtonHTMLAttributes,
    InputHTMLAttributes,
    ReactNode,
    SelectHTMLAttributes,
    TableHTMLAttributes,
    TdHTMLAttributes,
    TextareaHTMLAttributes,
    ThHTMLAttributes,
} from 'react';
import { cn, statusTone } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type ButtonSize = 'sm' | 'md';

const buttonVariants: Record<ButtonVariant, string> = {
    primary:
        'bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-slate-900 disabled:bg-slate-400',
    secondary:
        'bg-teal-600 text-white hover:bg-teal-700 focus-visible:outline-teal-600 disabled:bg-teal-300',
    danger:
        'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:bg-red-300',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    outline:
        'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-slate-400',
};

const buttonSizes: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
};

export function Button({
    variant = 'primary',
    size = 'md',
    className,
    type = 'button',
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
}) {
    return (
        <button
            type={type}
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg font-semibold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
                buttonVariants[variant],
                buttonSizes[size],
                className,
            )}
            {...props}
        />
    );
}

export function LinkButton({
    href,
    variant = 'primary',
    size = 'md',
    className,
    children,
}: {
    href: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Link
            href={href}
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg font-semibold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                buttonVariants[variant],
                buttonSizes[size],
                className,
            )}
        >
            {children}
        </Link>
    );
}

/* -------------------------------------------------------------------------- */
/* Form controls                                                              */
/* -------------------------------------------------------------------------- */

const controlClass =
    'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-500';

export function Input({
    className,
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return <input className={cn(controlClass, className)} {...props} />;
}

export function Select({
    className,
    children,
    ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select className={cn(controlClass, className)} {...props}>
            {children}
        </select>
    );
}

export function Textarea({
    className,
    ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea className={cn(controlClass, className)} {...props} />;
}

export function Field({
    label,
    error,
    hint,
    required,
    children,
    className,
}: {
    label?: string;
    error?: string;
    hint?: string;
    required?: boolean;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label className="block text-sm font-medium text-slate-700">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </label>
            )}
            {children}
            {hint && !error && (
                <p className="text-xs text-slate-500">{hint}</p>
            )}
            {error && (
                <p className="text-xs font-medium text-red-600">{error}</p>
            )}
        </div>
    );
}

export function Checkbox({
    label,
    className,
    ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
    return (
        <label
            className={cn(
                'inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700',
                className,
            )}
        >
            <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                {...props}
            />
            {label}
        </label>
    );
}

/* -------------------------------------------------------------------------- */
/* Layout primitives                                                          */
/* -------------------------------------------------------------------------- */

export function Card({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'rounded-xl border border-slate-200 bg-white shadow-sm',
                className,
            )}
        >
            {children}
        </div>
    );
}

export function CardHeader({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
                <h3 className="text-sm font-semibold text-slate-900">
                    {title}
                </h3>
                {description && (
                    <p className="mt-0.5 text-xs text-slate-500">
                        {description}
                    </p>
                )}
            </div>
            {action}
        </div>
    );
}

export function CardBody({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return <div className={cn('p-5', className)}>{children}</div>;
}

export function PageHeader({
    title,
    description,
    actions,
    backHref,
}: {
    title: string;
    description?: string;
    actions?: ReactNode;
    backHref?: string;
}) {
    return (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
                {backHref && (
                    <Link
                        href={backHref}
                        className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                        ← Back
                    </Link>
                )}
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    {title}
                </h1>
                {description && (
                    <p className="mt-1 text-sm text-slate-500">{description}</p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2">{actions}</div>
            )}
        </div>
    );
}

export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'teal',
}: {
    label: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    tone?: 'teal' | 'amber' | 'red' | 'blue' | 'slate';
}) {
    const tones = {
        teal: 'bg-teal-50 text-teal-600',
        amber: 'bg-amber-50 text-amber-600',
        red: 'bg-red-50 text-red-600',
        blue: 'bg-blue-50 text-blue-600',
        slate: 'bg-slate-100 text-slate-600',
    };

    return (
        <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {label}
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                        {value}
                    </p>
                    {hint && (
                        <p className="mt-1 text-xs text-slate-500">{hint}</p>
                    )}
                </div>
                <div className={cn('rounded-lg p-2.5', tones[tone])}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

export function Badge({
    children,
    tone = 'bg-slate-100 text-slate-600 ring-slate-500/20',
    className,
}: {
    children: ReactNode;
    tone?: string;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                tone,
                className,
            )}
        >
            {children}
        </span>
    );
}

export function StatusBadge({
    code,
    label,
}: {
    code?: string | null;
    label?: string | null;
}) {
    return <Badge tone={statusTone(code)}>{label ?? code ?? '—'}</Badge>;
}

/* -------------------------------------------------------------------------- */
/* Tables                                                                     */
/* -------------------------------------------------------------------------- */

export function Table({
    children,
    className,
    ...props
}: TableHTMLAttributes<HTMLTableElement>) {
    return (
        <div className="overflow-x-auto">
            <table
                className={cn('min-w-full divide-y divide-slate-200', className)}
                {...props}
            >
                {children}
            </table>
        </div>
    );
}

export function Th({
    children,
    className,
    ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
    return (
        <th
            className={cn(
                'whitespace-nowrap bg-slate-50 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500',
                className,
            )}
            {...props}
        >
            {children}
        </th>
    );
}

export function Td({
    children,
    className,
    ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
    return (
        <td
            className={cn(
                'whitespace-nowrap px-4 py-3 text-sm text-slate-600',
                className,
            )}
            {...props}
        >
            {children}
        </td>
    );
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="rounded-full bg-slate-100 p-3 text-slate-400">
                <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {title}
            </h3>
            {description && (
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                    {description}
                </p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Pagination                                                                 */
/* -------------------------------------------------------------------------- */

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export function Pagination({
    links,
    from,
    to,
    total,
}: {
    links: PaginationLink[];
    from?: number | null;
    to?: number | null;
    total?: number | null;
}) {
    if (!links || links.length <= 3) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">
                Showing <span className="font-semibold">{from ?? 0}</span> to{' '}
                <span className="font-semibold">{to ?? 0}</span> of{' '}
                <span className="font-semibold">{total ?? 0}</span> results
            </p>
            <div className="flex flex-wrap items-center gap-1">
                {links.map((link, index) => {
                    const label = link.label
                        .replace('&laquo;', '«')
                        .replace('&raquo;', '»');

                    if (!link.url) {
                        return (
                            <span
                                key={index}
                                className="rounded-md px-2.5 py-1 text-xs text-slate-300"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={index}
                            href={link.url}
                            preserveScroll
                            className={cn(
                                'rounded-md px-2.5 py-1 text-xs font-medium transition',
                                link.active
                                    ? 'bg-slate-900 text-white'
                                    : 'text-slate-600 hover:bg-slate-100',
                            )}
                        >
                            {label}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'md' | 'lg';
}) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center"
            onMouseDown={onClose}
        >
            <div
                className={cn(
                    'w-full rounded-xl bg-white shadow-2xl',
                    size === 'lg' ? 'max-w-3xl' : 'max-w-lg',
                )}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">
                            {title}
                        </h3>
                        {description && (
                            <p className="mt-0.5 text-xs text-slate-500">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
                    {children}
                </div>
                {footer && (
                    <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Misc                                                                       */
/* -------------------------------------------------------------------------- */

export function SectionTitle({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="mb-3 flex items-end justify-between gap-3">
            <div>
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                {description && (
                    <p className="text-xs text-slate-500">{description}</p>
                )}
            </div>
            {action}
        </div>
    );
}

export function ProgressBar({ value }: { value: number }) {
    const width = Math.min(100, Math.max(0, value));

    return (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
                className="h-full rounded-full bg-teal-500 transition-all"
                style={{ width: `${width}%` }}
            />
        </div>
    );
}
