import { usePage } from '@inertiajs/react';
import { ReactNode } from 'react';
import { PageProps } from '@/types';

export function useCan() {
    const { auth } = usePage<PageProps>().props;
    const permissions = auth.user?.permissions ?? [];

    return (permission: string | string[]): boolean => {
        if (Array.isArray(permission)) {
            return permission.some((item) => permissions.includes(item));
        }

        return permissions.includes(permission);
    };
}

export function Can({
    permission,
    children,
    fallback = null,
}: {
    permission: string | string[];
    children: ReactNode;
    fallback?: ReactNode;
}) {
    const can = useCan();

    return can(permission) ? <>{children}</> : <>{fallback}</>;
}
