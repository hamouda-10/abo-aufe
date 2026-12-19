import React from 'react';
import { Phone, Mail, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#1F150F] text-[#F2ECE4] pt-16 pb-10 border-t border-[#3B2719] select-none">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-ruqaa text-3xl font-bold text-[#F2ECE4]">بن أبو عوف</span>
              <span className="font-fraunces text-xs tracking-widest text-[#C9A27E] uppercase">
                OAT &amp; EMBER
              </span>
            </div>
            <p className="text-xs text-[#C8B8A9] leading-relaxed">
              المحمصة المصرية الرائدة منذ 2010. ننتقي أفضل حبوب البن الأرابيكا من أعالي جبال العالم لنقدم لك فنجان قهوة مضبوط بحرفية تحميص لا تضاهى.
            </p>
            <div className="pt-2 flex items-center gap-3 text-xs text-[#C9A27E] font-bold">
              <Phone className="w-4 h-4" />
              <span>الخط الساخن الموحد: 19969</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-[#C9A27E]">أقسام المتجر</h4>
            <ul className="space-y-2 text-xs text-[#C8B8A9]">
              <li><a href="#store-section" className="hover:text-white transition-colors">بن تركي محوج بالحبهان والمستكة</a></li>
              <li><a href="#store-section" className="hover:text-white transition-colors">بن تركي سادة (فاتح / وسط / غامق)</a></li>
              <li><a href="#store-section" className="hover:text-white transition-colors">حبوب اسبريسو إيطاليانو كريموزو</a></li>
              <li><a href="#store-section" className="hover:text-white transition-colors">محاصيل مختصة (كولومبي وإثيوبي)</a></li>
              <li><a href="#store-section" className="hover:text-white transition-colors">قهوة فرنسية بالبندق والشوكولاتة</a></li>
              <li><a href="#store-section" className="hover:text-white transition-colors">كبسولات نسبريسو وبدائل سريعة</a></li>
            </ul>
          </div>

          {/* Payment & Shipping */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-[#C9A27E]">طرق الدفع والشحن في مصر</h4>
            <p className="text-xs text-[#C8B8A9] leading-relaxed">
              نوفر خيارات دفع محلية متنوعة تناسب الجميع:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-2.5 py-1 bg-purple-950/80 text-purple-200 border border-purple-800 rounded-lg text-[11px] font-bold">
                ⚡ إنستاباي InstaPay
              </span>
              <span className="px-2.5 py-1 bg-red-950/80 text-red-200 border border-red-800 rounded-lg text-[11px] font-bold">
                📱 فودافون كاش ومحافظ
              </span>
              <span className="px-2.5 py-1 bg-blue-950/80 text-blue-200 border border-blue-800 rounded-lg text-[11px] font-bold">
                ميزة Meeza الوطنية
              </span>
              <span className="px-2.5 py-1 bg-amber-950/80 text-amber-200 border border-amber-800 rounded-lg text-[11px] font-bold">
                تقسيط فاليو valU
              </span>
              <span className="px-2.5 py-1 bg-emerald-950/80 text-emerald-200 border border-emerald-800 rounded-lg text-[11px] font-bold">
                الدفع عند الاستلام
              </span>
            </div>
            <div className="text-[11px] text-[#C8B8A9] pt-2">
              توصيل لجميع المحافظات خلال 24 إلى 48 ساعة.
            </div>
          </div>

          {/* Contact & Support */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-[#C9A27E]">خدمة العملاء والفروع</h4>
            <div className="space-y-2 text-xs text-[#C8B8A9]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#8B5E3C]" />
                <span>أكثر من 250 فرعاً في القاهرة والمحافظات</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#8B5E3C]" />
                <span>support@abuauf.com</span>
              </div>
              <div className="pt-2">
                <a
                  href="https://wa.me/201000000000"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>تحدث معنا عبر واتساب</span>
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[#3B2719] flex flex-col md:flex-row items-center justify-between text-xs text-[#C8B8A9]/70 gap-4">
          <div>
            جميع الحقوق محفوظة © {new Date().getFullYear()} شركة عوف مصر للصناعات الغذائية (أبو عوف).
          </div>
          <div className="flex items-center gap-4">
            <span>سياسة الخصوصية</span>
            <span>·</span>
            <span>الشروط والأحكام</span>
            <span>·</span>
            <span>الأسئلة الشائعة</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
