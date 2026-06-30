import Link from "next/link";
import { LogoMark } from "./icons";

export function BrandLogo({
  href = "/",
  subtitle,
  compact = false,
}: {
  href?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="flex items-center gap-3 group">
      <LogoMark className="h-9 w-9 shrink-0 transition group-hover:scale-105" />
      {!compact ? (
        <div>
          <span className="block text-lg font-bold tracking-tight text-slate-900">
            OpenAssess
          </span>
          {subtitle ? (
            <span className="block text-xs font-medium text-slate-500">
              {subtitle}
            </span>
          ) : null}
        </div>
      ) : null}
    </Link>
  );
}
