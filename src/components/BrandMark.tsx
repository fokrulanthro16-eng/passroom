export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="512" height="512" rx="112" fill="var(--pr-accent)" />
      <rect x="128" y="108" width="256" height="296" rx="28" fill="#F7F6F2" />
      <rect x="128" y="216" width="256" height="20" fill="var(--pr-accent)" />
      <rect x="172" y="154" width="96" height="24" rx="12" fill="var(--pr-accent)" />
      <rect x="218" y="286" width="76" height="118" rx="14" fill="var(--pr-accent)" />
      <circle cx="272" cy="346" r="9" fill="#F7F6F2" />
    </svg>
  );
}
