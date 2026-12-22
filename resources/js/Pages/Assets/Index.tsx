import { Head, Link, router } from '@inertiajs/react';
import {
    Anchor,
    Eye,
    Filter,
    Pencil,
    Plus,
    RotateCcw,
    Search,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CodeBadge,
    EmptyState,
    LinkButton,
    PageHeader,
    Pagination,
    RowActionLink,
    Select,
    StatusBadge,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatDate, formatNumber } from '@/lib/utils';
import { LookupOption, Paginated } from '@/types';

type AssetRow = {
    id: number;
    code: string;
    name: string;
    category: string | null;
    status: string | null;
    status_code: string | null;
    criticality: string | null;
    criticality_code: string | null;
    location: string | null;
    department: string | null;
    current_meter: number;
    is_active: boolean;
};

type Filters = {
    search?: string;
    category_id?: string;
    status_id?: string;
    criticality_id?: string;
    location_id?: string;
};

export default function AssetsIndex({
    assets,
    filters,
    options,
}: {
    assets: Paginated<AssetRow>;
    filters: Filters;
    options: {
        categories: LookupOption[];
        statuses: LookupOption[];
        criticalities: LookupOption[];
        locations: LookupOption[];
    };
}) {
    const can = useCan();
    const [form, setForm] = useState<Filters>({
        search: filters.search ?? '',
        category_id: filters.category_id ?? '',
        status_id: filters.status_id ?? '',
        criticality_id: filters.criticality_id ?? '',
        location_id: filters.location_id ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/assets', form, { preserveState: true, replace: true });
    };

    const reset = () => {
        setForm({
            search: '',
            category_id: '',
            status_id: '',
            criticality_id: '',
            location_id: '',
        });
        router.get('/assets', {}, { preserveState: true, replace: true });
    };

    const renderOptions = (items: LookupOption[]) => (
        <>
            <option value="">All</option>
            {items.map((item) => (
                <option key={item.value} value={item.value}>
                    {item.label}
                </option>
            ))}
        </>
    );

    return (
        <AuthenticatedLayout>
            <Head title="Assets" />

            <PageHeader
                title="Assets"
                description="Cranes, vehicles, machines and equipment across the yard."
                actions={
                    can('assets.create') ? (
                        <LinkButton href="/assets/create" variant="secondary" size="sm">
                            <Plus className="h-4 w-4" />
                            Add asset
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
                            placeholder="Search code, name, serial or manufacturer"
                            className="block w-full rounded-lg border border-slate-400/80 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </div>
                    <Select
                        className="w-40"
                        value={form.category_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                category_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.categories)}
                    </Select>
                    <Select
                        className="w-36"
                        value={form.status_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                status_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.statuses)}
                    </Select>
                    <Select
                        className="w-36"
                        value={form.criticality_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                criticality_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.criticalities)}
                    </Select>
                    <Select
                        className="w-40"
                        value={form.location_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                location_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.locations)}
                    </Select>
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

                {assets.data.length === 0 ? (
                    <EmptyState
                        icon={Anchor}
                        title="No assets found"
                        description="Adjust the filters or add a new asset."
                        action={
                            can('assets.create') ? (
                                <LinkButton href="/assets/create" size="sm">
                                    <Plus className="h-4 w-4" />
                                    Add asset
                                </LinkButton>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Asset</Th>
                                    <Th>Category</Th>
                                    <Th>Status</Th>
                                    <Th>Criticality</Th>
                                    <Th>Location</Th>
                                    <Th>Meter</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {assets.data.map((asset) => (
                                    <tr key={asset.id} className="hover:bg-slate-50/70">
                                        <Td>
                                            <Link
                                                href={`/assets/${asset.id}`}
                                                className="group block"
                                            >
                                                <CodeBadge tone="blue">
                                                    {asset.code}
                                                </CodeBadge>
                                                <span className="mt-1 block max-w-[240px] truncate text-xs font-medium text-slate-600 group-hover:text-teal-700">
                                                    {asset.name}
                                                </span>
                                            </Link>
                                        </Td>
                                        <Td>{asset.category ?? '—'}</Td>
                                        <Td>
                                            <StatusBadge
                                                code={asset.status_code}
                                                label={asset.status}
                                            />
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    asset.criticality_code === 'CRITICAL'
                                                        ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                        : asset.criticality_code === 'HIGH'
                                                          ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                                          : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {asset.criticality ?? '—'}
                                            </Badge>
                                        </Td>
                                        <Td>{asset.location ?? '—'}</Td>
                                        <Td>{formatNumber(asset.current_meter, 0)}</Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1.5">
                                                <RowActionLink
                                                    href={`/assets/${asset.id}`}
                                                    tone="view"
                                                    icon={Eye}
                                                >
                                                    View
                                                </RowActionLink>
                                                {can('assets.update') && (
                                                    <RowActionLink
                                                        href={`/assets/${asset.id}/edit`}
                                                        tone="edit"
                                                        icon={Pencil}
                                                    >
                                                        Edit
                                                    </RowActionLink>
                                                )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={assets.links}
                            from={assets.from}
                            to={assets.to}
                            total={assets.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
