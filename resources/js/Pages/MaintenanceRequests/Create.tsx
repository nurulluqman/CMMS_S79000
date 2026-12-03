import { Head, useForm } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { FormEventHandler } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Field,
    LinkButton,
    PageHeader,
    Select,
    Textarea,
} from '@/Components/ui';
import { LookupOption } from '@/types';

export default function CreateMaintenanceRequest({
    assets,
    options,
}: {
    assets: Array<{ id: number; code: string; name: string }>;
    options: {
        priorities: LookupOption[];
        departments: LookupOption[];
    };
}) {
    const { data, setData, post, processing, errors } = useForm({
        asset_id: '' as number | '',
        priority_id: '' as number | '',
        department_id: '' as number | '',
        description: '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        post('/maintenance-requests');
    };

    return (
        <AuthenticatedLayout>
            <Head title="New maintenance request" />

            <PageHeader
                title="New maintenance request"
                description="Raise a fault or maintenance need for review."
                backHref="/maintenance-requests"
            />

            <form onSubmit={submit} className="max-w-3xl space-y-6">
                <Card>
                    <CardHeader
                        title="Request details"
                        description="Describe the issue and where it was found"
                    />
                    <CardBody className="space-y-5">
                        <Field
                            label="Asset"
                            error={errors.asset_id}
                            hint="Optional if the issue is not asset-specific."
                        >
                            <Select
                                value={data.asset_id}
                                onChange={(event) =>
                                    setData(
                                        'asset_id',
                                        event.target.value
                                            ? Number(event.target.value)
                                            : '',
                                    )
                                }
                            >
                                <option value="">Select asset…</option>
                                {assets.map((asset) => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.code} · {asset.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field
                                label="Priority"
                                error={errors.priority_id}
                            >
                                <Select
                                    value={data.priority_id}
                                    onChange={(event) =>
                                        setData(
                                            'priority_id',
                                            event.target.value
                                                ? Number(event.target.value)
                                                : '',
                                        )
                                    }
                                >
                                    <option value="">Select priority…</option>
                                    {options.priorities.map((priority) => (
                                        <option
                                            key={priority.value}
                                            value={priority.value}
                                        >
                                            {priority.label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field
                                label="Department"
                                error={errors.department_id}
                            >
                                <Select
                                    value={data.department_id}
                                    onChange={(event) =>
                                        setData(
                                            'department_id',
                                            event.target.value
                                                ? Number(event.target.value)
                                                : '',
                                        )
                                    }
                                >
                                    <option value="">Select department…</option>
                                    {options.departments.map((department) => (
                                        <option
                                            key={department.value}
                                            value={department.value}
                                        >
                                            {department.label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <Field
                            label="Description"
                            error={errors.description}
                            required
                        >
                            <Textarea
                                rows={5}
                                value={data.description}
                                onChange={(event) =>
                                    setData('description', event.target.value)
                                }
                                placeholder="What is the fault? When was it noticed? Any safety concerns?"
                            />
                        </Field>
                    </CardBody>
                </Card>

                <div className="flex items-center justify-end gap-2">
                    <LinkButton
                        href="/maintenance-requests"
                        variant="outline"
                    >
                        Cancel
                    </LinkButton>
                    <Button type="submit" disabled={processing}>
                        <Send className="h-4 w-4" />
                        {processing ? 'Submitting…' : 'Submit request'}
                    </Button>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
