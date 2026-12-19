import React, { useState } from 'react';
import { CartItem } from '../types';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowLeft, Tag, Check, ShieldCheck } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToCheckout: () => void;
  discount: number;
  onApplyCoupon: (code: string) => { success: boolean; message: string };
  onRemoveCoupon: () => void;
  appliedCoupon: string | null;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  discount,
  onApplyCoupon,
  onRemoveCoupon,
  appliedCoupon,
}) => {
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; isError: boolean } | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeShippingThreshold = 350;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const shippingFee = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 35;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const res = onApplyCoupon(couponCode.trim());
    setCouponMsg({ text: res.message, isError: !res.success });
    if (res.success) setCouponCode('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#1F150F]/65 transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex">
        <div className="w-screen max-w-md bg-[#FAF6F0] text-[#2F2219] shadow-2xl flex flex-col border-l border-[#D9CEC1] animate-drawerIn">
          {/* Header */}
          <div className="p-5 border-b border-[#D9CEC1] flex items-center justify-between bg-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#8B5E3C]/10 flex items-center justify-center text-[#8B5E3C]">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-[#3B2719]">سلة مشترياتك</h3>
                <p className="text-xs text-[#2F2219]/60">
                  {items.reduce((s, i) => s + i.quantity, 0)} قطعة · {items.length} أصناف
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="إغلاق السلة"
              className="p-2 text-[#2F2219]/65 hover:text-[#2F2219] hover:bg-[#F2ECE4] rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Bar */}
          <div className="px-5 py-3 bg-[#F2ECE4] border-b border-[#D9CEC1]">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5 gap-2">
              {remainingForFreeShipping === 0 && subtotal > 0 ? (
                <span className="text-emerald-800 flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  <span>مبروك! حصلت على شحن مجاني لجميع المحافظات</span>
                </span>
              ) : (
                <span className="text-[#3B2719]">
                  أضف بـ <strong className="text-[#8B5E3C]">{remainingForFreeShipping} ج.م</strong> للشحن المجاني
                </span>
              )}
              <span className="text-[#8B5E3C] flex-shrink-0">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-[#D9CEC1] rounded-full overflow-hidden">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full bg-[#8B5E3C] transition-all duration-500 rounded-full"
              />
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-20 h-20 rounded-full bg-[#EFE7DA] flex items-center justify-center text-[#8B5E3C] mb-4">
                  <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
                </div>
                <h4 className="font-bold text-lg text-[#3B2719] mb-1">سلتك فارغة حالياً</h4>
                <p className="text-xs text-[#2F2219]/65 max-w-xs mb-6">
                  استكشف تشكيلة بن أبو عوف الفاخرة واختر فنجان قهوتك المفضل الآن!
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-[#8B5E3C] text-white rounded-full font-bold text-sm shadow hover:bg-[#3B2719] transition-all cursor-pointer"
                >
                  تصفح المنتجات
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-3.5 rounded-2xl border border-[#D9CEC1] shadow-xs flex items-center gap-3.5"
                >
                  {/* Color-matched mini pouch thumbnail */}
                  {item.palette ? (
                    <div
                      className="w-14 h-16 rounded-lg flex flex-col items-center justify-between p-1.5 shadow-sm flex-shrink-0 border border-black/10"
                      style={{
                        background: `linear-gradient(135deg, ${item.palette.body}, ${item.palette.bodyDark})`,
                      }}
                    >
                      <span
                        className="font-ruqaa text-[11px] font-bold leading-none pt-1"
                        style={{ color: item.palette.ink }}
                      >
                        أبو عوف
                      </span>
                      <span
                        className="w-full h-3 rounded-xs text-[6px] font-black flex items-center justify-center"
                        style={{
                          backgroundColor: item.palette.band,
                          color: item.palette.bandInk,
                        }}
                      >
                        {item.weight.split(' ')[0]}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-16 object-contain bg-[#FAF6F0] rounded-lg p-1 flex-shrink-0"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-xs sm:text-sm text-[#3B2719] line-clamp-1">
                      {item.name}
                    </h5>
                    <div className="text-[11px] text-[#8B5E3C] font-semibold mt-0.5 truncate">
                      {item.weight} · {item.grind}
                    </div>
                    <div className="font-black text-[#2F2219] text-sm mt-1.5">
                      {item.price * item.quantity}{' '}
                      <span className="text-[11px] font-bold">ج.م</span>
                    </div>
                  </div>

                  {/* Quantity and Delete */}
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      aria-label="حذف المنتج"
                      className="text-[#2F2219]/40 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-center border border-[#D9CEC1] rounded-lg bg-[#FAF6F0] overflow-hidden">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label="تقليل الكمية"
                        className="px-2 py-1 text-[#2F2219] hover:bg-[#D9CEC1] transition-colors cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-bold text-[#3B2719] min-w-[24px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label="زيادة الكمية"
                        className="px-2 py-1 text-[#2F2219] hover:bg-[#D9CEC1] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Area */}
          {items.length > 0 && (
            <div className="p-5 border-t border-[#D9CEC1] bg-white space-y-3.5">
              {/* Coupon Form */}
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#2F2219]/50" />
                  <input
                    type="text"
                    placeholder="كود الخصم (ABUAUF10)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219] placeholder:text-[#2F2219]/45 focus:outline-none focus:border-[#8B5E3C]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#2F2219] text-white rounded-xl text-xs font-bold hover:bg-[#8B5E3C] transition-colors cursor-pointer"
                >
                  تطبيق
                </button>
              </form>

              {!appliedCoupon && (
                <div className="flex flex-wrap gap-1.5 items-center text-[11px]">
                  <span className="text-[#2F2219]/60 font-semibold">أكواد متاحة:</span>
                  {['ABUAUF10', 'WELCOME'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        const res = onApplyCoupon(code);
                        setCouponMsg({ text: res.message, isError: !res.success });
                      }}
                      className="px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-dashed border-[#8B5E3C] text-[#8B5E3C] font-mono font-bold hover:bg-[#8B5E3C] hover:text-white transition-colors cursor-pointer"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              {couponMsg && !appliedCoupon && (
                <div
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                    couponMsg.isError
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {couponMsg.text}
                </div>
              )}

              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                  <span>تم تطبيق كوبون ({appliedCoupon}) · -{discount} ج.م</span>
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveCoupon();
                      setCouponMsg(null);
                    }}
                    className="text-rose-700 hover:underline cursor-pointer"
                  >
                    إزالة
                  </button>
                </div>
              )}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-[#2F2219]/80 pt-2 border-t border-[#D9CEC1]/50">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span className="font-bold text-[#2F2219]">{subtotal} ج.م</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>قيمة الخصم:</span>
                    <span>-{discount} ج.م</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>الشحن التقديري:</span>
                  <span className="font-bold text-[#2F2219]">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-700 font-bold">مجاني</span>
                    ) : (
                      `يبدأ من ${shippingFee} ج.م`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-[#3B2719] pt-2 border-t border-[#D9CEC1]">
                  <span>الإجمالي النهائي:</span>
                  <span>{total} ج.م</span>
                </div>
              </div>

              <button
                onClick={onProceedToCheckout}
                className="w-full py-3.5 bg-[#8B5E3C] hover:bg-[#3B2719] text-[#F2ECE4] rounded-2xl font-bold text-sm sm:text-base shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <span>متابعة الدفع والشحن (ج.م)</span>
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#2F2219]/65 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>إنستاباي · فودافون كاش · ميزة · فاليو · الدفع عند الاستلام</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
