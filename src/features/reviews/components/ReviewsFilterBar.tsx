import { Search, X } from 'lucide-react';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

interface ReviewsFilterBarProps {
    searchQuery: string;
    onSearchQueryChange: (val: string) => void;
    statusFilter: string;
    onStatusFilterChange: (val: string) => void;
}

export function ReviewsFilterBar({
    searchQuery,
    onSearchQueryChange,
    statusFilter,
    onStatusFilterChange,
}: ReviewsFilterBarProps) {
    return (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-muted/20 p-3 rounded-xl border border-border/60">
            <div className="flex-1 min-w-0">
                <InputGroup className="h-9 bg-card border-border/70">
                    <InputGroupAddon align="inline-start">
                        <Search className="size-4 text-muted-foreground" />
                    </InputGroupAddon>
                    <InputGroupInput
                        type="search"
                        placeholder="Search by manuscript ID or title..."
                        value={searchQuery}
                        onChange={(e) => onSearchQueryChange(e.target.value)}
                        aria-label="Search reviews by manuscript ID or title"
                        className="[&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchQuery && (
                        <InputGroupAddon align="inline-end">
                            <InputGroupButton
                                size="icon-xs"
                                onClick={() => onSearchQueryChange('')}
                                aria-label="Clear search"
                            >
                                <X className="size-3.5" />
                            </InputGroupButton>
                        </InputGroupAddon>
                    )}
                </InputGroup>
            </div>
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                <SelectTrigger className="h-9 bg-card border-border/70 sm:w-[200px]">
                    <SelectValue placeholder="All Records" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Records</SelectItem>
                    <SelectItem value="assigned">Invitation Sent</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="declined">Declined</SelectItem>
                    <SelectItem value="revoked">Revoked</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}
