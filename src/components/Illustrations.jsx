// Hand-drawn SVG illustrations. Inline, so they never fail to load.

function Crate({ x, y, w, h, color, tape = "rgba(255,255,255,.55)" }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={color} />
      <rect x={x} y={y} width={w} height={Math.min(7, h / 3)} rx="3" fill="#fff" opacity=".22" />
      <rect x={x + w / 2 - 2.5} y={y} width="5" height={h} fill={tape} opacity=".5" />
    </g>
  );
}

function Rack({ x }) {
  const post = "#7F89D1";
  const shelf = "#AEB6EE";
  return (
    <g>
      <rect x={x} y="86" width="7" height="160" rx="2" fill={post} />
      <rect x={x + 142} y="86" width="7" height="160" rx="2" fill={post} />
      <rect x={x} y="124" width="149" height="7" rx="2" fill={shelf} />
      <rect x={x} y="172" width="149" height="7" rx="2" fill={shelf} />
      <rect x={x} y="220" width="149" height="7" rx="2" fill={shelf} />
    </g>
  );
}

// Wide scene for the dark dashboard banner.
export function WarehouseHero({ className }) {
  return (
    <svg className={className} viewBox="0 0 440 262" fill="none" role="img" aria-label="Warehouse shelves with stock and an analytics card">
      <ellipse cx="220" cy="248" rx="205" ry="11" fill="#050A22" opacity=".3" />

      <Rack x="22" />
      <Rack x="268" />

      {/* left rack stock */}
      <Crate x="36" y="94" w="38" h="30" color="#818CF8" />
      <Crate x="78" y="100" w="30" h="24" color="#F59E0B" />
      <Crate x="112" y="92" w="40" h="32" color="#A78BFA" />
      <Crate x="36" y="142" w="50" h="30" color="#34D399" />
      <Crate x="92" y="148" w="34" h="24" color="#6366F1" />
      <Crate x="132" y="140" w="26" h="32" color="#F472B6" />
      <Crate x="38" y="192" w="32" h="28" color="#F59E0B" />
      <Crate x="76" y="188" w="46" h="32" color="#818CF8" />
      <Crate x="128" y="196" w="32" h="24" color="#34D399" />

      {/* right rack stock */}
      <Crate x="282" y="98" w="44" h="26" color="#6366F1" />
      <Crate x="332" y="92" w="34" h="32" color="#F472B6" />
      <Crate x="372" y="102" w="24" h="22" color="#F59E0B" />
      <Crate x="282" y="142" w="30" h="30" color="#A78BFA" />
      <Crate x="318" y="148" w="44" h="24" color="#34D399" />
      <Crate x="368" y="140" w="28" h="32" color="#818CF8" />
      <Crate x="284" y="190" w="44" h="30" color="#F59E0B" />
      <Crate x="336" y="196" w="28" h="24" color="#6366F1" />
      <Crate x="370" y="188" w="26" h="32" color="#A78BFA" />

      {/* pallet */}
      <rect x="176" y="230" width="90" height="9" rx="2" fill="#C99A5E" />
      <rect x="182" y="239" width="12" height="7" fill="#A97C46" />
      <rect x="248" y="239" width="12" height="7" fill="#A97C46" />
      <Crate x="180" y="196" w="42" h="34" color="#F59E0B" />
      <Crate x="224" y="196" w="38" h="34" color="#818CF8" />
      <Crate x="194" y="164" w="50" h="32" color="#A78BFA" />

      {/* floating analytics card */}
      <rect x="152" y="26" width="140" height="94" rx="14" fill="#000" opacity=".16" transform="translate(0 6)" />
      <rect x="152" y="26" width="140" height="94" rx="14" fill="#fff" />
      <rect x="166" y="40" width="46" height="6" rx="3" fill="#C7CCF0" />
      <rect x="166" y="54" width="70" height="12" rx="4" fill="#4F46E5" />
      <rect x="168" y="86" width="12" height="20" rx="3" fill="#C7CCF5" />
      <rect x="186" y="78" width="12" height="28" rx="3" fill="#A5ADF2" />
      <rect x="204" y="82" width="12" height="24" rx="3" fill="#8B93EC" />
      <rect x="222" y="70" width="12" height="36" rx="3" fill="#6366F1" />
      <path d="M240 98 C252 92 258 84 266 74 L278 62" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
      <path d="M270 62h8v8" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      <circle cx="292" cy="30" r="15" fill="#10B981" />
      <path d="m285 30 5 5 9-10" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Blob({ color = "#EEF0FF" }) {
  return <ellipse cx="120" cy="96" rx="98" ry="72" fill={color} />;
}

function Sparkles() {
  return (
    <g fill="#A5ADF2">
      <path d="M32 44l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
      <path d="M208 56l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F59E0B" />
      <circle cx="46" cy="126" r="3" />
      <circle cx="198" cy="132" r="4" fill="#C7CCF5" />
    </g>
  );
}

// Open box - no products
export function EmptyBoxes() {
  return (
    <svg viewBox="0 0 240 190" fill="none" role="img" aria-label="Empty box">
      <Blob />
      <Sparkles />
      <ellipse cx="120" cy="158" rx="62" ry="8" fill="#C9CEF2" opacity=".7" />
      <path d="M68 92 54 66h52l8 26Z" fill="#818CF8" />
      <path d="M172 92 186 66h-52l-8 26Z" fill="#A5B4FC" />
      <rect x="68" y="90" width="104" height="64" rx="7" fill="#6366F1" />
      <rect x="68" y="90" width="104" height="16" rx="6" fill="#4F46E5" />
      <rect x="102" y="118" width="36" height="24" rx="4" fill="#fff" opacity=".92" />
      <rect x="108" y="124" width="24" height="3.5" rx="1.75" fill="#C7CCF5" />
      <rect x="108" y="131" width="16" height="3.5" rx="1.75" fill="#C7CCF5" />
      <g transform="rotate(-12 96 52)">
        <rect x="80" y="34" width="32" height="38" rx="5" fill="#fff" stroke="#C7CCF5" strokeWidth="2" />
        <rect x="86" y="42" width="18" height="3.5" rx="1.75" fill="#A5ADF2" />
        <rect x="86" y="50" width="12" height="3.5" rx="1.75" fill="#C7CCF5" />
      </g>
      <circle cx="152" cy="52" r="13" fill="#F59E0B" />
      <path d="M152 46v12M146 52h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Receipt - no sales
export function EmptySales() {
  return (
    <svg viewBox="0 0 240 190" fill="none" role="img" aria-label="Empty receipt">
      <Blob />
      <Sparkles />
      <ellipse cx="120" cy="164" rx="52" ry="7" fill="#C9CEF2" opacity=".7" />
      <path d="M82 28h76a6 6 0 0 1 6 6v118l-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6V34a6 6 0 0 1 6-6Z" fill="#fff" stroke="#C7CCF5" strokeWidth="2.5" />
      <rect x="96" y="46" width="48" height="7" rx="3.5" fill="#6366F1" />
      <rect x="96" y="66" width="68" height="5" rx="2.5" fill="#E0E4FF" />
      <rect x="96" y="80" width="56" height="5" rx="2.5" fill="#E0E4FF" />
      <rect x="96" y="94" width="62" height="5" rx="2.5" fill="#E0E4FF" />
      <rect x="96" y="116" width="30" height="8" rx="4" fill="#A5ADF2" />
      <rect x="132" y="116" width="26" height="8" rx="4" fill="#4F46E5" />
      <circle cx="170" cy="48" r="17" fill="#F59E0B" />
      <text x="170" y="55" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="sans-serif">$</text>
    </svg>
  );
}

// Magnifier - no search results
export function EmptySearch() {
  return (
    <svg viewBox="0 0 240 190" fill="none" role="img" aria-label="No results">
      <Blob />
      <Sparkles />
      <ellipse cx="116" cy="162" rx="48" ry="7" fill="#C9CEF2" opacity=".7" />
      <circle cx="108" cy="86" r="38" fill="#fff" stroke="#6366F1" strokeWidth="9" />
      <path d="m137 115 28 28" stroke="#4F46E5" strokeWidth="11" strokeLinecap="round" />
      <path d="M92 86h32" stroke="#C7CCF5" strokeWidth="6" strokeLinecap="round" />
      <path d="M99 100h18" stroke="#E0E4FF" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

// Everything is fine - no alerts
export function AllGood() {
  return (
    <svg viewBox="0 0 240 190" fill="none" role="img" aria-label="All stocked">
      <Blob color="#E6F7F0" />
      <ellipse cx="120" cy="160" rx="64" ry="8" fill="#BFE8D6" opacity=".8" />
      <rect x="62" y="108" width="116" height="7" rx="3" fill="#8FD6B8" />
      <rect x="62" y="150" width="116" height="7" rx="3" fill="#8FD6B8" />
      <rect x="70" y="80" width="34" height="28" rx="4" fill="#34D399" />
      <rect x="110" y="86" width="26" height="22" rx="4" fill="#10B981" />
      <rect x="142" y="76" width="28" height="32" rx="4" fill="#6EE7B7" />
      <rect x="72" y="122" width="40" height="28" rx="4" fill="#10B981" />
      <rect x="118" y="126" width="30" height="24" rx="4" fill="#34D399" />
      <circle cx="170" cy="50" r="22" fill="#10B981" />
      <path d="m160 50 7 7 14-15" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const MAP = {
  boxes: EmptyBoxes,
  sales: EmptySales,
  search: EmptySearch,
  good: AllGood,
};

export default function Illustration({ name, className }) {
  const Component = MAP[name] || EmptyBoxes;
  return (
    <div className={className}>
      <Component />
    </div>
  );
}
