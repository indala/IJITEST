'use client';

import { Search, X } from 'lucide-react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTransition, useState, useCallback } from 'react';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/components/ui/input-group';

interface SubmissionSearchProps {
    placeholder?: string;
    onLocalFilter?: (query: string) => void;
}

export default function SubmissionSearch({
    placeholder = "Search...",
    onLocalFilter
}: SubmissionSearchProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const [query, setQuery] = useState(searchParams.get('q') || '');

    const syncUrlQuery = useCallback((value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
            params.set('q', value);
        } else {
            params.delete('q');
        }

        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`, { scroll: false });
        });
    }, [pathname, searchParams, router]);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setQuery(val);
        if (onLocalFilter) {
            onLocalFilter(val);
        }
    }, [onLocalFilter]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            syncUrlQuery(query);
        }
    }, [query, syncUrlQuery]);

    const handleClear = useCallback(() => {
        setQuery('');
        if (onLocalFilter) {
            onLocalFilter('');
        }
        if (searchParams.get('q')) {
            syncUrlQuery('');
        }
    }, [onLocalFilter, searchParams, syncUrlQuery]);

    return (
        <InputGroup className="h-9 w-full bg-card border-border/70">
            <InputGroupAddon align="inline-start">
                <Search className={isPending ? 'size-4 text-primary animate-pulse' : 'size-4 text-muted-foreground'} />
            </InputGroupAddon>
            <InputGroupInput
                type="search"
                value={query}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                aria-label="Search submissions"
                className="[&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
                <InputGroupAddon align="inline-end">
                    <InputGroupButton
                        size="icon-xs"
                        onClick={handleClear}
                        aria-label="Clear search"
                    >
                        <X className="size-3.5" />
                    </InputGroupButton>
                </InputGroupAddon>
            )}
        </InputGroup>
    );
}
