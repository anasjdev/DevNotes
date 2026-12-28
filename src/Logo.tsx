import type { SVGProps } from "react";

type LogoProps = SVGProps<SVGSVGElement>;

export default function Logo({ className, ...props }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="8"
        fill="var(--panel)"
        stroke="var(--line)"
      />
      <rect x="8" y="6.5" width="16" height="19" rx="1.25" fill="var(--text)" />
      <path d="M21.5 6.5h2.5v2.5z" fill="var(--faint)" />
      <rect x="11" y="12.5" width="9" height="1" rx="0.5" fill="var(--faint)" />
      <rect x="11" y="16" width="12" height="1" rx="0.5" fill="var(--faint)" />
      <rect x="11" y="19.5" width="7" height="1" rx="0.5" fill="var(--faint)" />
    </svg>
  );
}