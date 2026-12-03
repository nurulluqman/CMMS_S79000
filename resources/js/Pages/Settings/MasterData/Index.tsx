import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Download,
    Lock,
    Pencil,
    Plus,
    Search,
    Settings2,
    Trash2,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    Checkbox,
    EmptyState,
    Field,
    Input,
    LinkButton,
    Modal,
    PageHeader,
    Pagination,
    Select,
    Table,
    Td,
    Textarea,
    Th,
} from '@/Components/ui';
import { cn } from '@/lib/utils';
import { LookupOption, Paginated } from '@/types';

type LookupRow = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    parent: string | null;
    parent_id: number | null;
    sort_order: number;
    is_active: boolean;
    is_system: boolean;
    meta: Record<string, string>;
};

type TypeConfig = {
    label: string;
    singular: string;
    description: string;
    parent: string | null;
    meta: string[];
};

export default function MasterDataIndex({
    type,
    config,
    types,
    items,
    parentOptions,
    filters,
}: {
    type: string;
    config: TypeConfig;
    types: Array<{ type: string; label: string }>;
    items: Paginated<LookupRow>;
    parentOptions: LookupOption[];
    filters: { search?: string; active?: string };
}) {
    const can = useCan();
    const [search, setSearch] = useState(filters.search ?? '');
    const [activeOnly, setActiveOnly] = useState(filters.active === '1');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<LookupRow | null>(null);

    const form = useForm<{
        code: string;
        name: string;
        description: string;
        parent_id: number | '';
        sort_order: number | '';
        is_active: boolean;
        meta: Record<string, string>;
    }>({
        code: '',
        name: '',
        description: '',
        parent_id: '',
        sort_order: 0,
        is_active: true,
        meta: Object.fromEntries(config.meta.map((field) => [field, ''])),
    });

    const applyFilters = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            `/settings/master-data/${type}`,
            {
                search,
                active: activeOnly ? '1' : '',
            },
            { preserveState: true, replace: true },
        );
    };

    const openCreate = () => {
        setEditing(null);
        form.setData({
            code: '',
            name: '',
            description: '',
            parent_id: '',
            sort_order: 0,
            is_active: true,
            meta: Object.fromEntries(config.meta.map((field) => [field, ''])),
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (item: LookupRow) => {
        setEditing(item);
        form.setData({
            code: item.code,
            name: item.name,
            description: item.description ?? '',
            parent_id: item.parent_id ?? '',
            sort_order: item.sort_order,
            is_active: item.is_active,
            meta: Object.fromEntries(
                config.meta.map((field) => [field, item.meta?.[field] ?? '']),
            ),
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const submit = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();

        if (editing) {
            form.put(`/settings/master-data/${type}/${editing.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(`/settings/master-data/${type}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const remove = (item: LookupRow) => {
        if (
            window.confirm(
                `Delete ${item.code} · ${item.name}? This cannot be undone.`,
            )
        ) {
            router.delete(`/settings/master-data/${type}/${item.id}`, {
                preserveScroll: true,
            });
        }
    };

    const metaLabel = (field: string) =>
        field
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (letter) => letter.toUpperCase());

    return (
        <AuthenticatedLayout>
            <Head title={config.label} />

            <PageHeader
                title={config.label}
                description={config.description}
                actions={
                    <>
                        <LinkButton
                            href={`/settings/master-data/${type}/export`}
                            variant="outline"
                            size="sm"
                        >
                            <Download className="h-4 w-4" />
                            Export CSV
                        </LinkButton>
                        {can('settings.master_data.manage') && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={openCreate}
                            >
                                <Plus className="h-4 w-4" />
                                Add {config.singular.toLowerCase()}
                            </Button>
                        )}
                    </>
                }
            />

            <Card className="mb-5 p-3">
                <div className="flex flex-wrap gap-1.5">
                    {types.map((item) => (
                        <Link
                            key={item.type}
                            href={`/settings/master-data/${item.type}`}
                            className={cn(
                                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                                item.type === type
                                    ? 'bg-slate-900 text-white'
                                    : 'text-slate-600 hover:bg-slate-100',
                            )}
                        >
                            {item.label}
                        </Link>
                    ))}
                </div>
            </Card>

            <Card>
                <form
                    onSubmit={applyFilters}
                    className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder={`Search ${config.label.toLowerCase()}`}
                            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={activeOnly}
                            onChange={(event) =>
                                setActiveOnly(event.target.checked)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Active only
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                        Filter
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setSearch('');
                            setActiveOnly(false);
                            router.get(
                                `/settings/master-data/${type}`,
                                {},
                                { preserveState: true, replace: true },
                            );
                        }}
                    >
                        Reset
                    </Button>
                </form>

                {items.data.length === 0 ? (
                    <EmptyState
                        icon={Settings2}
                        title={`No ${config.label.toLowerCase()} found`}
                        description="Add a record to populate this master data set."
                        action={
                            can('settings.master_data.manage') ? (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={openCreate}
                                >
                                    <Plus className="h-4 w-4" />
                                    Add {config.singular.toLowerCase()}
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Code</Th>
                                    <Th>Name</Th>
                                    {config.parent && <Th>Parent</Th>}
                                    <Th>Sort</Th>
                                    <Th>Status</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.data.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <Td>
                                            <span className="text-xs font-semibold text-slate-900">
                                                {item.code}
                                            </span>
                                        </Td>
                                        <Td>
                                            <span className="block text-xs font-medium text-slate-800">
                                                {item.name}
                                            </span>
                                            {item.description && (
                                                <span className="block max-w-[320px] truncate text-[10px] text-slate-400">
                                                    {item.description}
                                                </span>
                                            )}
                                        </Td>
                                        {config.parent && (
                                            <Td>{item.parent ?? '—'}</Td>
                                        )}
                                        <Td>{item.sort_order}</Td>
                                        <Td>
                                            <div className="flex items-center gap-1">
                                                <Badge
                                                    tone={
                                                        item.is_active
                                                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                            : 'bg-slate-100 text-slate-500 ring-slate-400/20'
                                                    }
                                                >
                                                    {item.is_active
                                                        ? 'Active'
                                                        : 'Inactive'}
                                                </Badge>
                                                {item.is_system && (
                                                    <Badge tone="bg-amber-50 text-amber-700 ring-amber-600/20">
                                                        <Lock className="mr-1 h-2.5 w-2.5" />
                                                        System
                                                    </Badge>
                                                )}
                                            </div>
                                        </Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1">
                                                {can(
                                                    'settings.master_data.manage',
                                                ) && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEdit(item)
                                                            }
                                                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                                            title="Edit"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        {!item.is_system && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    remove(item)
                                                                }
                                                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                                title="Delete"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={items.links}
                            from={items.from}
                            to={items.to}
                            total={items.total}
                        />
                    </>
                )}
            </Card>

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={
                    editing
                        ? `Edit ${config.singular.toLowerCase()}`
                        : `Add ${config.singular.toLowerCase()}`
                }
                description={config.description}
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button onClick={submit} disabled={form.processing}>
                            {form.processing ? 'Saving…' : 'Save'}
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Code"
                            error={form.errors.code}
                            required
                        >
                            <Input
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData('code', event.target.value)
                                }
                                placeholder="CODE"
                            />
                        </Field>
                        <Field
                            label="Name"
                            error={form.errors.name}
                            required
                        >
                            <Input
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Display name"
                            />
                        </Field>
                    </div>
                    {config.parent && (
                        <Field
                            label={`Parent ${config.parent.replace(/_/g, ' ')}`}
                            error={form.errors.parent_id}
                        >
                            <Select
                                value={form.data.parent_id}
                                onChange={(event) =>
                                    form.setData(
                                        'parent_id',
                                        event.target.value
                                            ? Number(event.target.value)
                                            : '',
                                    )
                                }
                            >
                                <option value="">None</option>
                                {parentOptions.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                    <Field label="Description" error={form.errors.description}>
                        <Textarea
                            rows={2}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData(
                                    'description',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    {config.meta.map((field) => (
                        <Field
                            key={field}
                            label={metaLabel(field)}
                            error={
                                form.errors[
                                    `meta.${field}` as keyof typeof form.errors
                                ]
                            }
                        >
                            <Input
                                value={form.data.meta[field] ?? ''}
                                onChange={(event) =>
                                    form.setData('meta', {
                                        ...form.data.meta,
                                        [field]: event.target.value,
                                    })
                                }
                            />
                        </Field>
                    ))}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Sort order" error={form.errors.sort_order}>
                            <Input
                                type="number"
                                min="0"
                                value={form.data.sort_order}
                                onChange={(event) =>
                                    form.setData(
                                        'sort_order',
                                        event.target.value === ''
                                            ? ''
                                            : Number(event.target.value),
                                    )
                                }
                            />
                        </Field>
                        <div className="flex items-end">
                            <Checkbox
                                label="Active"
                                checked={form.data.is_active}
                                onChange={(event) =>
                                    form.setData(
                                        'is_active',
                                        event.target.checked,
                                    )
                                }
                            />
                        </div>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
