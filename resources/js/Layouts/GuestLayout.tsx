import { Link } from '@inertiajs/react';
import { Anchor, ShieldCheck } from 'lucide-react';
import { PropsWithChildren } from 'react';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(20,184,166,0.22),transparent_40%),radial-gradient(circle_at_85%_90%,rgba(14,116,144,0.22),transparent_45%)]" />
            <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px]" />

            <div className="relative w-full max-w-md">
                <Link
                    href="/"
                    className="mb-6 flex items-center justify-center gap-3"
                >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-white shadow-lg shadow-teal-500/30">
                        <Anchor className="h-6 w-6" />
                    </span>
                    <span className="text-left">
                        <span className="block text-lg font-bold tracking-tight text-white">
                            AAB Shipyard
                        </span>
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.25em] text-teal-300">
                            Computerised Maintenance
                        </span>
                    </span>
                </Link>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white px-6 py-6 shadow-2xl sm:px-8 sm:py-8">
                    {children}
                </div>

                <Link
                    href="/login"
                    className="mt-5 block text-center text-sm font-medium text-slate-400 transition hover:text-teal-300"
                >
                    Back to sign in
                </Link>

                <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Authorised AAB Shipyard personnel only
                </p>
            </div>
        </div>
    );
}
