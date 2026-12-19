import React, { useEffect, useState } from 'react';
import { CartItem, CheckoutForm, OrderConfirmation, WalletProvider } from '../types';
import { EGYPT_GOVERNORATES } from '../data/coffeeProducts';
import {
  X,
  Check,
  ShieldCheck,
  CreditCard,
  Banknote,
  Smartphone,
  Zap,
  Copy,
  Printer,
  ArrowRight,
  MessageCircle,
  CalendarClock,
  Tag,
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  subtotal: number;
  discount: number;
  appliedCoupon: string | null;
  onApplyCoupon: (code: string) => { success: boolean; message: string };
  onOrderSuccess: (order: OrderConfirmation) => void;
}

const WALLET_PROVIDERS: { name: WalletProvider; code: string; color: string }[] = [
  { name: 'فودافون كاش', code: '*9*7*01002345678*', color: 'bg-red-600' },
  { name: 'أورنج كاش', code: '#115#', color: 'bg-orange-500' },
  { name: 'اتصالات كاش', code: '*777#', color: 'bg-emerald-600' },
  { name: 'WE Pay', code: '*322#', color: 'bg-purple-700' },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  subtotal,
  discount,
  appliedCoupon,
  onApplyCoupon,
  onOrderSuccess,
}) => {
  const [step, setStep] = useState<'details' | 'payment' | 'confirmation'>('details');

  const [form, setForm] = useState<CheckoutForm>({
    fullName: '',
    phone: '',
    email: '',
    governorate: 'القاهرة',
    city: '',
    address: '',
    notes: '',
    paymentMethod: 'instapay',
    walletProvider: 'فودافون كاش',
    vodafoneNumber: '',
    instapayReference: '',
    cardHolder: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
    valuMonths: 3,
  });

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderConfirmation | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Reset step to details whenever modal freshly opens
  useEffect(() => {
    if (isOpen && step === 'confirmation' && items.length > 0) {
      setStep('details');
      setCreatedOrder(null);
      setFormError(null);
    }
  }, [isOpen, items.length, step]);

  if (!isOpen) return null;

  const selectedGov =
    EGYPT_GOVERNORATES.find((g) => g.name === form.governorate) || EGYPT_GOVERNORATES[0];
  const shippingFee = subtotal >= 350 ? 0 : selectedGov.fee;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedText(label);
    window.setTimeout(() => setCopiedText(null), 2200);
  };

  const formatCardNumber = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim() || !form.address.trim()) {
      setFormError('يرجى ملء جميع الحقول المطلوبة (الاسم، رقم الموبايل، العنوان).');
      return;
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || !cleanPhone.startsWith('01')) {
      setFormError('يرجى كتابة رقم موبايل مصري صحيح يبدأ بـ 01 (مثال: 01012345678).');
      return;
    }
    setFormError(null);
    setStep('payment');
  };

  const handleCompleteOrder = () => {
    if (form.paymentMethod === 'meeza_card') {
      const cardDigits = (form.cardNumber || '').replace(/\D/g, '');
      if (cardDigits.length < 16 || !form.cardExpiry || !form.cardCvv) {
        setFormError('يرجى استكمال بيانات البطاقة البنكية (16 رقم، تاريخ الانتهاء، CVV).');
        return;
      }
    }
    setFormError(null);

    const orderId = `AUF-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: OrderConfirmation = {
      orderId,
      date: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      customer: form,
      items: [...items],
      subtotal,
      discount,
      shipping: shippingFee,
      total,
      estimatedDelivery: selectedGov.eta,
      couponCode: appliedCoupon,
    };

    setCreatedOrder(newOrder);
    setStep('confirmation');
    onOrderSuccess(newOrder);
  };

  const paymentLabelMap: Record<string, string> = {
    instapay: 'إنستاباي (InstaPay)',
    vodafone_cash: `${form.walletProvider || 'محفظة إلكترونية'}`,
    meeza_card: 'بطاقة ميزة / بنكية',
    valu: `تقسيط فاليو (${form.valuMonths} شهور)`,
    cod: 'الدفع عند الاستلام',
  };

  const valuMonthly = Math.ceil(total / (form.valuMonths || 3));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-4 bg-[#1F150F]/75 select-none">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#D9CEC1] overflow-hidden my-6 animate-scaleIn">
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#FAF6F0] border-b border-[#D9CEC1] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-2xl font-bold text-[#3B2719]">بن أبو عوف</span>
            <span className="text-[#8B5E3C] font-bold text-xs sm:text-sm">· إتمام الطلب الآمن (ج.م)</span>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-[#2F2219]/60 hover:text-[#2F2219] hover:bg-[#EFE8DC] rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps Indicator */}
        {step !== 'confirmation' && (
          <div className="flex border-b border-[#D9CEC1] bg-white text-xs font-bold text-center">
            <div
              className={`flex-1 py-3 ${
                step === 'details'
                  ? 'border-b-2 border-[#8B5E3C] text-[#8B5E3C] bg-[#FAF6F0]'
                  : 'text-emerald-700'
              }`}
            >
              1. بيانات التوصيل والشحن
            </div>
            <div
              className={`flex-1 py-3 ${
                step === 'payment'
                  ? 'border-b-2 border-[#8B5E3C] text-[#8B5E3C] bg-[#FAF6F0]'
                  : 'text-[#2F2219]/50'
              }`}
            >
              2. اختيار طريقة الدفع المحلية
            </div>
          </div>
        )}

        {/* STEP 1: Details */}
        {step === 'details' && (
          <form onSubmit={handleNextToPayment} className="p-5 md:p-7 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#3B2719] mb-1.5">
                  الاسم ثلاثي *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: أحمد عبد الله الشريف"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B2719] mb-1.5">
                  رقم الموبايل المصري *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="01012345678"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#3B2719] mb-1.5">المحافظة *</label>
                <select
                  value={form.governorate}
                  onChange={(e) => setForm({ ...form, governorate: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
                >
                  {EGYPT_GOVERNORATES.map((gov) => (
                    <option key={gov.name} value={gov.name}>
                      {gov.name} ({subtotal >= 350 ? 'شحن مجاني' : `${gov.fee} ج.م`} - {gov.eta})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B2719] mb-1.5">
                  المدينة / الحي *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: المعادي / مدينة نصر / سموحة"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3B2719] mb-1.5">
                العنوان بالتفصيل وأقرب علامة مميزة *
              </label>
              <textarea
                required
                rows={2}
                placeholder="اسم الشارع، رقم العمارة، الدور، الشقة..."
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3B2719] mb-1.5">
                ملاحظات للمندوب (اختياري)
              </label>
              <input
                type="text"
                placeholder="مثال: يرجى الاتصال قبل الوصول بنصف ساعة"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-4 py-2 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-xs font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
              />
            </div>

            {/* Coupon shortcut */}
            {!appliedCoupon && (
              <div className="flex gap-2 items-center">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#8B5E3C] absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="لديك كود خصم؟ (ABUAUF10 / WELCOME)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const r = onApplyCoupon(couponInput);
                    setCouponMsg({ text: r.message, isError: !r.success });
                    if (r.success) setCouponInput('');
                  }}
                  className="px-4 py-2 bg-[#2F2219] text-white rounded-xl text-xs font-bold hover:bg-[#8B5E3C] cursor-pointer"
                >
                  تطبيق
                </button>
              </div>
            )}
            {couponMsg && (
              <div
                className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                  couponMsg.isError ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {couponMsg.text}
              </div>
            )}

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-200">
                {formError}
              </div>
            )}

            {/* Total recap */}
            <div className="p-4 bg-[#FAF6F0] rounded-2xl flex items-center justify-between text-sm font-bold border border-[#D9CEC1]">
              <div>
                <span className="text-[#3B2719]">الإجمالي شامل التوصيل:</span>
                <span className="text-xs text-[#2F2219]/65 block">
                  {selectedGov.name}: {shippingFee === 0 ? 'شحن مجاني' : `${shippingFee} ج.م`} · {selectedGov.eta}
                </span>
              </div>
              <div className="text-2xl font-black text-[#8B5E3C]">
                {total} <span className="text-xs font-bold">ج.م</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-2xl font-bold text-base shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <span>متابعة لاختيار طريقة الدفع</span>
              <span>←</span>
            </button>
          </form>
        )}

        {/* STEP 2: Payment Method */}
        {step === 'payment' && (
          <div className="p-5 md:p-7 space-y-5">
            <h4 className="font-bold text-sm sm:text-base text-[#3B2719]">
              اختر وسيلة الدفع المحلية المناسبة لك بالجنيه المصري:
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* InstaPay */}
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'instapay' })}
                className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                  form.paymentMethod === 'instapay'
                    ? 'border-[#8B5E3C] bg-[#8B5E3C]/5 ring-2 ring-[#8B5E3C]/20 shadow-xs'
                    : 'border-[#D9CEC1] hover:border-[#8B5E3C]/60 bg-white'
                }`}
              >
                <div className="p-2 rounded-xl bg-purple-100 text-purple-700 flex-shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#3B2719]">إنستاباي (InstaPay)</div>
                  <div className="text-[11px] text-[#2F2219]/60">تحويل لحظي بدون رسوم</div>
                </div>
              </button>

              {/* Mobile Wallets */}
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'vodafone_cash' })}
                className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                  form.paymentMethod === 'vodafone_cash'
                    ? 'border-[#8B5E3C] bg-[#8B5E3C]/5 ring-2 ring-[#8B5E3C]/20 shadow-xs'
                    : 'border-[#D9CEC1] hover:border-[#8B5E3C]/60 bg-white'
                }`}
              >
                <div className="p-2 rounded-xl bg-red-100 text-red-700 flex-shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#3B2719]">محافظ المحمول المصرية</div>
                  <div className="text-[11px] text-[#2F2219]/60">فودافون، أورنج، اتصالات، WE</div>
                </div>
              </button>

              {/* Meeza & Bank Cards */}
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'meeza_card' })}
                className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                  form.paymentMethod === 'meeza_card'
                    ? 'border-[#8B5E3C] bg-[#8B5E3C]/5 ring-2 ring-[#8B5E3C]/20 shadow-xs'
                    : 'border-[#D9CEC1] hover:border-[#8B5E3C]/60 bg-white'
                }`}
              >
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700 flex-shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#3B2719]">ميزة وفيزا وماستركارد</div>
                  <div className="text-[11px] text-[#2F2219]/60">جميع بطاقات البنوك المصرية</div>
                </div>
              </button>

              {/* valU Installments */}
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'valu' })}
                className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                  form.paymentMethod === 'valu'
                    ? 'border-[#8B5E3C] bg-[#8B5E3C]/5 ring-2 ring-[#8B5E3C]/20 shadow-xs'
                    : 'border-[#D9CEC1] hover:border-[#8B5E3C]/60 bg-white'
                }`}
              >
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800 flex-shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#3B2719]">تقسيط فاليو (valU)</div>
                  <div className="text-[11px] text-[#2F2219]/60">
                    من {Math.ceil(total / 12)} ج.م شهرياً
                  </div>
                </div>
              </button>

              {/* COD */}
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'cod' })}
                className={`sm:col-span-2 p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                  form.paymentMethod === 'cod'
                    ? 'border-[#8B5E3C] bg-[#8B5E3C]/5 ring-2 ring-[#8B5E3C]/20 shadow-xs'
                    : 'border-[#D9CEC1] hover:border-[#8B5E3C]/60 bg-white'
                }`}
              >
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 flex-shrink-0">
                  <Banknote className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#3B2719]">
                    الدفع نقداً عند الاستلام (بدون رسوم إضافية)
                  </div>
                  <div className="text-[11px] text-[#2F2219]/60">
                    معاينة المنتجات كاملة ثم السداد للمندوب بالجنيه المصري
                  </div>
                </div>
              </button>
            </div>

            {/* Dynamic Payment Instructions */}
            <div className="p-4 sm:p-5 bg-[#FAF6F0] rounded-2xl border border-[#D9CEC1] space-y-3">
              {form.paymentMethod === 'instapay' && (
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  {/* Minimal stylized QR code SVG */}
                  <div className="w-24 h-24 bg-white p-2 rounded-xl border border-[#D9CEC1] flex-shrink-0 flex items-center justify-center shadow-xs">
                    <svg viewBox="0 0 64 64" className="w-full h-full">
                      <rect x="2" y="2" width="18" height="18" fill="#4C1D95" rx="2" />
                      <rect x="6" y="6" width="10" height="10" fill="#fff" rx="1" />
                      <rect x="8" y="8" width="6" height="6" fill="#4C1D95" />
                      <rect x="44" y="2" width="18" height="18" fill="#4C1D95" rx="2" />
                      <rect x="48" y="6" width="10" height="10" fill="#fff" rx="1" />
                      <rect x="50" y="8" width="6" height="6" fill="#4C1D95" />
                      <rect x="2" y="44" width="18" height="18" fill="#4C1D95" rx="2" />
                      <rect x="6" y="48" width="10" height="10" fill="#fff" rx="1" />
                      <rect x="8" y="50" width="6" height="6" fill="#4C1D95" />
                      <rect x="26" y="6" width="6" height="6" fill="#2F2219" />
                      <rect x="34" y="14" width="6" height="6" fill="#2F2219" />
                      <rect x="24" y="24" width="16" height="16" fill="#8B5E3C" rx="3" />
                      <rect x="29" y="29" width="6" height="6" fill="#fff" rx="1" />
                      <rect x="4" y="26" width="8" height="6" fill="#2F2219" />
                      <rect x="48" y="26" width="10" height="6" fill="#2F2219" />
                      <rect x="26" y="46" width="8" height="8" fill="#2F2219" />
                      <rect x="40" y="42" width="6" height="12" fill="#2F2219" />
                      <rect x="50" y="50" width="10" height="10" fill="#4C1D95" rx="1" />
                    </svg>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#3B2719] block">
                          عنوان الدفع اللحظي (IPA):
                        </span>
                        <span className="text-sm sm:text-base font-black text-purple-900 font-mono">
                          abuauf.coffee@instapay
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('abuauf.coffee@instapay', 'ipa')}
                        className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer flex-shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedText === 'ipa' ? 'تم النسخ!' : 'نسخ'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-[#2F2219]/75 leading-relaxed">
                      حوّل مبلغ <strong>{total} ج.م</strong> عبر تطبيق إنستاباي ثم أضف الرقم المرجعي أو اسم الحساب للتأكيد الفوري.
                    </p>
                    <input
                      type="text"
                      placeholder="الرقم المرجعي أو اسم حساب المرسل (اختياري)"
                      value={form.instapayReference}
                      onChange={(e) => setForm({ ...form, instapayReference: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219]"
                    />
                  </div>
                </div>
              )}

              {form.paymentMethod === 'vodafone_cash' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {WALLET_PROVIDERS.map((wp) => (
                      <button
                        key={wp.name}
                        type="button"
                        onClick={() => setForm({ ...form, walletProvider: wp.name })}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                          form.walletProvider === wp.name
                            ? `${wp.color} text-white border-transparent shadow-xs`
                            : 'bg-white text-[#2F2219] border-[#D9CEC1]'
                        }`}
                      >
                        {wp.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-xl border border-[#D9CEC1]">
                    <div>
                      <span className="text-[11px] font-bold text-[#3B2719] block">
                        رقم محفظة أبو عوف ({form.walletProvider}):
                      </span>
                      <span className="text-base font-black text-red-800 font-mono">
                        0100 234 5678
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('01002345678', 'voda')}
                      className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedText === 'voda' ? 'تم النسخ!' : 'نسخ الرقم'}</span>
                    </button>
                  </div>

                  <input
                    type="tel"
                    placeholder="اكتب رقم المحفظة التي حوّلت منها (مثال: 01098765432)"
                    value={form.vodafoneNumber}
                    onChange={(e) => setForm({ ...form, vodafoneNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219]"
                  />
                </div>
              )}

              {form.paymentMethod === 'meeza_card' && (
                <div className="space-y-3">
                  {/* Live Card Preview */}
                  <div className="p-4 rounded-2xl bg-gradient-to-l from-[#3B2719] via-[#593A26] to-[#8B5E3C] text-[#F2ECE4] shadow-md space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>ميزة · VISA · MasterCard</span>
                      <span className="px-2 py-0.5 bg-white/15 rounded">EGP</span>
                    </div>
                    <div className="font-mono text-base tracking-widest" dir="ltr">
                      {form.cardNumber || '•••• •••• •••• ••••'}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span>{form.cardHolder || 'اسم حامل البطاقة'}</span>
                      <span className="font-mono">{form.cardExpiry || 'MM/YY'}</span>
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="اسم حامل البطاقة كما هو مطبوع"
                    value={form.cardHolder}
                    onChange={(e) => setForm({ ...form, cardHolder: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={19}
                    placeholder="0000 0000 0000 0000"
                    value={form.cardNumber}
                    onChange={(e) =>
                      setForm({ ...form, cardNumber: formatCardNumber(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-mono font-bold text-[#2F2219] text-left"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="MM/YY"
                      maxLength={5}
                      value={form.cardExpiry}
                      onChange={(e) =>
                        setForm({ ...form, cardExpiry: formatExpiry(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-mono font-bold text-[#2F2219] text-left"
                    />
                    <input
                      type="password"
                      dir="ltr"
                      maxLength={4}
                      placeholder="CVV"
                      value={form.cardCvv}
                      onChange={(e) =>
                        setForm({ ...form, cardCvv: e.target.value.replace(/\D/g, '') })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#D9CEC1] rounded-xl text-xs font-mono font-bold text-[#2F2219] text-left"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>معاملة آمنة ومشفرة وفق معايير البنك المركزي المصري</span>
                  </div>
                </div>
              )}

              {form.paymentMethod === 'valu' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#3B2719]">
                    اختر مدة التقسيط عبر فاليو (valU):
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {([3, 6, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setForm({ ...form, valuMonths: m })}
                        className={`p-3 rounded-xl border text-center cursor-pointer transition-all ${
                          form.valuMonths === m
                            ? 'bg-[#3B2719] text-[#F2ECE4] border-[#3B2719]'
                            : 'bg-white text-[#2F2219] border-[#D9CEC1]'
                        }`}
                      >
                        <div className="text-sm font-black">{m} شهور</div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {Math.ceil(total / m)} ج.م/شهر
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#2F2219]/75">
                    القسط الشهري التقريبي: <strong>{valuMonthly} ج.م</strong> لمدة{' '}
                    <strong>{form.valuMonths} شهور</strong> — يتم التأكيد عبر رسالة OTP من تطبيق valU.
                  </p>
                </div>
              )}

              {form.paymentMethod === 'cod' && (
                <div className="space-y-1.5">
                  <div className="font-bold text-sm text-emerald-800 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>متاح الدفع نقداً عند الاستلام ومعاينة الشحنة</span>
                  </div>
                  <p className="text-xs text-[#2F2219]/75 leading-relaxed">
                    ستصلك أكياس القهوة المحمصة طازجاً ومختومة الصمام إلى عنوانك في{' '}
                    <strong>{selectedGov.name}</strong>، ويمكنك سداد مبلغ{' '}
                    <strong>{total} ج.م</strong> نقداً للمندوب.
                  </p>
                </div>
              )}
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-200">
                {formError}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="py-3 px-4 border border-[#D9CEC1] hover:bg-[#FAF6F0] text-[#2F2219] rounded-2xl font-bold text-xs sm:text-sm transition-colors cursor-pointer flex items-center gap-1"
              >
                <ArrowRight className="w-4 h-4" />
                <span>رجوع</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteOrder}
                className="flex-1 py-3.5 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-2xl font-bold text-sm sm:text-base shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <span>تأكيد الطلب الآن ({total} ج.م)</span>
                <Check className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Confirmation Receipt */}
        {step === 'confirmation' && createdOrder && (
          <div className="p-6 md:p-8 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <Check className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div>
              <h3 className="font-ruqaa text-3xl font-bold text-[#3B2719] mb-1">
                تم استلام طلبك بنجاح!
              </h3>
              <p className="text-xs text-[#2F2219]/70">
                شكراً لاختيارك قهوة أبو عوف يا {createdOrder.customer.fullName.split(' ')[0]}. جاري تجهيز شحنتك الآن.
              </p>
            </div>

            <div className="bg-[#FAF6F0] p-5 rounded-2xl border border-[#D9CEC1] text-right space-y-3 text-xs">
              <div className="flex justify-between items-center pb-3 border-b border-[#D9CEC1]">
                <div>
                  <span className="text-[#2F2219]/60 block">رقم الطلب:</span>
                  <span className="font-mono font-black text-sm text-[#8B5E3C]">
                    {createdOrder.orderId}
                  </span>
                </div>
                <div className="text-left">
                  <span className="text-[#2F2219]/60 block">تاريخ الطلب:</span>
                  <span className="font-bold text-[#3B2719]">{createdOrder.date}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {createdOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2 text-[#2F2219]/85">
                    <span className="truncate">
                      {it.name} ({it.weight}) × {it.quantity}
                    </span>
                    <span className="font-bold text-[#3B2719] flex-shrink-0">
                      {it.price * it.quantity} ج.م
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#D9CEC1] space-y-1">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span>{createdOrder.subtotal} ج.م</span>
                </div>
                {createdOrder.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>الخصم ({createdOrder.couponCode}):</span>
                    <span>-{createdOrder.discount} ج.م</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>الشحن ({createdOrder.customer.governorate}):</span>
                  <span>{createdOrder.shipping === 0 ? 'مجاني' : `${createdOrder.shipping} ج.م`}</span>
                </div>
                <div className="flex justify-between font-black text-sm text-[#3B2719] pt-1 border-t border-[#D9CEC1]">
                  <span>الإجمالي:</span>
                  <span className="text-base text-[#8B5E3C]">{createdOrder.total} ج.م</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#D9CEC1] flex flex-wrap justify-between gap-2 text-[11px] text-[#2F2219]/75">
                <span>
                  الدفع: <strong>{paymentLabelMap[createdOrder.customer.paymentMethod]}</strong>
                </span>
                <span>
                  التسليم المتوقع: <strong>{createdOrder.estimatedDelivery}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={`https://wa.me/201000000000?text=${encodeURIComponent(
                  `مرحباً خدمة عملاء أبو عوف، أود تأكيد طلبي رقم ${createdOrder.orderId} بمبلغ ${createdOrder.total} ج.م`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>تأكيد عبر واتساب</span>
              </a>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 bg-white border border-[#D9CEC1] hover:bg-[#FAF6F0] text-[#2F2219] rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الفاتورة</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="py-3 px-6 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                العودة للمتجر
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
