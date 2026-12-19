import React from 'react';
import { PackagingPalette } from '../types';

interface ProductPackagingProps {
  palette: PackagingPalette;
  name: string;
  weight?: string;
  className?: string;
}

export const ProductPackaging: React.FC<ProductPackagingProps> = ({
  palette,
  name,
  weight,
  className = '',
}) => {
  if (palette.kind === 'pods') {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        {/* Ground shadow */}
        <div
          className="absolute -bottom-3 w-36 h-5 rounded-full blur-md opacity-30"
          style={{ backgroundColor: '#1F150F' }}
        />
        {/* Sleeve box */}
        <div
          className="relative w-32 h-44 rounded-lg shadow-xl overflow-hidden flex flex-col justify-between p-3 border border-white/15 transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:rotate-1"
          style={{
            background: `linear-gradient(135deg, ${palette.body} 0%, ${palette.bodyDark} 100%)`,
          }}
        >
          {/* Foil sheen */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent" />
          {/* Top header */}
          <div className="relative z-10 text-center pt-1">
            <div className="font-ruqaa text-2xl font-bold leading-none" style={{ color: palette.ink }}>
              أبو عوف
            </div>
            <div
              className="text-[8px] font-fraunces tracking-[0.2em] uppercase opacity-80 mt-0.5"
              style={{ color: palette.accent }}
            >
              CAPSULES
            </div>
          </div>
          {/* Middle capsule silhouettes */}
          <div className="relative z-10 flex items-center justify-center gap-1.5 my-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-6 h-7 rounded-t-full rounded-b-sm border border-white/25 shadow-inner"
                style={{
                  background: `linear-gradient(180deg, ${palette.accent} 0%, ${palette.bodyDark} 100%)`,
                  opacity: i === 1 ? 1 : 0.72,
                  transform: i === 1 ? 'scale(1.12)' : 'scale(0.95)',
                }}
              />
            ))}
          </div>
          {/* Bottom band */}
          <div
            className="relative z-10 rounded-md px-2 py-1.5 text-center shadow-sm"
            style={{ backgroundColor: palette.band, color: palette.bandInk }}
          >
            <div className="text-[10px] font-extrabold leading-tight line-clamp-1">
              {palette.badgeText}
            </div>
            <div className="text-[8px] font-semibold opacity-80 mt-0.5">
              {weight || '10 كبسولات'}
            </div>
          </div>
        </div>
        {/* Loose side capsule */}
        <div
          className="absolute -bottom-1 -left-2 w-8 h-9 rounded-t-full rounded-b-md shadow-lg border border-white/25 transition-transform duration-500 group-hover:translate-x-1"
          style={{
            background: `linear-gradient(135deg, ${palette.accent} 0%, ${palette.body} 70%, ${palette.bodyDark} 100%)`,
          }}
        >
          <div className="w-full h-1.5 rounded-b-sm absolute bottom-0 bg-white/30" />
        </div>
      </div>
    );
  }

  if (palette.kind === 'giftbox') {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div
          className="absolute -bottom-3 w-48 h-6 rounded-full blur-md opacity-35"
          style={{ backgroundColor: '#1F150F' }}
        />
        <div
          className="relative w-48 h-40 rounded-xl shadow-2xl overflow-hidden flex flex-col justify-between p-4 border-2 transition-transform duration-500 group-hover:-translate-y-1.5"
          style={{
            background: `linear-gradient(145deg, ${palette.body} 0%, ${palette.bodyDark} 100%)`,
            borderColor: palette.band,
          }}
        >
          {/* Decorative gold ribbon */}
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 opacity-90 shadow"
            style={{ background: `linear-gradient(90deg, ${palette.band}, ${palette.accent}, ${palette.band})` }}
          />
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-4 opacity-90 shadow"
            style={{ background: `linear-gradient(180deg, ${palette.band}, ${palette.accent}, ${palette.band})` }}
          />
          {/* Corner ornaments */}
          <div
            className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 rounded-tr-sm opacity-70"
            style={{ borderColor: palette.accent }}
          />
          <div
            className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 rounded-tl-sm opacity-70"
            style={{ borderColor: palette.accent }}
          />
          <div
            className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 rounded-br-sm opacity-70"
            style={{ borderColor: palette.accent }}
          />
          <div
            className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 rounded-bl-sm opacity-70"
            style={{ borderColor: palette.accent }}
          />

          {/* Center gold seal */}
          <div className="relative z-10 m-auto bg-[#21140C] border-2 px-4 py-2.5 rounded-2xl text-center shadow-xl" style={{ borderColor: palette.accent }}>
            <div className="font-ruqaa text-2xl font-bold leading-none" style={{ color: palette.accent }}>
              أبو عوف
            </div>
            <div className="text-[9px] font-bold tracking-wider mt-1" style={{ color: palette.ink }}>
              صندوق الهدايا الملكي
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Stand-up gusseted pouch (default for Turkish, Specialty, Flavored)
  const shortTitle = name.replace(/^بن أبو عوف\s*|^قهوة أبو عوف\s*|^حبوب\s*|^قهوة\s*/, '').slice(0, 22);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Soft grounded shadow */}
      <div
        className="absolute -bottom-3 w-36 h-6 rounded-full blur-md opacity-30 transition-all duration-500 group-hover:scale-105 group-hover:opacity-40"
        style={{ backgroundColor: '#1F150F' }}
      />

      {/* Side depth shadow for pouch */}
      <div className="relative w-36 h-48 transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-[1.03]">
        {/* Top crimp seal */}
        <div
          className="h-5 w-full rounded-t-sm border-b border-black/15 relative overflow-hidden"
          style={{
            background: `linear-gradient(90deg, ${palette.bodyDark} 0%, ${palette.body} 25%, ${palette.body} 75%, ${palette.bodyDark} 100%)`,
          }}
        >
          {/* Heat-seal vertical ridges */}
          <div
            className="w-full h-full opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.45) 3px, rgba(0,0,0,0.45) 4px)',
            }}
          />
        </div>

        {/* Main gusset pouch body */}
        <div
          className="relative h-[172px] w-full rounded-b-xl shadow-xl overflow-hidden flex flex-col justify-between px-3 py-3 border-x border-b border-black/10"
          style={{
            background: `linear-gradient(105deg, ${palette.bodyDark} 0%, ${palette.body} 28%, ${palette.body} 68%, ${palette.bodyDark} 100%)`,
          }}
        >
          {/* Vertical metallic matte sheen */}
          <div className="pointer-events-none absolute inset-y-0 left-5 w-8 bg-gradient-to-r from-transparent via-white/14 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-1 w-3 bg-gradient-to-l from-black/18 to-transparent" />

          {/* Degassing valve dot */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="w-3.5 h-3.5 rounded-full bg-black/25 border border-white/25 flex items-center justify-center shadow-inner">
              <div className="w-1 h-1 rounded-full bg-black/50" />
            </div>
            <span
              className="text-[8px] font-bold px-1.5 py-0.5 rounded-full border border-current/30"
              style={{ color: palette.accent }}
            >
              100% نقي
            </span>
          </div>

          {/* Ruqaa Brand Emblem */}
          <div className="relative z-10 text-center -mt-1">
            <div
              className="font-ruqaa text-[28px] font-bold leading-none drop-shadow-sm"
              style={{ color: palette.ink }}
            >
              أبو عوف
            </div>
            <div
              className="font-fraunces text-[7.5px] font-extrabold tracking-[0.22em] uppercase opacity-80 mt-0.5"
              style={{ color: palette.accent }}
            >
              OAT &amp; EMBER
            </div>
          </div>

          {/* Colored flavor label band */}
          <div
            className="relative z-10 rounded-lg px-2 py-2 shadow-md border border-black/10"
            style={{ backgroundColor: palette.band, color: palette.bandInk }}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-right flex-1 min-w-0">
                <div className="text-[10.5px] font-extrabold leading-tight truncate">
                  {palette.badgeText}
                </div>
                <div className="text-[8px] font-semibold opacity-80 truncate mt-0.5">
                  {shortTitle}
                </div>
              </div>
              {/* Seal crest */}
              <div
                className="w-6 h-6 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 text-[7px] font-black"
                style={{ borderColor: palette.bandInk }}
              >
                48H
              </div>
            </div>
          </div>

          {/* Weight & origin footer */}
          <div
            className="relative z-10 flex items-center justify-between text-[8px] font-bold opacity-85 px-0.5"
            style={{ color: palette.ink }}
          >
            <span>{weight || '250 جرام'}</span>
            <span>تحميص طازج</span>
          </div>
        </div>
      </div>
    </div>
  );
};
