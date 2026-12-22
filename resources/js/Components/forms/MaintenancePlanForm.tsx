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
    frequency_type: 'calendar' | 'meter' | 'dual';
    interval_value: number | '';
    interval_unit: string;
    last_done_at: string;
    last_meter: number | '';
    meter_interval_hours: number | '';
    priority_id: number | '';
    estimated_hours: number | '';
    instructions: string;
    source_label: string;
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
            last_done_at: plan?.last_done_at ?? '',
            last_meter: plan?.last_meter ?? '',
            meter_interval_hours: plan?.meter_interval_hours ?? '',
            priority_id: plan?.priority_id ?? '',
            estimated_hours: plan?.estimated_hours ?? 2,
            instructions: plan?.instructions ?? '',
            source_label: plan?.source_label ?? 'Synthetic teaching scenario',
            is_active: plan?.is_active ?? true,
        });

    const frequency = data.frequency_type;
    const usesCalendar = frequency === 'calendar' || frequency === 'dual';
    const usesMeter = frequency === 'meter' || frequency === 'dual';

    const changeFrequency = (value: 'calendar' | 'meter' | 'dual') => {
        setData({
            ...data,
            frequency_type: value,
            interval_unit:
                value === 'meter'
                    ? 'hours'
                    : data.interval_unit === 'hours'
                      ? 'days'
                      : data.interval_unit,
            meter_interval_hours:
                value === 'dual' ? data.meter_interval_hours : '',
            last_meter: value === 'calendar' ? '' : data.last_meter,
            last_done_at: value === 'meter' ? '' : data.last_done_at,
        });
    };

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
                    description="What is maintained, how often, and the baseline used by the due engine"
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
                                changeFrequency(
                                    event.target.value as
                                        | 'calendar'
                                        | 'meter'
                                        | 'dual',
                                )
                            }
                        >
                            <option value="calendar">Calendar based</option>
                            <option value="meter">Running-hour based</option>
                            <option value="dual">
                                Dual trigger (calendar OR running hours)
                            </option>
                        </Select>
                    </Field>
                    <Field label="Priority" error={errors.priority_id}>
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
                        label={
                            frequency === 'meter'
                                ? 'Running-hour interval'
                                : 'Calendar interval'
                        }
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
                        hint="Calendar and dual plans use days, weeks, months or years; running-hour plans use hours."
                    >
                        <Select
                            value={data.interval_unit}
                            onChange={(event) =>
                                setData('interval_unit', event.target.value)
                            }
                        >
                            {frequency === 'meter' ? (
                                <option value="hours">Hours</option>
                            ) : (
                                <>
                                    <option value="days">Days</option>
                                    <option value="weeks">Weeks</option>
                                    <option value="months">Months</option>
                                    <option value="years">Years</option>
                                </>
                            )}
                        </Select>
                    </Field>
                    {frequency === 'dual' && (
                        <Field
                            label="Running-hour interval (hours)"
                            error={errors.meter_interval_hours}
                            hint="The dual plan is due when either trigger reaches its threshold."
                            required
                        >
                            <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={data.meter_interval_hours}
                                onChange={(event) =>
                                    setData(
                                        'meter_interval_hours',
                                        event.target.value === ''
                                            ? ''
                                            : Number(event.target.value),
                                    )
                                }
                            />
                        </Field>
                    )}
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
                        label="Source label"
                        error={errors.source_label}
                        hint="State clearly when data is synthetic teaching material."
                        className="sm:col-span-2"
                    >
                        <Input
                            value={data.source_label}
                            onChange={(event) =>
                                setData('source_label', event.target.value)
                            }
                            placeholder="Synthetic teaching scenario"
                        />
                    </Field>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Baseline"
                    description="Required for active plans. Baseline values change only when a linked work order is closed."
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    {usesCalendar && (
                        <Field
                            label="Last completion date (baseline)"
                            error={errors.last_done_at}
                            hint="Calendar due date = baseline + calendar interval."
                            required={data.is_active}
                        >
                            <Input
                                type="datetime-local"
                                value={data.last_done_at}
                                onChange={(event) =>
                                    setData(
                                        'last_done_at',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    )}
                    {usesMeter && (
                        <Field
                            label="Last meter baseline (hours)"
                            error={errors.last_meter}
                            hint="Due when asset current meter reaches baseline + interval."
                            required={data.is_active}
                        >
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={data.last_meter}
                                onChange={(event) =>
                                    setData(
                                        'last_meter',
                                        event.target.value === ''
                                            ? ''
                                            : Number(event.target.value),
                                    )
                                }
                            />
                        </Field>
                    )}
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
