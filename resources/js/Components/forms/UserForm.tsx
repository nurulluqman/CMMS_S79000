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
} from '@/Components/ui';
import { LookupOption } from '@/types';

type UserFormData = {
    name: string;
    email: string;
    employee_no: string;
    phone: string;
    yard_id: number | '';
    department_id: number | '';
    roles: string[];
    is_active: boolean;
    password: string;
    password_confirmation: string;
};

export default function UserForm({
    user,
    options,
    cancelHref,
}: {
    user?: {
        id: number;
        name: string;
        email: string;
        employee_no: string | null;
        phone: string | null;
        yard_id: number | null;
        department_id: number | null;
        roles: string[];
        is_active: boolean;
    };
    options: {
        roles: string[];
        yards: LookupOption[];
        departments: LookupOption[];
    };
    cancelHref: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<UserFormData>({
            name: user?.name ?? '',
            email: user?.email ?? '',
            employee_no: user?.employee_no ?? '',
            phone: user?.phone ?? '',
            yard_id: user?.yard_id ?? '',
            department_id: user?.department_id ?? '',
            roles: user?.roles ?? [],
            is_active: user?.is_active ?? true,
            password: '',
            password_confirmation: '',
        });

    const isEdit = Boolean(user?.id);

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(`/settings/users/${user?.id}`);
        } else {
            post('/settings/users');
        }
    };

    const toggleRole = (role: string) => {
        setData(
            'roles',
            data.roles.includes(role)
                ? data.roles.filter((item) => item !== role)
                : [...data.roles, role],
        );
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader
                    title="Account details"
                    description="Identity and contact information"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Ahmad bin Ali"
                        />
                    </Field>
                    <Field label="Email address" error={errors.email} required>
                        <Input
                            type="email"
                            value={data.email}
                            onChange={(event) =>
                                setData('email', event.target.value)
                            }
                            placeholder="name@aab.test"
                        />
                    </Field>
                    <Field label="Employee number" error={errors.employee_no}>
                        <Input
                            value={data.employee_no}
                            onChange={(event) =>
                                setData('employee_no', event.target.value)
                            }
                            placeholder="AAB-0009"
                        />
                    </Field>
                    <Field label="Phone" error={errors.phone}>
                        <Input
                            value={data.phone}
                            onChange={(event) =>
                                setData('phone', event.target.value)
                            }
                            placeholder="+60 12-345 6789"
                        />
                    </Field>
                    <Field label="Yard" error={errors.yard_id}>
                        <Select
                            value={data.yard_id}
                            onChange={(event) =>
                                setData(
                                    'yard_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">Select yard…</option>
                            {options.yards.map((yard) => (
                                <option key={yard.value} value={yard.value}>
                                    {yard.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Department" error={errors.department_id}>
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
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Access & roles"
                    description="Roles determine what the user can access"
                />
                <CardBody className="space-y-5">
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {options.roles.map((role) => (
                            <label
                                key={role}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                                <input
                                    type="checkbox"
                                    checked={data.roles.includes(role)}
                                    onChange={() => toggleRole(role)}
                                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                                />
                                {role}
                            </label>
                        ))}
                    </div>
                    {errors.roles && (
                        <p className="text-xs font-medium text-red-600">
                            {errors.roles}
                        </p>
                    )}
                    <Checkbox
                        label="Account is active"
                        checked={data.is_active}
                        onChange={(event) =>
                            setData('is_active', event.target.checked)
                        }
                    />
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title={isEdit ? 'Reset password' : 'Password'}
                    description={
                        isEdit
                            ? 'Leave blank to keep the current password.'
                            : 'Minimum eight characters.'
                    }
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field
                        label={isEdit ? 'New password' : 'Password'}
                        error={errors.password}
                        required={!isEdit}
                    >
                        <Input
                            type="password"
                            value={data.password}
                            onChange={(event) =>
                                setData('password', event.target.value)
                            }
                            autoComplete="new-password"
                        />
                    </Field>
                    <Field
                        label="Confirm password"
                        error={errors.password_confirmation}
                        required={!isEdit}
                    >
                        <Input
                            type="password"
                            value={data.password_confirmation}
                            onChange={(event) =>
                                setData(
                                    'password_confirmation',
                                    event.target.value,
                                )
                            }
                            autoComplete="new-password"
                        />
                    </Field>
                </CardBody>
            </Card>

            <div className="flex items-center justify-end gap-2">
                <LinkButton href={cancelHref} variant="outline">
                    Cancel
                </LinkButton>
                <Button type="submit" disabled={processing}>
                    <Save className="h-4 w-4" />
                    {processing
                        ? 'Saving…'
                        : isEdit
                          ? 'Save changes'
                          : 'Create user'}
                </Button>
            </div>
        </form>
    );
}
