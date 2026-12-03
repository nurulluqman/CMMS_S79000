import { useForm } from '@inertiajs/react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { FormEventHandler } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Field,
    Input,
    LinkButton,
    Select,
    Textarea,
} from '@/Components/ui';
import { LookupOption } from '@/types';

type SimpleAsset = { id: number; code: string; name: string };
type UserOption = { value: number; label: string; roles: string[] };
type PlanOption = {
    id: number;
    code: string;
    name: string;
    asset_id: number | null;
};

type WorkOrderFormData = {
    title: string;
    description: string;
    asset_id: number | '';
    maintenance_plan_id: number | '';
    type_id: number | '';
    status_id: number | '';
    priority_id: number | '';
    assigned_to: number | '';
    supervisor_id: number | '';
    scheduled_start: string;
    scheduled_end: string;
    downtime_minutes: number | '';
    tasks: Array<{ description: string }>;
};

export default function WorkOrderForm({
    workOrder,
    options,
    assets,
    users,
    plans,
    cancelHref,
}: {
    workOrder?: Partial<WorkOrderFormData> & { id?: number };
    options: {
        statuses: LookupOption[];
        priorities: LookupOption[];
        types: LookupOption[];
    };
    assets: SimpleAsset[];
    users: UserOption[];
    plans: PlanOption[];
    cancelHref: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<WorkOrderFormData>({
            title: workOrder?.title ?? '',
            description: workOrder?.description ?? '',
            asset_id: workOrder?.asset_id ?? '',
            maintenance_plan_id: workOrder?.maintenance_plan_id ?? '',
            type_id: workOrder?.type_id ?? '',
            status_id: workOrder?.status_id ?? '',
            priority_id: workOrder?.priority_id ?? '',
            assigned_to: workOrder?.assigned_to ?? '',
            supervisor_id: workOrder?.supervisor_id ?? '',
            scheduled_start: workOrder?.scheduled_start ?? '',
            scheduled_end: workOrder?.scheduled_end ?? '',
            downtime_minutes: workOrder?.downtime_minutes ?? 0,
            tasks: workOrder?.tasks ?? [],
        });

    const isEdit = Boolean(workOrder?.id);

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(`/work-orders/${workOrder?.id}`);
        } else {
            post('/work-orders');
        }
    };

    const renderOptions = (items: LookupOption[]) => (
        <>
            <option value="">Select…</option>
            {items.map((item) => (
                <option key={item.value} value={item.value}>
                    {item.code ? `${item.code} · ${item.label}` : item.label}
                </option>
            ))}
        </>
    );

    const updateTask = (index: number, description: string) => {
        const tasks = [...data.tasks];
        tasks[index] = { description };
        setData('tasks', tasks);
    };

    const addTask = () => {
        setData('tasks', [...data.tasks, { description: '' }]);
    };

    const removeTask = (index: number) => {
        setData(
            'tasks',
            data.tasks.filter((_, taskIndex) => taskIndex !== index),
        );
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader
                    title="Job details"
                    description="What needs to be done and on which asset"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field
                        label="Work order title"
                        error={errors.title}
                        required
                        className="sm:col-span-2"
                    >
                        <Input
                            value={data.title}
                            onChange={(event) =>
                                setData('title', event.target.value)
                            }
                            placeholder="Crane 01 hydraulic leak"
                        />
                    </Field>
                    <Field
                        label="Description"
                        error={errors.description}
                        className="sm:col-span-2"
                    >
                        <Textarea
                            rows={4}
                            value={data.description}
                            onChange={(event) =>
                                setData('description', event.target.value)
                            }
                            placeholder="Describe the fault, scope of work and safety requirements."
                        />
                    </Field>
                    <Field label="Asset" error={errors.asset_id}>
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
                    <Field
                        label="Maintenance plan"
                        error={errors.maintenance_plan_id}
                        hint="Optional — link this job to a PM plan."
                    >
                        <Select
                            value={data.maintenance_plan_id}
                            onChange={(event) =>
                                setData(
                                    'maintenance_plan_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">Not linked</option>
                            {plans.map((plan) => (
                                <option key={plan.id} value={plan.id}>
                                    {plan.code} · {plan.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Type" error={errors.type_id}>
                        <Select
                            value={data.type_id}
                            onChange={(event) =>
                                setData(
                                    'type_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.types)}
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
                            {renderOptions(options.priorities)}
                        </Select>
                    </Field>
                    <Field label="Status" error={errors.status_id}>
                        <Select
                            value={data.status_id}
                            onChange={(event) =>
                                setData(
                                    'status_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.statuses)}
                        </Select>
                    </Field>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Scheduling & assignment"
                    description="Who will do the work and when"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="Assigned technician" error={errors.assigned_to}>
                        <Select
                            value={data.assigned_to}
                            onChange={(event) =>
                                setData(
                                    'assigned_to',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">Unassigned</option>
                            {users.map((user) => (
                                <option key={user.value} value={user.value}>
                                    {user.label}
                                    {user.roles.length
                                        ? ` · ${user.roles.join(', ')}`
                                        : ''}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Supervisor" error={errors.supervisor_id}>
                        <Select
                            value={data.supervisor_id}
                            onChange={(event) =>
                                setData(
                                    'supervisor_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">None</option>
                            {users.map((user) => (
                                <option key={user.value} value={user.value}>
                                    {user.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field
                        label="Scheduled start"
                        error={errors.scheduled_start}
                    >
                        <Input
                            type="datetime-local"
                            value={data.scheduled_start}
                            onChange={(event) =>
                                setData(
                                    'scheduled_start',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field label="Scheduled end" error={errors.scheduled_end}>
                        <Input
                            type="datetime-local"
                            value={data.scheduled_end}
                            onChange={(event) =>
                                setData('scheduled_end', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Downtime (minutes)"
                        error={errors.downtime_minutes}
                    >
                        <Input
                            type="number"
                            min="0"
                            value={data.downtime_minutes}
                            onChange={(event) =>
                                setData(
                                    'downtime_minutes',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                </CardBody>
            </Card>

            {!isEdit && (
                <Card>
                    <CardHeader
                        title="Task checklist"
                        description="Optional steps for the technician"
                        action={
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={addTask}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Add task
                            </Button>
                        }
                    />
                    <CardBody className="space-y-3">
                        {data.tasks.length === 0 && (
                            <p className="text-xs text-slate-500">
                                No tasks added. You can add tasks after creating
                                the work order.
                            </p>
                        )}
                        {data.tasks.map((task, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <span className="w-6 text-center text-xs font-semibold text-slate-400">
                                    {index + 1}
                                </span>
                                <Input
                                    value={task.description}
                                    onChange={(event) =>
                                        updateTask(index, event.target.value)
                                    }
                                    placeholder="Describe the task step"
                                />
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => removeTask(index)}
                                >
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                            </div>
                        ))}
                    </CardBody>
                </Card>
            )}

            <div className="flex items-center justify-end gap-2">
                <LinkButton href={cancelHref} variant="outline">
                    Cancel
                </LinkButton>
                <Button type="submit" disabled={processing}>
                    <Save className="h-4 w-4" />
                    {processing ? 'Saving…' : 'Save work order'}
                </Button>
            </div>
        </form>
    );
}
