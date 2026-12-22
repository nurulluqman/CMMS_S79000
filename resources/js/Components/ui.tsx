import { Link } from '@inertiajs/react';
import { LucideIcon, X } from 'lucide-react';
import {
    AnchorHTMLAttributes,
    ButtonHTMLAttributes,
    InputHTMLAttributes,
    ReactNode,
    SelectHTMLAttributes,
    TableHTMLAttributes,
    TdHTMLAttributes,
    TextareaHTMLAttributes,
    ThHTMLAttributes,
    cloneElement,
    isValidElement,
    useId,
} from 'react';
import { cn, statusTone } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type ButtonSize = 'sm' | 'md';

const buttonVariants: Record<ButtonVariant, string> = {
    primary:
        'bg-teal-600 text-white hover:bg-teal-700 focus-visible:outline-teal-600 disabled:bg-teal-300',
    secondary:
        'bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-slate-900 disabled:bg-slate-400',
    danger:
        'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:bg-red-300',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900',
    outline:
        'border border-slate-400 bg-white text-slate-800 hover:border-slate-500 hover:bg-slate-50 focus-visible:outline-slate-500',
};

const buttonSizes: Record<ButtonSize, string> = {
    sm: 'px-3.5 py-2 text-xs',
    md: 'px-4 py-2.5 text-sm',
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
    'block w-full rounded-lg border border-slate-400/80 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 hover:border-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:bg-slate-50 disabled:text-slate-600';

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

type FieldControlProps = {
    id?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
    'aria-required'?: boolean;
};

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
    const generatedId = useId();
    const childId = isValidElement<FieldControlProps>(children)
        ? children.props.id
        : undefined;
    const controlId = childId ?? generatedId;
    const hintId = `${controlId}-hint`;
    const errorId = `${controlId}-error`;
    const describedBy =
        [hint && !error ? hintId : null, error ? errorId : null]
            .filter(Boolean)
            .join(' ') || undefined;

    const control = isValidElement<FieldControlProps>(children)
        ? cloneElement(children, {
              id: controlId,
              'aria-describedby':
                  [
                      children.props['aria-describedby'],
                      describedBy,
                  ]
                      .filter(Boolean)
                      .join(' ') || undefined,
              'aria-invalid':
                  error !== undefined
                      ? Boolean(error)
                      : children.props['aria-invalid'],
              'aria-required':
                  required !== undefined
                      ? required
                      : children.props['aria-required'],
          })
        : children;

    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label
                    htmlFor={controlId}
                    className="block text-sm font-semibold text-slate-800"
                >
                    {label}
                    {required && <span className="text-red-600"> *</span>}
                </label>
            )}
            {control}
            {hint && !error && (
                <p id={hintId} className="text-xs leading-relaxed text-slate-600">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} className="text-xs font-semibold text-red-600">
                    {error}
                </p>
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
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 px-5 py-4">
            <div>
                <h3 className="text-base font-semibold text-slate-900">
                    {title}
                </h3>
                {description && (
                    <p className="mt-0.5 text-sm text-slate-600">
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
                        className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
                    >
                        ← Back
                    </Link>
                )}
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
                        {description}
                    </p>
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
        teal: {
            icon: 'bg-teal-50 text-teal-700 ring-teal-600/20',
            value: 'text-teal-800',
        },
        amber: {
            icon: 'bg-amber-50 text-amber-700 ring-amber-600/20',
            value: 'text-amber-800',
        },
        red: {
            icon: 'bg-red-50 text-red-700 ring-red-600/20',
            value: 'text-red-700',
        },
        blue: {
            icon: 'bg-blue-50 text-blue-700 ring-blue-600/20',
            value: 'text-blue-800',
        },
        slate: {
            icon: 'bg-slate-100 text-slate-700 ring-slate-500/20',
            value: 'text-slate-900',
        },
    };

    return (
        <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        {label}
                    </p>
                    <p
                        className={cn(
                            'mt-2 text-2xl font-bold tracking-tight sm:text-3xl',
                            tones[tone].value,
                        )}
                    >
                        {value}
                    </p>
                    {hint && (
                        <p className="mt-1 text-xs font-medium text-slate-600">
                            {hint}
                        </p>
                    )}
                </div>
                <div
                    className={cn(
                        'rounded-lg p-2.5 ring-1 ring-inset',
                        tones[tone].icon,
                    )}
                >
                    <Icon className="h-5 w-5" aria-hidden="true" />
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
                'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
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

const codeTones = {
    teal: 'bg-teal-50 text-teal-800 ring-teal-600/25',
    blue: 'bg-sky-50 text-sky-800 ring-sky-600/25',
    violet: 'bg-violet-50 text-violet-800 ring-violet-600/25',
    amber: 'bg-amber-50 text-amber-900 ring-amber-600/25',
    slate: 'bg-slate-100 text-slate-700 ring-slate-500/25',
};

export function CodeBadge({
    children,
    tone = 'teal',
    className,
}: {
    children: ReactNode;
    tone?: keyof typeof codeTones;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold tracking-tight ring-1 ring-inset',
                codeTones[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}

type RowActionTone = 'view' | 'edit' | 'primary' | 'danger' | 'neutral';

const rowActionTones: Record<RowActionTone, string> = {
    view: 'border-sky-200 bg-sky-50 text-sky-800 hover:border-sky-300 hover:bg-sky-100 focus-visible:outline-sky-500',
    edit: 'border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-300 hover:bg-amber-100 focus-visible:outline-amber-500',
    primary:
        'border-teal-200 bg-teal-50 text-teal-800 hover:border-teal-300 hover:bg-teal-100 focus-visible:outline-teal-500',
    danger: 'border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 focus-visible:outline-red-500',
    neutral:
        'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-slate-500',
};

const rowActionBase =
    'inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export function RowActionLink({
    href,
    icon: Icon,
    tone = 'view',
    children,
    className,
    title,
}: {
    href: string;
    icon?: LucideIcon;
    tone?: RowActionTone;
    children: ReactNode;
    className?: string;
    title?: string;
}) {
    return (
        <Link
            href={href}
            title={title}
            className={cn(rowActionBase, rowActionTones[tone], className)}
        >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {children}
        </Link>
    );
}

export function RowActionButton({
    icon: Icon,
    tone = 'neutral',
    children,
    className,
    type = 'button',
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
    icon?: LucideIcon;
    tone?: RowActionTone;
}) {
    return (
        <button
            type={type}
            className={cn(rowActionBase, rowActionTones[tone], className)}
            {...props}
        >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {children}
        </button>
    );
}

export function RowActionAnchor({
    icon: Icon,
    tone = 'view',
    children,
    className,
    ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
    icon?: LucideIcon;
    tone?: RowActionTone;
}) {
    return (
        <a
            className={cn(rowActionBase, rowActionTones[tone], className)}
            {...props}
        >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {children}
        </a>
    );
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
                'whitespace-nowrap bg-slate-100 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-700',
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
                'whitespace-nowrap px-4 py-3.5 text-sm text-slate-700',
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
            <div className="rounded-full bg-teal-50 p-3 text-teal-600 ring-1 ring-inset ring-teal-100">
                <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
                {title}
            </h3>
            {description && (
                <p className="mt-1 max-w-sm text-sm text-slate-600">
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
            <p className="text-sm text-slate-600">
                Showing <span className="font-semibold text-slate-800">{from ?? 0}</span> to{' '}
                <span className="font-semibold text-slate-800">{to ?? 0}</span> of{' '}
                <span className="font-semibold text-slate-800">{total ?? 0}</span> results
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
                                'rounded-md px-2.5 py-1.5 text-xs font-semibold transition',
                                link.active
                                    ? 'bg-teal-600 text-white'
                                    : 'text-slate-700 hover:bg-slate-100',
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
                            <p className="mt-0.5 text-sm text-slate-600">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                        aria-label="Close dialog"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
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
                <h2 className="text-base font-semibold text-slate-900">{title}</h2>
                {description && (
                    <p className="mt-0.5 text-sm text-slate-600">{description}</p>
                )}
            </div>
            {action}
        </div>
    );
}

export function ProgressBar({
    value,
    tone = 'teal',
}: {
    value: number;
    tone?: 'teal' | 'blue' | 'violet' | 'amber' | 'red' | 'emerald' | 'slate';
}) {
    const width = Math.min(100, Math.max(0, value));
    const tones = {
        teal: 'bg-teal-500',
        blue: 'bg-blue-500',
        violet: 'bg-violet-500',
        amber: 'bg-amber-500',
        red: 'bg-red-500',
        emerald: 'bg-emerald-500',
        slate: 'bg-slate-500',
    };

    return (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
            <div
                className={cn('h-full rounded-full transition-all', tones[tone])}
                style={{ width: `${width}%` }}
            />
        </div>
    );
}
