import { cn, getInitials } from "@/lib";

interface AvatarProps {
  name?: string;
  initials?: string;
  size?: "sm" | "md" | "lg";
  tone?: "forest" | "lime";
  className?: string;
}

const SIZE_MAP = {
  sm: "size-8 text-xs",
  md: "size-10 text-xs sm:size-11",
  lg: "size-12 text-sm",
};

export function Avatar({ name, initials, size = "md", tone = "forest", className }: AvatarProps) {
  const display = initials ?? (name ? getInitials(name) : "TB");
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full border font-medium select-none",
        tone === "lime" ? "border-lime-ring/50 bg-lime text-ink" : "border-forest/15 bg-forest text-lime",
        SIZE_MAP[size],
        className,
      )}
    >
      {display}
    </span>
  );
}
