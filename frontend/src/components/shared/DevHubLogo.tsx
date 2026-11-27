import { useId } from "react";
import { cn } from "@/lib/utils";

interface DevHubLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const iconSizeMap = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
  lg: "h-12 w-12",
};

const wordmarkSizeMap = {
  sm: "text-base",
  md: "text-xl",
  lg: "text-3xl",
};

export function DevHubLogoMark({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const outerGradId = `dh-outer-${uid}`;
  const foldGradId = `dh-fold-${uid}`;
  const shadowGradId = `dh-shadow-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 text-foreground", className)}
    >
      <defs>
        <linearGradient
          id={outerGradId}
          x1="12"
          y1="12"
          x2="86"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="45%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>

        <linearGradient
          id={foldGradId}
          x1="10"
          y1="88"
          x2="44"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>

        <linearGradient
          id={shadowGradId}
          x1="34"
          y1="70"
          x2="20"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E1B4B" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Main D ribbon */}
      <path
        d="M14 14 H50 C76 14 92 29 92 50 C92 71 76 86 50 86 H14 L38 69 H49 C64 69 73 61 73 50 C73 39 64 31 49 31 H14 V14 Z"
        fill={`url(#${outerGradId})`}
      />

      {/* Top-left inner bevel accent */}
      <path
        d="M14 31 H27 L40 44 L36 47 L14 31 Z"
        fill="#4C1D95"
        opacity="0.35"
      />

      {/* Fold depth shadow under bottom-left ribbon */}
      <path d="M14 86 L40 69 L50 69 L28 86 H14 Z" fill={`url(#${shadowGradId})`} />

      {/* Bottom-left diagonal folded ribbon */}
      <path
        d="M14 86 V65 L37 44 L44 51 L26 70 L14 86 Z"
        fill={`url(#${foldGradId})`}
      />

      {/* Crisp code tag inside negative space */}
      <path
        d="M42 46 L35.5 50.5 L42 55 M56 46 L62.5 50.5 L56 55 M51.5 44 L46.5 57"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DevHubLogo({
  size = "sm",
  showWordmark = true,
  showTagline = false,
  className,
}: DevHubLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <DevHubLogoMark className={iconSizeMap[size]} />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div
            className={cn(
              "font-bold tracking-tight",
              wordmarkSizeMap[size],
            )}
          >
            <span className="text-foreground">Dev</span>{" "}
            <span className="bg-gradient-to-r from-[#A855F7] via-[#7C3AED] to-[#3B82F6] bg-clip-text text-transparent">
              Hub
            </span>
          </div>

          {showTagline && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
              <span>Plan</span>
              <span aria-hidden="true" className="text-[#8B5CF6]">
                •
              </span>
              <span>Collaborate</span>
              <span aria-hidden="true" className="text-[#6366F1]">
                •
              </span>
              <span>Deliver</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
