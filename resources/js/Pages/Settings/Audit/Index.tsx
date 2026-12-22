import { Head, router } from '@inertiajs/react';
import { Activity, Filter, RotateCcw, Search } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CodeBadge,
    EmptyState,
    PageHeader,
    Pagination,
    Select,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatDateTime } from '@/lib/utils';
import { Paginated } from '@/types';

type ActivityRow = {
    id: number;
    log_name: string | null;
    description: string;
    event: string | null;
    subject_type: string | null;
    subject_id: number | null;
    causer: string;
    properties: Record<string, unknown> | unknown[];
    created_at: string;
};

export default function AuditIndex({
    activities,
    filters,
    options,
}: {
    activities: Paginated<ActivityRow>;
    filters: {
        search?: string;
        event?: string;
        causer_id?: string;
        from?: string;
        to?: string;
    };
    options: {
        events: string[];
        users: Array<{ id: number; name: string }>;
    };
}) {
    const [form, setForm] = useState({
        search: filters.search ?? '',
        event: filters.event ?? '',
        causer_id: filters.causer_id ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/settings/audit', form, {
            preserveState: true,
            replace: true,
        });
    };

    const reset = () => {
        setForm({ search: '', event: '', causer_id: '', from: '', to: '' });
        router.get(
            '/settings/audit',
            {},
            { preserveState: true, replace: true },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Audit log" />

            <PageHeader
                title="Audit log"
                description="Immutable trail of logins and changes across the CMMS."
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
                            placeholder="Search description, subject or user"
                            className="block w-full rounded-lg border border-slate-400/80 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </div>
                    <Select
                        className="w-36"
                        value={form.event}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                event: event.target.value,
                            }))
                        }
                    >
                        <option value="">All events</option>
                        {options.events.map((event) => (
                            <option key={event} value={event}>
                                {event}
                            </option>
                        ))}
                    </Select>
                    <Select
                        className="w-44"
                        value={form.causer_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                causer_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All users</option>
                        {options.users.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.name}
                            </option>
                        ))}
                    </Select>
                    <input
                        type="date"
                        value={form.from}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                from: event.target.value,
                            }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                    <input
                        type="date"
                        value={form.to}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                to: event.target.value,
                            }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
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

                {activities.data.length === 0 ? (
                    <EmptyState
                        icon={Activity}
                        title="No audit entries"
                        description="Activity will be recorded as users work in the system."
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>When</Th>
                                    <Th>User</Th>
                                    <Th>Action</Th>
                                    <Th>Event</Th>
                                    <Th>Subject</Th>
                                    <Th>Details</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {activities.data.map((activity) => (
                                    <tr
                                        key={activity.id}
                                        className="align-top hover:bg-slate-50/70"
                                    >
                                        <Td>{formatDateTime(activity.created_at)}</Td>
                                        <Td>{activity.causer}</Td>
                                        <Td>
                                            <span className="block max-w-[280px] whitespace-normal text-sm font-medium text-slate-800">
                                                {activity.description}
                                            </span>
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    activity.event === 'created'
                                                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                        : activity.event ===
                                                            'deleted'
                                                          ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                          : activity.event ===
                                                              'updated'
                                                            ? 'bg-blue-50 text-blue-700 ring-blue-600/20'
                                                            : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {activity.event ?? 'log'}
                                            </Badge>
                                        </Td>
                                        <Td>
                                            {activity.subject_type ? (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                                                    {activity.subject_type}
                                                    <CodeBadge tone="slate">
                                                        #{activity.subject_id}
                                                    </CodeBadge>
                                                </span>
                                            ) : (
                                                '—'
                                            )}
                                        </Td>
                                        <Td>
                                            {activity.properties &&
                                            Object.keys(activity.properties)
                                                .length > 0 ? (
                                                <details className="text-xs">
                                                    <summary className="cursor-pointer text-teal-700">
                                                        View
                                                    </summary>
                                                    <pre className="mt-1 max-w-xs overflow-x-auto rounded border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700">
                                                        {JSON.stringify(
                                                            activity.properties,
                                                            null,
                                                            2,
                                                        )}
                                                    </pre>
                                                </details>
                                            ) : (
                                                '—'
                                            )}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={activities.links}
                            from={activities.from}
                            to={activities.to}
                            total={activities.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
