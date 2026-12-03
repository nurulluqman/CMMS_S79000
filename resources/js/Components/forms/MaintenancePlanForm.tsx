import { useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import { FormEventHandler } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Checkbox,
    Field,
    Input,
    LinkButton,
    Select,
    Textarea,
} from '@/Components/ui';
import { LookupOption } from '@/types';

type PlanFormData = {
    asset_id: number | '';
    code: string;
    name: string;
    frequency_type: 'calendar' | 'meter';
    interval_value: number | '';
    interval_unit: string;
    next_due_at: string;
    priority_id: number | '';
    estimated_hours: number | '';
    instructions: string;
    is_active: boolean;
};

export default function MaintenancePlanForm({
    plan,
    assets,
    options,
    cancelHref,
}: {
    plan?: Partial<PlanFormData> & { id?: number };
    assets: Array<{ id: number; code: string; name: string }>;
    options: {
        priorities: LookupOption[];
        frequencies: LookupOption[];
    };
    cancelHref: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<PlanFormData>({
            asset_id: plan?.asset_id ?? '',
            code: plan?.code ?? '',
            name: plan?.name ?? '',
            frequency_type: plan?.frequency_type ?? 'calendar',
            interval_value: plan?.interval_value ?? 1,
            interval_unit: plan?.interval_unit ?? 'months',
            next_due_at: plan?.next_due_at ?? '',
            priority_id: plan?.priority_id ?? '',
            estimated_hours: plan?.estimated_hours ?? 2,
            instructions: plan?.instructions ?? '',
            is_active: plan?.is_active ?? true,
        });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (plan?.id) {
            put(`/pm-plans/${plan.id}`);
        } else {
            post('/pm-plans');
        }
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader
                    title="Plan details"
                    description="What is maintained and how often"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="Asset" error={errors.asset_id} required>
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
                    <Field label="Plan code" error={errors.code} required>
                        <Input
                            value={data.code}
                            onChange={(event) =>
                                setData('code', event.target.value)
                            }
                            placeholder="PM-CRANE-02"
                        />
                    </Field>
                    <Field
                        label="Plan name"
                        error={errors.name}
                        required
                        className="sm:col-span-2"
                    >
                        <Input
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Crane 02 monthly inspection"
                        />
                    </Field>
                    <Field
                        label="Frequency type"
                        error={errors.frequency_type}
                    >
                        <Select
                            value={data.frequency_type}
                            onChange={(event) =>
                                setData(
                                    'frequency_type',
                                    event.target.value as
                                        | 'calendar'
                                        | 'meter',
                                )
                            }
                        >
                            <option value="calendar">Calendar based</option>
                            <option value="meter">Meter based</option>
                        </Select>
                    </Field>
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
                        label="Interval value"
                        error={errors.interval_value}
                        required
                    >
                        <Input
                            type="number"
                            min="1"
                            value={data.interval_value}
                            onChange={(event) =>
                                setData(
                                    'interval_value',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Interval unit"
                        error={errors.interval_unit}
                    >
                        <Select
                            value={data.interval_unit}
                            onChange={(event) =>
                                setData('interval_unit', event.target.value)
                            }
                        >
                            <option value="days">Days</option>
                            <option value="weeks">Weeks</option>
                            <option value="months">Months</option>
                            <option value="years">Years</option>
                            <option value="hours">Hours (meter)</option>
                        </Select>
                    </Field>
                    <Field
                        label="Next due"
                        error={errors.next_due_at}
                        hint="Required for calendar plans."
                    >
                        <Input
                            type="datetime-local"
                            value={data.next_due_at}
                            onChange={(event) =>
                                setData('next_due_at', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Estimated hours"
                        error={errors.estimated_hours}
                    >
                        <Input
                            type="number"
                            step="0.25"
                            min="0"
                            value={data.estimated_hours}
                            onChange={(event) =>
                                setData(
                                    'estimated_hours',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Instructions"
                        error={errors.instructions}
                        className="sm:col-span-2"
                    >
                        <Textarea
                            rows={4}
                            value={data.instructions}
                            onChange={(event) =>
                                setData('instructions', event.target.value)
                            }
                            placeholder="Checklist or procedure for the technician."
                        />
                    </Field>
                    <div className="sm:col-span-2">
                        <Checkbox
                            label="Plan is active"
                            checked={data.is_active}
                            onChange={(event) =>
                                setData('is_active', event.target.checked)
                            }
                        />
                    </div>
                </CardBody>
            </Card>

            <div className="flex items-center justify-end gap-2">
                <LinkButton href={cancelHref} variant="outline">
                    Cancel
                </LinkButton>
                <Button type="submit" disabled={processing}>
                    <Save className="h-4 w-4" />
                    {processing ? 'Saving…' : 'Save plan'}
                </Button>
            </div>
        </form>
    );
}
