export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Subtle dark/light adaptive rounded backing */}
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="8"
          className="fill-slate-900 dark:fill-[#111722] stroke-amber-500/50 dark:stroke-amber-400/50"
          strokeWidth="1.5"
        />
        {/* Isometric city block base shadow */}
        <polygon points="18,30 7,24.5 18,19 29,24.5" fill="#06B6D4" fillOpacity="0.18" />
        {/* Left face */}
        <polygon points="9,15 18,19.5 18,28.5 9,24" fill="#06B6D4" />
        {/* Right face */}
        <polygon points="18,19.5 27,15 27,24 18,28.5" fill="#1E293B" />
        <polygon points="18,19.5 27,15 27,24 18,28.5" fill="#8B5CF6" fillOpacity="0.48" />
        {/* Top isometric roof */}
        <polygon points="18,10.5 27,15 18,19.5 9,15" fill="#F59E0B" />
        {/* Circuit trace & glowing node */}
        <line x1="18" y1="15" x2="18" y2="8" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="18" y1="15" x2="12.5" y2="17.8" stroke="#0B1120" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="18" y1="15" x2="23.5" y2="17.8" stroke="#0B1120" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="18" cy="7.5" r="2.6" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.2" />
      </svg>
      <span className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
        CodeCity <span className="text-amber-600 dark:text-amber-400 font-bold">3D</span>
      </span>
    </span>
  );
}
