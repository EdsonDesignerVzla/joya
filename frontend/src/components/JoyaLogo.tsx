'use client';

export function JoyaLogo({
  size = 'md',
  showSubtitle = false,
  darkOnLight = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  darkOnLight?: boolean;
}) {
  const widthClass = size === 'lg' ? 'w-56' : size === 'sm' ? 'w-28' : 'w-40';

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

  return (
    <div className="inline-flex flex-col items-center select-none">
      <img
        src={`${basePath}/logo-joya.png`}
        alt="Joya Colonial"
        width={480}
        height={107}
        loading="eager"
        decoding="async"
        className={`${widthClass} h-auto object-contain ${darkOnLight ? 'brightness-0' : ''}`}
      />
      {showSubtitle && (
        <span className="text-[11px] text-[#A99B8D] mt-2.5 tracking-wide">
          Sistema de Gestión Comercial
        </span>
      )}
    </div>
  );
}
