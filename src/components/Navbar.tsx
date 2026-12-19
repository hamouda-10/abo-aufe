import React, { useState } from 'react';
import { ShoppingBag, Copy, Check, Tag, User } from 'lucide-react';

interface NavbarProps {
  opacity: number;
  cartCount: number;
  activeSection: string;
  userName?: string | null;
  onOpenCart: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  opacity,
  cartCount,
  activeSection,
  userName,
  onOpenCart,
  onNavigateSection,
  onOpenAuth,
}) => {
  const isInteractive = opacity > 0.5;
  const [notifOpen, setNotifOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const navItems = [
    { id: 'hero', label: 'الرئيسية' },
    { id: 'process', label: 'سر التحميص' },
    { id: 'store', label: 'متجر القهوة' },
    { id: 'about', label: 'دليل التحضير' },
  ];

  const handleCopyPromo = () => {
    navigator.clipboard?.writeText('ABUAUF10').catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <header
      id="main-nav"
      style={{
        opacity,
        pointerEvents: isInteractive ? 'auto' : 'none',
        transition: 'opacity 0.2s ease-out',
      }}
      className="fixed top-0 left-0 w-full z-20 select-none py-3 md:py-4 px-3 md:px-8"
    >
      <div className="relative w-full max-w-[1440px] mx-auto flex items-center justify-between gap-2 pointer-events-none">
        {/* Start (Right in RTL): Brand Logo */}
        <button
          onClick={() => onNavigateSection('hero')}
          className="pointer-events-auto flex flex-col items-start cursor-pointer group flex-shrink-0"
        >
          <span className="font-ruqaa font-bold text-2xl sm:text-3xl md:text-[34px] leading-[0.95] text-[#2F2219] group-hover:text-[#8B5E3C] transition-colors">
            أبو عوف
          </span>
          <span className="font-fraunces text-[9px] sm:text-[10px] tracking-[0.2em] text-[#8B5E3C] uppercase font-extrabold">
            OAT &amp; EMBER
          </span>
        </button>

        {/* Center Navigation Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-7 pointer-events-auto bg-[#F2ECE4]/90 border border-[#C8B8A9]/60 rounded-full px-6 py-2 shadow-xs">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigateSection(item.id)}
                className={`relative text-sm font-bold whitespace-nowrap cursor-pointer transition-colors py-1 ${
                  isActive ? 'text-[#3B2719]' : 'text-[#2F2219]/75 hover:text-[#3B2719]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="block h-[2.5px] bg-[#8B5E3C] rounded-full absolute -bottom-[2px] -inset-x-1.5" />
                )}
              </button>
            );
          })}
        </nav>

        {/* End (Left in RTL): Tools */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto relative">
          {/* Search Icon */}
          <button
            onClick={() => onNavigateSection('store')}
            aria-label="البحث في المتجر"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F2ECE4]/90 border border-[#C8B8A9]/60 text-[#2F2219] hover:text-[#8B5E3C] hover:border-[#8B5E3C] transition-colors cursor-pointer flex items-center justify-center active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[18px] h-[18px]"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" />
            </svg>
          </button>

          {/* Offers Bell Icon + Popover */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="العروض والإشعارات"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F2ECE4]/90 border border-[#C8B8A9]/60 text-[#2F2219] hover:text-[#8B5E3C] hover:border-[#8B5E3C] transition-colors cursor-pointer flex items-center justify-center active:scale-95"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px]"
              >
                <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10Z" />
                <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
              </svg>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#8B5E3C]" />
            </button>

            {notifOpen && (
              <div className="absolute left-0 top-12 w-72 bg-white rounded-2xl shadow-2xl border border-[#D9CEC1] p-4 z-50 animate-scaleIn text-right">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#3B2719] mb-2">
                  <Tag className="w-4 h-4 text-[#8B5E3C]" />
                  <span>عرض حصري اليوم</span>
                </div>
                <p className="text-xs text-[#2F2219]/75 leading-relaxed mb-3">
                  احصل على خصم <strong className="text-[#8B5E3C]">10%</strong> على جميع أنواع بن أبو عوف، مع شحن مجاني للطلبات فوق 350 ج.م.
                </p>
                <div className="flex items-center justify-between bg-[#FAF6F0] border border-dashed border-[#8B5E3C] rounded-xl px-3 py-2">
                  <span className="font-mono font-black text-sm text-[#3B2719]">ABUAUF10</span>
                  <button
                    onClick={handleCopyPromo}
                    className="px-2.5 py-1 bg-[#8B5E3C] text-white rounded-lg text-[11px] font-bold hover:bg-[#3B2719] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCode ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
                <button
                  onClick={() => setNotifOpen(false)}
                  className="mt-3 w-full text-center text-[11px] font-bold text-[#2F2219]/60 hover:text-[#2F2219] cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            )}
          </div>

          {/* Cart Button */}
          <button
            onClick={onOpenCart}
            aria-label="سلة المشتريات"
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#3B2719] text-[#F2ECE4] hover:bg-[#8B5E3C] transition-colors cursor-pointer flex items-center justify-center shadow-sm active:scale-95"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#C9A27E] text-[#2F2219] text-[11px] font-black min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center shadow-md animate-scaleIn border border-[#F2ECE4]">
                {cartCount}
              </span>
            )}
          </button>

          {/* Sign In Pill */}
          <button
            onClick={onOpenAuth}
            className="h-9 sm:h-10 px-3 sm:px-5 border-[1.6px] border-[#2F2219] bg-[#F2ECE4]/90 rounded-full text-xs sm:text-sm font-bold text-[#2F2219] hover:bg-[#2F2219] hover:text-[#F2ECE4] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">{userName ? userName : 'تسجيل الدخول'}</span>
            <span className="sm:hidden">{userName ? 'حسابي' : 'دخول'}</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Links Row */}
      <div className="flex lg:hidden items-center justify-center gap-4 mt-2 pointer-events-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigateSection(item.id)}
            className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
              activeSection === item.id
                ? 'bg-[#3B2719] text-[#F2ECE4]'
                : 'text-[#2F2219]/80 bg-[#F2ECE4]/85'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
