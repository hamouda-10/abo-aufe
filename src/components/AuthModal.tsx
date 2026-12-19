import React, { useState } from 'react';
import { X, Phone, Mail, Check, Award } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignedIn: (name: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSignedIn }) => {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim()) {
      setError('يرجى إدخال الاسم وبيانات التواصل للمتابعة.');
      return;
    }
    if (mode === 'phone' && contact.replace(/\D/g, '').length < 10) {
      setError('يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).');
      return;
    }
    setError(null);
    setDone(true);
    window.setTimeout(() => {
      onSignedIn(name.trim().split(' ')[0]);
      setDone(false);
      onClose();
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F150F]/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#D9CEC1] overflow-hidden animate-scaleIn"
      >
        <div className="bg-[#FAF6F0] px-6 py-5 border-b border-[#D9CEC1] flex items-center justify-between">
          <div>
            <div className="font-ruqaa text-2xl font-bold text-[#3B2719]">أهلاً بك في أبو عوف</div>
            <div className="text-xs text-[#8B5E3C] font-semibold">سجّل دخولك لمتابعة طلباتك ونقاط الولاء</div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#EFE8DC] flex items-center justify-center text-[#2F2219] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <Check className="w-7 h-7" />
            </div>
            <div className="font-bold text-lg text-[#3B2719]">تم تسجيل الدخول بنجاح!</div>
            <p className="text-xs text-[#2F2219]/70">مرحباً بك في عائلة محمصة أبو عوف.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FAF6F0] rounded-xl border border-[#D9CEC1]">
              <button
                type="button"
                onClick={() => setMode('phone')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  mode === 'phone' ? 'bg-[#3B2719] text-white' : 'text-[#2F2219]/70'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>برقم الموبايل</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('email')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  mode === 'email' ? 'bg-[#3B2719] text-white' : 'text-[#2F2219]/70'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>بالبريد الإلكتروني</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3B2719] mb-1">الاسم</label>
              <input
                type="text"
                placeholder="مثال: أحمد الشريف"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3B2719] mb-1">
                {mode === 'phone' ? 'رقم الهاتف المصري' : 'البريد الإلكتروني'}
              </label>
              <input
                type={mode === 'phone' ? 'tel' : 'email'}
                placeholder={mode === 'phone' ? '01012345678' : 'name@example.com'}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-sm font-semibold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C]"
              />
            </div>

            {error && (
              <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-xl font-bold text-sm shadow transition-all cursor-pointer"
            >
              متابعة والدخول
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#2F2219]/65 pt-1">
              <Award className="w-3.5 h-3.5 text-[#8B5E3C]" />
              <span>استخدم كود <strong>WELCOME</strong> لخصم 50 ج.م على أول طلب</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
