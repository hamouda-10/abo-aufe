import React from 'react';
import { TESTIMONIALS } from '../data/coffeeProducts';
import { Flame, Droplet, Clock, Gauge, Award, Star, ShieldCheck, HeartHandshake } from 'lucide-react';

export const BrewingGuide: React.FC = () => {
  return (
    <section id="brewing-guide" className="w-full py-20 bg-[#F2ECE4] text-[#2F2219] select-none">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 space-y-20">
        
        {/* Brewing Guide Title */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C] text-sm font-bold mb-3">
            <Flame className="w-4 h-4" />
            <span>أسرار الصب والتحضير الاحترافي</span>
          </div>
          <h2 className="font-ruqaa font-bold text-4xl md:text-5xl text-[#3B2719] mb-4">
            دليل تحضير فنجان القهوة المثالي (93°C)
          </h2>
          <p className="font-cairo text-[#2F2219]/80 text-base md:text-lg leading-relaxed">
            للحصول على كريمة ذهبية كثيفة واستخلاص كامل لزيوت البن العطرية، اتبع إرشادات باريستا أبو عوف:
          </p>
        </div>

        {/* 3 Preparation Methods */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* 1. Turkish Coffee */}
          <div className="bg-white p-8 rounded-3xl border border-[#D9CEC1] shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5E3C]/10 text-[#8B5E3C] flex items-center justify-center font-bold text-xl mb-6">
              ☕
            </div>
            <h3 className="font-bold text-xl text-[#3B2719] mb-2">
              القهوة التركية الكلاسيكية
            </h3>
            <p className="text-xs text-[#2F2219]/70 leading-relaxed mb-6">
              طريقة الإعداد في الكنكة النحاسية التقليدية لإنتاج وش مخملي متماسك ونكهة هيل ومستكة ساحرة.
            </p>

            <div className="space-y-3 text-xs border-t border-[#D9CEC1]/60 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Droplet className="w-4 h-4 text-[#8B5E3C]" />
                  <span>نسبة الماء:</span>
                </span>
                <span className="font-bold text-[#3B2719]">70 مل ماء بارد</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Flame className="w-4 h-4 text-[#8B5E3C]" />
                  <span>كمية البن:</span>
                </span>
                <span className="font-bold text-[#3B2719]">ملعقتان ممتلئتان (8-10 جم)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Clock className="w-4 h-4 text-[#8B5E3C]" />
                  <span>درجة الحرارة:</span>
                </span>
                <span className="font-bold text-[#3B2719]">نار هادئة جداً (شمعة)</span>
              </div>
            </div>
          </div>

          {/* 2. Espresso */}
          <div className="bg-white p-8 rounded-3xl border border-[#D9CEC1] shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5E3C]/10 text-[#8B5E3C] flex items-center justify-center font-bold text-xl mb-6">
              ⚡
            </div>
            <h3 className="font-bold text-xl text-[#3B2719] mb-2">
              اسبريسو 9 بار (كريمة النمر)
            </h3>
            <p className="text-xs text-[#2F2219]/70 leading-relaxed mb-6">
              استخلاص مركّز تحت ضغط 9 بار يمنحك طبقة الـ Crema المخططة التي تذوب في الفم مع نوتات الشوكولاتة.
            </p>

            <div className="space-y-3 text-xs border-t border-[#D9CEC1]/60 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Gauge className="w-4 h-4 text-[#8B5E3C]" />
                  <span>ضغط الاستخلاص:</span>
                </span>
                <span className="font-bold text-[#3B2719]">9 BAR ثابت</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Droplet className="w-4 h-4 text-[#8B5E3C]" />
                  <span>حرارة الماء:</span>
                </span>
                <span className="font-bold text-[#3B2719]">93°C دقيقة</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Clock className="w-4 h-4 text-[#8B5E3C]" />
                  <span>وقت الاستخلاص:</span>
                </span>
                <span className="font-bold text-[#3B2719]">26 - 28 ثانية (دبل شوت)</span>
              </div>
            </div>
          </div>

          {/* 3. V60 Filter */}
          <div className="bg-white p-8 rounded-3xl border border-[#D9CEC1] shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5E3C]/10 text-[#8B5E3C] flex items-center justify-center font-bold text-xl mb-6">
              🌪️
            </div>
            <h3 className="font-bold text-xl text-[#3B2719] mb-2">
              التقطير بالفلتر (V60 Drip)
            </h3>
            <p className="text-xs text-[#2F2219]/70 leading-relaxed mb-6">
              الصب في حلزونات من المركز إلى الأطراف لإبراز إيحاءات حبوب البن الفاكهية والياسمين والخوخ الطبيعي.
            </p>

            <div className="space-y-3 text-xs border-t border-[#D9CEC1]/60 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Droplet className="w-4 h-4 text-[#8B5E3C]" />
                  <span>نسبة البن للماء:</span>
                </span>
                <span className="font-bold text-[#3B2719]">1:15 (15جم بن / 225جم ماء)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Clock className="w-4 h-4 text-[#8B5E3C]" />
                  <span>وقت الترطيب (Blooming):</span>
                </span>
                <span className="font-bold text-[#3B2719]">45 ثانية مع 40 مل</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#2F2219]/70">
                  <Flame className="w-4 h-4 text-[#8B5E3C]" />
                  <span>طريقة الصب:</span>
                </span>
                <span className="font-bold text-[#3B2719]">صب حلزوني بطيء وناعم</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Testimonials */}
        <div>
          <div className="text-center mb-10">
            <h3 className="font-ruqaa text-3xl font-bold text-[#3B2719] mb-2">
              ماذا يقول عشاق قهوة أبو عوف في مصر؟
            </h3>
            <p className="text-xs text-[#2F2219]/70">تقييمات موثقة من زبائننا في مختلف المحافظات</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <div
                key={idx}
                className="bg-white p-6 rounded-3xl border border-[#D9CEC1] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex text-amber-500 mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs text-[#2F2219]/80 leading-relaxed italic mb-4">
                    "{t.comment}"
                  </p>
                </div>

                <div className="pt-3 border-t border-[#D9CEC1]/50 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-[#3B2719]">{t.name}</div>
                    <div className="text-[11px] text-[#2F2219]/60">{t.city}</div>
                  </div>
                  <span className="text-[10px] bg-[#FAF6F0] px-2 py-1 rounded text-[#8B5E3C] font-semibold">
                    {t.product}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Brand Guarantees */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-[#D9CEC1]">
          <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#D9CEC1]">
            <Award className="w-6 h-6 text-[#8B5E3C] flex-shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-[#3B2719]">بن نقي 100%</div>
              <div className="text-[#2F2219]/60">خالي تماماً من الشوائب</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#D9CEC1]">
            <Flame className="w-6 h-6 text-[#8B5E3C] flex-shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-[#3B2719]">تحميص طازج 48H</div>
              <div className="text-[#2F2219]/60">يصلك فور خروجه من الفرن</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#D9CEC1]">
            <ShieldCheck className="w-6 h-6 text-[#8B5E3C] flex-shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-[#3B2719]">ضمان استرجاع</div>
              <div className="text-[#2F2219]/60">استبدال أو استرجاع بكل سهولة</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#D9CEC1]">
            <HeartHandshake className="w-6 h-6 text-[#8B5E3C] flex-shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-[#3B2719]">توصيل لكافة المحافظات</div>
              <div className="text-[#2F2219]/60">من الإسكندرية لأسوان</div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
