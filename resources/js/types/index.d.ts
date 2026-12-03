export interface User {
    id: number;
    name: string;
    email: string;
    employee_no?: string | null;
    phone?: string | null;
    yard?: string | null;
    department?: string | null;
    roles: string[];
    permissions: string[];
    email_verified_at?: string | null;
}

export interface FlashProps {
    success?: string | null;
    error?: string | null;
}

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Paginated<T> = {
    data: T[];
    links: PaginationLink[];
    from: number | null;
    to: number | null;
    total: number;
    current_page: number;
    last_page: number;
};

export type LookupOption = {
    value: number;
    label: string;
    code?: string;
};

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    appName: string;
    auth: {
        user: User | null;
    };
    flash: FlashProps;
};
