import React, { useMemo, useState } from 'react';
import { STORE_PRODUCTS } from '../data/coffeeProducts';
import { StoreProduct } from '../types';
import { ProductPackaging } from './ProductPackaging';
import {
  Star,
  ShoppingBag,
  Zap,
  Flame,
  Award,
  Check,
  Search,
  Eye,
  X,
  SlidersHorizontal,
} from 'lucide-react';

interface StoreSectionProps {
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onAddToCart: (
    product: StoreProduct,
    selectedWeight: string,
    selectedGrind: string,
    price: number
  ) => void;
  onQuickBuy: (
    product: StoreProduct,
    selectedWeight: string,
    selectedGrind: string,
    price: number
  ) => void;
  onOpenCart: () => void;
}

type SortKey = 'popular' | 'price_asc' | 'price_desc' | 'rating';

export const StoreSection: React.FC<StoreSectionProps> = ({
  searchQuery: externalSearch,
  onSearchQueryChange,
  onAddToCart,
  onQuickBuy,
  onOpenCart,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('popular');
  const [selectedWeights, setSelectedWeights] = useState<Record<string, string>>({});
  const [selectedGrinds, setSelectedGrinds] = useState<Record<string, string>>({});
  const [addedToast, setAddedToast] = useState<{ name: string; price: number } | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<StoreProduct | null>(null);

  const searchValue = externalSearch !== undefined ? externalSearch : localSearch;
  const setSearchValue = (v: string) => {
    setLocalSearch(v);
    if (onSearchQueryChange) onSearchQueryChange(v);
  };

  const categories = [
    { id: 'all', label: 'جميع المنتجات', count: STORE_PRODUCTS.length },
    {
      id: 'turkish',
      label: 'تركي محوج وسادة وعربي',
      count: STORE_PRODUCTS.filter((p) => p.category === 'turkish').length,
    },
    {
      id: 'specialty',
      label: 'مختصة واسبريسو',
      count: STORE_PRODUCTS.filter((p) => p.category === 'specialty').length,
    },
    {
      id: 'flavored',
      label: 'فرنسية ونكهات',
      count: STORE_PRODUCTS.filter((p) => p.category === 'flavored').length,
    },
    {
      id: 'pods',
      label: 'كبسولات نسبريسو',
      count: STORE_PRODUCTS.filter((p) => p.category === 'pods').length,
    },
    {
      id: 'gifts',
      label: 'بوكسات الهدايا',
      count: STORE_PRODUCTS.filter((p) => p.category === 'gifts').length,
    },
  ];

  const getComputedPrice = (product: StoreProduct) => {
    const chosenWeight = selectedWeights[product.id] || product.weight;
    const weightObj = product.availableWeights.find((w) => w.label === chosenWeight);
    const multiplier = weightObj ? weightObj.multiplier : 1.0;
    return Math.round(product.price * multiplier);
  };

  const filteredProducts = useMemo(() => {
    const q = searchValue.trim().toLowerCase();
    const list = STORE_PRODUCTS.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.englishName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.roastLevel.toLowerCase().includes(q) ||
        p.flavorNotes.some((n) => n.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => Number(!!b.isBestSeller) - Number(!!a.isBestSeller) || b.reviewsCount - a.reviewsCount);

    return sorted;
  }, [selectedCategory, searchValue, sortBy]);

  const handleWeightChange = (productId: string, weightLabel: string) => {
    setSelectedWeights((prev) => ({ ...prev, [productId]: weightLabel }));
  };

  const handleGrindChange = (productId: string, grindLabel: string) => {
    setSelectedGrinds((prev) => ({ ...prev, [productId]: grindLabel }));
  };

  const handleAdd = (product: StoreProduct) => {
    const weight = selectedWeights[product.id] || product.availableWeights[0]?.label || product.weight;
    const grind =
      product.category === 'pods'
        ? 'كبسولات ألومنيوم محكمة'
        : product.category === 'gifts'
          ? 'تغليف هدايا فاخر'
          : selectedGrinds[product.id] || 'مطحون تركي ناعم';
    const price = getComputedPrice(product);

    onAddToCart(product, weight, grind, price);
    setAddedToast({ name: product.name, price });
    window.setTimeout(() => setAddedToast(null), 3500);
  };

  const handleBuy = (product: StoreProduct) => {
    const weight = selectedWeights[product.id] || product.availableWeights[0]?.label || product.weight;
    const grind =
      product.category === 'pods'
        ? 'كبسولات ألومنيوم محكمة'
        : product.category === 'gifts'
          ? 'تغليف هدايا فاخر'
          : selectedGrinds[product.id] || 'مطحون تركي ناعم';
    const price = getComputedPrice(product);

    onQuickBuy(product, weight, grind, price);
  };

  return (
    <section
      id="store-section"
      className="relative w-full py-20 px-4 md:px-8 bg-[#FAF6F0] text-[#2F2219]"
    >
      {/* Toast Notification with Open Cart action */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2F2219] text-[#F2ECE4] px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-[#C9A27E]/40 animate-slideUp max-w-[92vw]">
          <div className="w-8 h-8 rounded-full bg-[#8B5E3C] flex items-center justify-center text-white flex-shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-xs">تمت الإضافة للسلة ({addedToast.price} ج.م)</div>
            <div className="text-[11px] text-[#C8B8A9] truncate max-w-[200px]">
              {addedToast.name}
            </div>
          </div>
          <button
            onClick={() => {
              setAddedToast(null);
              onOpenCart();
            }}
            className="px-3 py-1.5 rounded-lg bg-[#C9A27E] text-[#2F2219] text-[11px] font-extrabold hover:bg-[#F2ECE4] transition-colors cursor-pointer flex-shrink-0"
          >
            عرض السلة
          </button>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C] text-xs md:text-sm font-bold mb-3">
            <Award className="w-4 h-4" />
            <span>محمصة أبو عوف الرسمية · إرث البن الفاخر</span>
          </div>

          <h2 className="font-ruqaa font-bold text-4xl md:text-6xl text-[#3B2719] mb-4 leading-tight">
            توليفات ومحاصيل قهوة أبو عوف
          </h2>

          <p className="font-cairo text-[#2F2219]/80 text-sm md:text-lg leading-relaxed">
            من حبوب البن الخضراء المنتقاة من البرازيل وكولومبيا وإثيوبيا إلى مطاحننا في مصر.. تحميص طازج يومياً، نكهات نقية، وأسعار بالجنيه المصري مع دفع محلي فوري.
          </p>
        </div>

        {/* Search + Sort Toolbar */}
        <div className="max-w-4xl mx-auto mb-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B5E3C] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="ابحث عن بن محوج، سادة، اسبريسو، حبهان، بندق..."
              className="w-full pr-11 pl-10 py-3 bg-white border border-[#D9CEC1] rounded-2xl text-sm font-semibold text-[#2F2219] placeholder:text-[#2F2219]/45 focus:outline-none focus:border-[#8B5E3C] shadow-xs"
            />
            {searchValue && (
              <button
                onClick={() => setSearchValue('')}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-[#2F2219]/50 hover:text-[#2F2219] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative flex items-center sm:w-56">
            <SlidersHorizontal className="w-4 h-4 text-[#8B5E3C] absolute right-3.5 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full pr-10 pl-4 py-3 bg-white border border-[#D9CEC1] rounded-2xl text-xs md:text-sm font-bold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C] shadow-xs cursor-pointer"
            >
              <option value="popular">الترتيب: الأكثر مبيعاً</option>
              <option value="price_asc">السعر: من الأقل للأعلى</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
              <option value="rating">التقييم: الأعلى تقييماً</option>
            </select>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center justify-start md:justify-center gap-2 md:gap-2.5 overflow-x-auto pb-4 mb-10 scrollbar-none">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 md:px-5 py-2.5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 active:scale-95 ${
                  isActive
                    ? 'bg-[#3B2719] text-[#F2ECE4] shadow-md'
                    : 'bg-white text-[#2F2219]/85 hover:bg-[#EFE8DC] border border-[#D9CEC1]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-[#C9A27E] text-[#2F2219]' : 'bg-[#F2ECE4] text-[#8B5E3C]'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Empty Search State */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-[#D9CEC1]">
            <div className="font-ruqaa text-3xl text-[#3B2719] mb-2">لا توجد نتائج مطابقة</div>
            <p className="text-sm text-[#2F2219]/70 mb-5">
              جرّب البحث بكلمة أخرى مثل «محوج» أو «اسبريسو» أو «بندق».
            </p>
            <button
              onClick={() => {
                setSearchValue('');
                setSelectedCategory('all');
              }}
              className="px-6 py-2.5 bg-[#8B5E3C] text-white rounded-full text-sm font-bold hover:bg-[#3B2719] transition-colors cursor-pointer"
            >
              عرض جميع المنتجات
            </button>
          </div>
        ) : (
          /* Product Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const currentWeight =
                selectedWeights[product.id] || product.availableWeights[0]?.label || product.weight;
              const currentGrind = selectedGrinds[product.id] || 'مطحون تركي ناعم';
              const currentPrice = getComputedPrice(product);
              const originalMultiplied = product.originalPrice
                ? Math.round(
                    product.originalPrice *
                      (product.availableWeights.find((w) => w.label === currentWeight)?.multiplier || 1)
                  )
                : null;
              const discountPct =
                originalMultiplied && originalMultiplied > currentPrice
                  ? Math.round(((originalMultiplied - currentPrice) / originalMultiplied) * 100)
                  : null;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-3xl overflow-hidden border border-[#D9CEC1]/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group"
                >
                  {/* Bespoke Packaging Stage */}
                  <div className="relative h-68 bg-gradient-to-b from-[#F4EEE6] to-[#EAE0D3] overflow-hidden flex items-center justify-center p-6">
                    {/* Subtle radial spotlight behind bag */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.55) 0%, rgba(234,224,211,0) 70%)',
                      }}
                    />

                    <ProductPackaging
                      palette={product.palette}
                      name={product.name}
                      weight={currentWeight}
                    />

                    {/* Top Right Badges */}
                    <div className="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                      {product.isBestSeller && (
                        <span className="px-2.5 py-1 bg-[#8B5E3C] text-white text-[11px] font-bold rounded-full shadow flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          <span>الأكثر طلباً</span>
                        </span>
                      )}
                      {product.isNew && (
                        <span className="px-2.5 py-1 bg-[#2F2219] text-[#F2ECE4] text-[11px] font-bold rounded-full shadow">
                          محصول جديد
                        </span>
                      )}
                      {discountPct && (
                        <span className="px-2.5 py-0.5 bg-emerald-700 text-white text-[11px] font-bold rounded-full shadow">
                          وفر {discountPct}%
                        </span>
                      )}
                    </div>

                    {/* Top Left Roast & Quick View */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2 items-start">
                      <span className="px-2.5 py-1 bg-white/95 text-[#3B2719] text-[11px] font-bold rounded-full border border-[#C8B8A9]">
                        {product.roastLevel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(product)}
                        aria-label="نظرة سريعة"
                        className="w-8 h-8 rounded-full bg-white/95 border border-[#C8B8A9] text-[#3B2719] flex items-center justify-center hover:bg-[#3B2719] hover:text-white transition-colors cursor-pointer shadow-sm"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Intensity Meter */}
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between bg-white/92 px-3 py-1.5 rounded-xl border border-[#D9CEC1]/70 text-[11px]">
                      <span className="text-[#3B2719] font-bold">شدة القهوة: {product.intensity}/10</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 rounded-xs ${
                              i < product.intensity ? 'bg-[#8B5E3C]' : 'bg-[#E2D8CB]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Rating */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="flex text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-[#2F2219]">{product.rating}</span>
                        <span className="text-[11px] text-[#2F2219]/60">
                          ({product.reviewsCount} تقييم)
                        </span>
                      </div>

                      <h3
                        onClick={() => setQuickViewProduct(product)}
                        className="font-bold text-base md:text-lg text-[#3B2719] mb-1 line-clamp-2 leading-snug group-hover:text-[#8B5E3C] transition-colors cursor-pointer"
                      >
                        {product.name}
                      </h3>

                      <p className="text-xs text-[#2F2219]/75 mb-3.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>

                      {/* Flavor Notes */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {product.flavorNotes.slice(0, 3).map((note, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-[#F2ECE4] text-[#3B2719] text-[11px] font-semibold rounded-md border border-[#C8B8A9]/50"
                          >
                            {note}
                          </span>
                        ))}
                      </div>

                      {/* Weight Selector */}
                      <div className="mb-3.5">
                        <label className="block text-[11px] font-bold text-[#3B2719] mb-1.5">
                          اختر الوزن / العبوة:
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {product.availableWeights.map((w) => (
                            <button
                              key={w.label}
                              type="button"
                              onClick={() => handleWeightChange(product.id, w.label)}
                              className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                                currentWeight === w.label
                                  ? 'bg-[#2F2219] text-[#F2ECE4] border-[#2F2219]'
                                  : 'bg-[#FAF6F0] text-[#2F2219]/85 border-[#D9CEC1] hover:border-[#8B5E3C]'
                              }`}
                            >
                              {w.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Grind Selector */}
                      {product.category !== 'pods' && product.category !== 'gifts' && (
                        <div className="mb-4">
                          <label className="block text-[11px] font-bold text-[#3B2719] mb-1">
                            درجة الطحن:
                          </label>
                          <select
                            value={currentGrind}
                            onChange={(e) => handleGrindChange(product.id, e.target.value)}
                            className="w-full py-2 px-3 bg-[#FAF6F0] border border-[#D9CEC1] rounded-xl text-xs font-bold text-[#2F2219] focus:outline-none focus:border-[#8B5E3C] cursor-pointer"
                          >
                            <option value="مطحون تركي ناعم">مطحون تركي ناعم (كنكة)</option>
                            <option value="حبوب كاملة غير مطحونة">حبوب كاملة (طحن طازج)</option>
                            <option value="مطحون اسبريسو ناعم">مطحون اسبريسو (9-15 بار)</option>
                            <option value="مطحون وسط فلتر / V60">مطحون وسط (فلتر / V60)</option>
                            <option value="مطحون خشن فرنش بريس">مطحون خشن (فرنش بريس)</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Price & Actions */}
                    <div className="pt-3.5 border-t border-[#D9CEC1]/60 flex flex-col gap-3">
                      <div className="flex items-end justify-between">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-[#3B2719]">
                            {currentPrice}{' '}
                            <span className="text-xs font-bold text-[#8B5E3C]">ج.م</span>
                          </span>
                          {originalMultiplied && originalMultiplied > currentPrice && (
                            <span className="text-xs text-[#2F2219]/45 line-through">
                              {originalMultiplied} ج.م
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                          متوفر الآن
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleAdd(product)}
                          className="py-2.5 px-3 bg-[#2F2219] hover:bg-[#8B5E3C] text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>أضف للسلة</span>
                        </button>

                        <button
                          onClick={() => handleBuy(product)}
                          className="py-2.5 px-3 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>شراء فوري</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#1F150F]/70 flex items-center justify-center p-4"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#D9CEC1] animate-scaleIn"
          >
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="bg-gradient-to-b from-[#F4EEE6] to-[#E6D9C9] p-8 flex items-center justify-center relative min-h-[260px]">
                <ProductPackaging
                  palette={quickViewProduct.palette}
                  name={quickViewProduct.name}
                  weight={
                    selectedWeights[quickViewProduct.id] ||
                    quickViewProduct.availableWeights[0]?.label ||
                    quickViewProduct.weight
                  }
                />
                <button
                  onClick={() => setQuickViewProduct(null)}
                  className="md:hidden absolute top-4 left-4 w-9 h-9 rounded-full bg-white text-[#2F2219] flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex flex-col justify-between gap-4 relative">
                <button
                  onClick={() => setQuickViewProduct(null)}
                  className="hidden md:flex absolute top-4 left-4 w-8 h-8 rounded-full bg-[#FAF6F0] text-[#2F2219] items-center justify-center hover:bg-[#EFE8DC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div>
                  <span className="inline-block text-[11px] font-bold text-[#8B5E3C] bg-[#8B5E3C]/10 px-2.5 py-0.5 rounded-full mb-2">
                    تحميص {quickViewProduct.roastLevel} · شدة {quickViewProduct.intensity}/10
                  </span>
                  <h3 className="font-bold text-xl text-[#3B2719] leading-snug mb-1">
                    {quickViewProduct.name}
                  </h3>
                  {quickViewProduct.origin && (
                    <div className="text-xs text-[#8B5E3C] font-semibold mb-3">
                      المصدر: {quickViewProduct.origin}
                    </div>
                  )}
                  <p className="text-xs text-[#2F2219]/80 leading-relaxed mb-4">
                    {quickViewProduct.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {quickViewProduct.flavorNotes.map((n, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-[#F2ECE4] text-[#3B2719] text-[11px] font-bold rounded-lg"
                      >
                        {n}
                      </span>
                    ))}
                  </div>

                  <div className="text-xs font-bold text-[#3B2719] mb-1.5">الوزن:</div>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {quickViewProduct.availableWeights.map((w) => {
                      const active =
                        (selectedWeights[quickViewProduct.id] ||
                          quickViewProduct.availableWeights[0]?.label) === w.label;
                      return (
                        <button
                          key={w.label}
                          onClick={() => handleWeightChange(quickViewProduct.id, w.label)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#2F2219] text-white border-[#2F2219]'
                              : 'bg-[#FAF6F0] text-[#2F2219] border-[#D9CEC1]'
                          }`}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#D9CEC1] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-2xl font-black text-[#3B2719]">
                      {getComputedPrice(quickViewProduct)}{' '}
                      <span className="text-xs font-bold text-[#8B5E3C]">ج.م</span>
                    </div>
                    <div className="text-[11px] text-[#2F2219]/60">شامل ضريبة القيمة المضافة</div>
                  </div>
                  <button
                    onClick={() => {
                      handleAdd(quickViewProduct);
                      setQuickViewProduct(null);
                    }}
                    className="px-5 py-3 bg-[#8B5E3C] hover:bg-[#3B2719] text-white rounded-xl text-xs font-bold shadow cursor-pointer flex items-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>أضف للسلة</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
