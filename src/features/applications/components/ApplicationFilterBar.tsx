import { Search, X } from "lucide-react";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface ApplicationFilterBarProps {
    interest: string;
    role: string;
    status: string;
    onFilterChange: (filters: { interest?: string; role?: string; status?: string }) => void;
}

export function ApplicationFilterBar({
    interest,
    role,
    status,
    onFilterChange,
}: ApplicationFilterBarProps) {
    return (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-3xl">
            <div className="flex-1 min-w-0">
                <InputGroup className="h-9 bg-card border-border/70">
                    <InputGroupAddon align="inline-start">
                        <Search className="size-4 text-muted-foreground" />
                    </InputGroupAddon>
                    <InputGroupInput
                        type="search"
                        placeholder="Search candidates by name or domain..."
                        value={interest}
                        onChange={(e) => onFilterChange({ interest: e.target.value })}
                        aria-label="Search candidates by name or domain"
                        className="[&::-webkit-search-cancel-button]:hidden"
                    />
                    {interest && (
                        <InputGroupAddon align="inline-end">
                            <InputGroupButton
                                size="icon-xs"
                                onClick={() => onFilterChange({ interest: "" })}
                                aria-label="Clear search"
                            >
                                <X className="size-3.5" />
                            </InputGroupButton>
                        </InputGroupAddon>
                    )}
                </InputGroup>
            </div>
            <Select value={role} onValueChange={(val) => onFilterChange({ role: val })}>
                <SelectTrigger className="h-9 bg-card border-border/70 sm:w-[150px]">
                    <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="reviewer">Reviewer</SelectItem>
                </SelectContent>
            </Select>
            <Select value={status} onValueChange={(val) => onFilterChange({ status: val })}>
                <SelectTrigger className="h-9 bg-card border-border/70 sm:w-[150px]">
                    <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}
