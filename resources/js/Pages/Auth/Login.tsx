import { Head, Link, useForm } from '@inertiajs/react';
import {
    Anchor,
    ArrowRight,
    Eye,
    EyeOff,
    Lock,
    Mail,
    ShieldCheck,
    Wrench,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { cn } from '@/lib/utils';

const demoAccounts = [
    {
        role: 'Chief Engineer',
        email: 'admin@aab.test',
        badge: 'bg-teal-100 text-teal-800 ring-teal-200',
    },
    {
        role: 'Technician',
        email: 'user@aab.test',
        badge: 'bg-blue-100 text-blue-800 ring-blue-200',
    },
    {
        role: 'Viewer',
        email: 'viewer@aab.test',
        badge: 'bg-violet-100 text-violet-800 ring-violet-200',
    },
];

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });
    const [showPassword, setShowPassword] = useState(false);

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Sign in" />

            <div className="grid min-h-screen bg-slate-50 lg:grid-cols-[1.1fr_1fr]">
                {/* Brand panel */}
                <div className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.28),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(14,116,144,0.25),transparent_45%)]" />
                    <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px]" />

                    <div className="relative z-10 p-10 xl:p-14">
                        <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-white shadow-lg shadow-teal-500/30">
                                <Anchor className="h-6 w-6" />
                            </span>
                            <div>
                                <p className="text-lg font-bold tracking-tight text-white">
                                    AAB Shipyard
                                </p>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-teal-300">
                                    Computerised Maintenance
                                </p>
                            </div>
                        </div>

                        <div className="mt-20 max-w-lg">
                            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">
                                Maintenance operations
                            </p>
                            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
                                Keep every asset
                                <br />
                                <span className="text-teal-300">
                                    seaworthy.
                                </span>
                            </h1>
                            <p className="mt-5 text-base leading-relaxed text-slate-200">
                                Plan preventive maintenance, dispatch work
                                orders, control spare parts and audit every
                                action across the yard.
                            </p>
                        </div>

                        <div className="mt-12 grid max-w-lg gap-3 sm:grid-cols-2">
                            {[
                                {
                                    icon: Wrench,
                                    title: 'Work orders',
                                    text: 'Assign, track and close jobs',
                                },
                                {
                                    icon: ShieldCheck,
                                    title: 'Role-based access',
                                    text: 'Chief Engineer, Technician and Viewer',
                                },
                            ].map((feature) => (
                                <div
                                    key={feature.title}
                                    className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                                >
                                    <feature.icon className="h-5 w-5 text-teal-300" />
                                    <p className="mt-2 text-sm font-semibold text-white">
                                        {feature.title}
                                    </p>
                                    <p className="text-sm text-slate-200">
                                        {feature.text}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative z-10 border-t border-white/10 p-10 xl:p-14">
                        <p className="text-xs text-slate-300">
                            © {new Date().getFullYear()} AAB Shipyard. Demo
                            environment.
                        </p>
                    </div>
                </div>

                {/* Form panel */}
                <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
                    <div className="mx-auto w-full max-w-md">
                        <div className="mb-8 flex items-center gap-3 lg:hidden">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                                <Anchor className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="text-sm font-bold text-slate-900">
                                    AAB Shipyard
                                </p>
                                <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-600">
                                    CMMS
                                </p>
                            </div>
                        </div>

                        <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                            Sign in to your account
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                            Use your AAB Shipyard email and password to open the
                            maintenance workspace.
                        </p>

                        <div className="mt-6 rounded-xl border border-slate-300 bg-slate-50 p-4 shadow-sm">
                            <div>
                                <p className="text-sm font-bold text-slate-900">
                                    Demo accounts
                                </p>
                                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                                    Select a role to fill the email. Passwords
                                    are supplied privately and are not shown on
                                    this page.
                                </p>
                            </div>
                            <div className="mt-3 grid gap-2">
                                {demoAccounts.map((account) => {
                                    const selected = data.email === account.email;

                                    return (
                                        <button
                                            key={account.email}
                                            type="button"
                                            onClick={() =>
                                                setData('email', account.email)
                                            }
                                            aria-pressed={selected}
                                            aria-label={`Use demo email ${account.email} for ${account.role}`}
                                            className={cn(
                                                'group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600',
                                                selected
                                                    ? 'border-teal-500 bg-white shadow-sm ring-1 ring-teal-500/30'
                                                    : 'border-slate-300 bg-white hover:border-teal-400 hover:bg-teal-50/50',
                                            )}
                                        >
                                            <span className="min-w-0">
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset',
                                                        account.badge,
                                                    )}
                                                >
                                                    {account.role}
                                                </span>
                                                <span className="mt-1 block truncate font-mono text-sm font-semibold text-slate-900">
                                                    {account.email}
                                                </span>
                                            </span>
                                            <span
                                                className={cn(
                                                    'shrink-0 text-xs font-semibold',
                                                    selected
                                                        ? 'text-teal-700'
                                                        : 'text-slate-600 group-hover:text-teal-700',
                                                )}
                                            >
                                                {selected
                                                    ? 'Selected'
                                                    : 'Use email'}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {status && (
                            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-7 space-y-5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                                >
                                    Email address
                                </label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        autoComplete="username"
                                        autoFocus
                                        onChange={(event) =>
                                            setData(
                                                'email',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="you@aab.test"
                                        className="block w-full rounded-lg border border-slate-400 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 hover:border-slate-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-semibold text-slate-800"
                                    >
                                        Password
                                    </label>
                                    {canResetPassword && (
                                        <Link
                                            href={route('password.request')}
                                            className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                                        >
                                            Forgot password?
                                        </Link>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                                    <input
                                        id="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        name="password"
                                        value={data.password}
                                        autoComplete="current-password"
                                        onChange={(event) =>
                                            setData(
                                                'password',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Enter your password"
                                        className="block w-full rounded-lg border border-slate-400 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 hover:border-slate-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((value) => !value)
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Eye
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) =>
                                        setData(
                                            'remember',
                                            event.target.checked,
                                        )
                                    }
                                    className="h-4 w-4 rounded border-slate-400 text-teal-600 focus:ring-teal-500"
                                />
                                Remember me on this device
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-teal-300"
                            >
                                {processing ? 'Signing in…' : 'Sign in'}
                                {!processing && (
                                    <ArrowRight
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </form>

                        <div className="mt-8 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm leading-relaxed text-slate-700 shadow-sm">
                            <ShieldCheck
                                className="mt-0.5 h-5 w-5 shrink-0 text-teal-600"
                                aria-hidden="true"
                            />
                            <p>
                                Access is restricted to provisioned accounts. Use
                                the credentials issued by your administrator;
                                passwords are never displayed on this page.
                            </p>
                        </div>

                        <p className="mt-6 text-center text-xs text-slate-600">
                            Accounts are provisioned by the administrator. Public
                            registration is disabled.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
