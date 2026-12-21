import type { ReactNode } from 'react';

type EmptyIllustration = 'sites' | 'search' | 'inbox' | 'layers' | 'activity';

function IsometricLineArt({ kind }: { kind: EmptyIllustration }) {
  return (
    <svg
      width="88"
      height="64"
      viewBox="0 0 88 64"
      fill="none"
      aria-hidden="true"
      className="text-muted-foreground/55"
    >
      {kind === 'sites' && (
        <>
          <path d="M44 8L74 22L44 36L14 22L44 8Z" stroke="currentColor" strokeWidth="1" />
          <path d="M14 22V40L44 54L74 40V22" stroke="currentColor" strokeWidth="1" />
          <path d="M44 36V54" stroke="currentColor" strokeWidth="1" />
          <path d="M29 15L59 29" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
        </>
      )}
      {kind === 'search' && (
        <>
          <circle cx="38" cy="28" r="15" stroke="currentColor" strokeWidth="1" />
          <path d="M49 39L64 54" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M31 28H45" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
          <path d="M18 52H36" stroke="currentColor" strokeWidth="1" opacity="0.5" />
        </>
      )}
      {kind === 'inbox' && (
        <>
          <path d="M16 24L44 12L72 24L72 44L44 54L16 44Z" stroke="currentColor" strokeWidth="1" />
          <path d="M16 24L44 36L72 24" stroke="currentColor" strokeWidth="1" />
          <path d="M44 36V54" stroke="currentColor" strokeWidth="1" opacity="0.6" />
        </>
      )}
      {kind === 'layers' && (
        <>
          <path d="M44 10L70 21L44 32L18 21L44 10Z" stroke="currentColor" strokeWidth="1" />
          <path d="M18 32L44 43L70 32" stroke="currentColor" strokeWidth="1" />
          <path d="M18 42L44 53L70 42" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        </>
      )}
      {kind === 'activity' && (
        <>
          <path d="M12 44H76" stroke="currentColor" strokeWidth="1" />
          <path
            d="M16 38L30 30L42 35L56 18L72 24"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="56" cy="18" r="2.5" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function EmptyState({
  illustration = 'layers',
  title,
  description,
  action,
}: {
  illustration?: EmptyIllustration;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-3">
      <IsometricLineArt kind={illustration} />
      <div className="flex flex-col gap-1 max-w-sm">
        <p className="text-[13px] font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
