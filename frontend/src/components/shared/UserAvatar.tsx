import { cn, getInitials } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
};

export function UserAvatar({
  name,
  email,
  size = "md",
  className,
}: UserAvatarProps) {
  const initials = getInitials(name || email);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-accent font-semibold text-accent-foreground select-none",
        sizeClasses[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
