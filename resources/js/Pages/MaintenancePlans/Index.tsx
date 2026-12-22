import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarClock,
    Filter,
    Pencil,
    Play,
    Plus,
    RotateCcw,
    Search,
    Trash2,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    EmptyState,
    LinkButton,
    PageHeader,
    Pagination,
    Select,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatDate } from '@/lib/utils';
import { Paginated } from '@/types';

type PlanRow = {
    id: number;
    code: string;
    name: string;
    asset: string | null;
    asset_code: string | null;
    frequency: string;
    next_due_at: string | null;
    priority: string | null;
    priority_code: string | null;
    is_due: boolean;
    is_overdue: boolean;
    due_status: string;
    due_label: string;
    due_reason: string | null;
    warnings: string[];
    is_active: boolean;
};

export default function MaintenancePlansIndex({
    plans,
    filters,
    options,
}: {
    plans: Paginated<PlanRow>;
    filters: {
        search?: string;
        asset_id?: string;
        due?: string;
        active?: string;
    };
    options: {
        assets: Array<{ id: number; code: string; name: string }>;
    };
}) {
    const can = useCan();
    const [form, setForm] = useState({
        search: filters.search ?? '',
        asset_id: filters.asset_id ?? '',
        due: filters.due ?? '',
        active: filters.active ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/pm-plans', form, { preserveState: true, replace: true });
    };

    const reset = () => {
        setForm({ search: '', asset_id: '', due: '', active: '' });
        router.get('/pm-plans', {}, { preserveState: true, replace: true });
    };

    const generate = (plan: PlanRow) => {
        if (
            window.confirm(
                `Generate a work order for ${plan.code} · ${plan.name}?`,
            )
        ) {
            router.post(
                `/pm-plans/${plan.id}/generate`,
                {},
                { preserveScroll: true },
            );
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Preventive maintenance plans" />

            <PageHeader
                title="PM plans"
                description="Recurring maintenance schedules that generate work orders."
                actions={
                    can('pm_plans.create') ? (
                        <LinkButton
                            href="/pm-plans/create"
                            variant="secondary"
                            size="sm"
                        >
                            <Plus className="h-4 w-4" />
                            New plan
                        </LinkButton>
                    ) : undefined
                }
            />

            <Card>
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={form.search}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    search: event.target.value,
                                }))
                            }
                            placeholder="Search plan code, name or asset"
                            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                    </div>
                    <Select
                        className="w-52"
                        value={form.asset_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                asset_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All assets</option>
                        {options.assets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                                {asset.code} · {asset.name}
                            </option>
                        ))}
                    </Select>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={form.due === '1'}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    due: event.target.checked ? '1' : '',
                                }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Due only
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={form.active === '1'}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    active: event.target.checked ? '1' : '',
                                }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Active only
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                        <Filter className="h-3.5 w-3.5" />
                        Filter
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={reset}
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                    </Button>
                </form>

                {plans.data.length === 0 ? (
                    <EmptyState
                        icon={CalendarClock}
                        title="No PM plans found"
                        description="Create a plan to automate preventive maintenance."
                        action={
                            can('pm_plans.create') ? (
                                <LinkButton href="/pm-plans/create" size="sm">
                                    <Plus className="h-4 w-4" />
                                    New plan
                                </LinkButton>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Plan</Th>
                                    <Th>Asset</Th>
                                    <Th>Frequency</Th>
                                    <Th>Next due</Th>
                                    <Th>Priority</Th>
                                    <Th>Status</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {plans.data.map((plan) => (
                                    <tr
                                        key={plan.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <Td>
                                            <span className="block text-xs font-semibold text-slate-900">
                                                {plan.code}
                                            </span>
                                            <span className="block max-w-[260px] truncate text-xs text-slate-500">
                                                {plan.name}
                                            </span>
                                        </Td>
                                        <Td>
                                            <span className="block text-xs font-medium text-slate-700">
                                                {plan.asset}
                                            </span>
                                            <span className="block text-[10px] text-slate-400">
                                                {plan.asset_code}
                                            </span>
                                        </Td>
                                        <Td>{plan.frequency}</Td>
                                        <Td>
                                            <span
                                                className={
                                                    plan.is_due
                                                        ? 'font-semibold text-red-600'
                                                        : ''
                                                }
                                            >
                                                {formatDate(plan.next_due_at)}
                                            </span>
                                            {plan.due_reason && (
                                                <span className="mt-0.5 block max-w-[240px] text-[10px] leading-snug text-slate-400">
                                                    {plan.due_reason}
                                                </span>
                                            )}
                                            {plan.warnings.length > 0 && (
                                                <span className="mt-0.5 block max-w-[240px] text-[10px] leading-snug text-amber-600">
                                                    Warning: {plan.warnings.join('; ')}
                                                </span>
                                            )}
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    plan.priority_code ===
                                                    'URGENT'
                                                        ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                        : plan.priority_code ===
                                                            'HIGH'
                                                          ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                                          : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {plan.priority ?? '—'}
                                            </Badge>
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    plan.due_status ===
                                                    'overdue'
                                                        ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                        : plan.due_status ===
                                                            'due'
                                                          ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                                          : plan.due_status ===
                                                              'incomplete'
                                                            ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                                            : plan.due_status ===
                                                                'not_due'
                                                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                              : 'bg-slate-100 text-slate-500 ring-slate-400/20'
                                                }
                                            >
                                                {plan.due_label}
                                            </Badge>
                                        </Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1">
                                                {can('pm_plans.generate') && (
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() =>
                                                            generate(plan)
                                                        }
                                                    >
                                                        <Play className="h-3.5 w-3.5" />
                                                        Generate
                                                    </Button>
                                                )}
                                                {can('pm_plans.update') && (
                                                    <Link
                                                        href={`/pm-plans/${plan.id}/edit`}
                                                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Link>
                                                )}
                                                {can('pm_plans.delete') && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (
                                                                window.confirm(
                                                                    `Delete plan ${plan.code} · ${plan.name}?`,
                                                                )
                                                            ) {
                                                                router.delete(
                                                                    `/pm-plans/${plan.id}`,
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                );
                                                            }
                                                        }}
                                                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={plans.links}
                            from={plans.from}
                            to={plans.to}
                            total={plans.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
