import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/app/hooks";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setActiveOrganizationId } from "@/features/workspace/workspaceSlice";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { cn } from "@/lib/utils";

export function OrganizationSwitcher() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { organizations, activeOrganization, isLoading } =
    useActiveOrganization();

  const handleSelect = (organizationId: string) => {
    dispatch(setActiveOrganizationId(organizationId));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="max-w-[210px] justify-between gap-2"
          aria-label="Select active organization"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {isLoading
                ? "Loading..."
                : activeOrganization
                  ? activeOrganization.name
                  : "No organization"}
            </span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.length === 0 ? (
          <div className="px-2 py-2 text-xs text-muted-foreground">
            You do not belong to any organization yet.
          </div>
        ) : (
          organizations.map((org) => {
            const isSelected = activeOrganization?.id === org.id;
            return (
              <DropdownMenuItem
                key={org.id}
                onClick={() => handleSelect(org.id)}
                className="justify-between"
              >
                <span className="truncate">{org.name}</span>
                <Check
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isSelected ? "opacity-100 text-primary" : "opacity-0",
                  )}
                />
              </DropdownMenuItem>
            );
          })
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/organizations?new=1")}>
          <Plus className="h-4 w-4" />
          New organization
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
