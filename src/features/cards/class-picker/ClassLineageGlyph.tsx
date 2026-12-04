export function ClassLineageGlyph({ className }: { className: string | undefined }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" focusable="false">
    <path d="M6 24h10M16 24l9-9m-9 9 9 9m0-18 8-6m-8 6 8 0m-8 0 8 6m-8 12 8-6m-8 6h8m-8 0 8 6" />
    <circle data-tier="c1" cx="6" cy="24" r="3.4" />
    <circle data-tier="c2" cx="16" cy="24" r="3" />
    <circle data-tier="c2" cx="25" cy="15" r="2.8" />
    <circle data-tier="c2" cx="25" cy="33" r="2.8" />
    <circle data-tier="c3" cx="33" cy="9" r="2.4" />
    <circle data-tier="c3" cx="33" cy="15" r="2.4" />
    <circle data-tier="c3" cx="33" cy="21" r="2.4" />
    <circle data-tier="c3" cx="33" cy="27" r="2.4" />
    <circle data-tier="c3" cx="33" cy="33" r="2.4" />
    <circle data-tier="c3" cx="33" cy="39" r="2.4" />
  </svg>;
}
