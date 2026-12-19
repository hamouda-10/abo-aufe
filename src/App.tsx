/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SplashCanvas } from './components/SplashCanvas';
import { Navbar } from './components/Navbar';
import { FilmSection } from './components/FilmSection';
import { CarouselSection } from './components/CarouselSection';
import { StoreSection } from './components/StoreSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { BrewingGuide } from './components/BrewingGuide';
import { Footer } from './components/Footer';
import { COUPON_CODES, POUR_STILL_URL } from './data/coffeeProducts';
import { CartItem, Product3D, StoreProduct, OrderConfirmation } from './types';

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [introActive, setIntroActive] = useState(false);

  const [reelTime, setReelTime] = useState(3.94);
  const [diveQ, setDiveQ] = useState(0);
  const [landingNavOpacity, setLandingNavOpacity] = useState(0);
  const [isPastCarousel, setIsPastCarousel] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  // Cart state persisted in localStorage
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('auf_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('auf_cart', JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  // Track scroll position for active nav section and sticky navbar visibility
  useEffect(() => {
    const handleScroll = () => {
      const sy = window.scrollY;
      const vh = window.innerHeight || 1;
      setIsPastCarousel(sy > vh * 4.2);

      const guideEl = document.getElementById('brewing-guide');
      const storeEl = document.getElementById('store-section');
      if (guideEl && guideEl.getBoundingClientRect().top < vh * 0.45) {
        setActiveSection('about');
      } else if (storeEl && storeEl.getBoundingClientRect().top < vh * 0.45) {
        setActiveSection('store');
      } else if (sy > vh * 0.8) {
        setActiveSection('process');
      } else {
        setActiveSection('hero');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Derived totals & dynamic coupon discount
  const subtotal = useMemo(
    () => cartItems.reduce((sum, it) => sum + it.price * it.quantity, 0),
    [cartItems]
  );

  const discount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    const rule = COUPON_CODES[appliedCoupon];
    if (!rule) return 0;
    if (rule.type === 'percent') return Math.round((subtotal * rule.value) / 100);
    return Math.min(rule.value, subtotal);
  }, [appliedCoupon, subtotal]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, it) => sum + it.quantity, 0),
    [cartItems]
  );

  // Nav opacity calculation
  const seg = (t: number, a: number, b: number) => Math.min(Math.max((t - a) / (b - a), 0), 1);
  const smooth = (x: number) => x * x * (3 - 2 * x);

  let navOpacity = 1.0;
  if (!isPastCarousel) {
    if (diveQ <= 0.005) {
      navOpacity = 1 - smooth(seg(reelTime, 5.85, 6.15));
    } else {
      navOpacity = landingNavOpacity;
    }
  }

  // Splash callbacks
  const handleSplashHandoff = useCallback(() => {
    setIntroActive(true);
    document.documentElement.classList.add('in');
  }, []);

  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  const handleReelTimeUpdate = useCallback((t: number, q: number) => {
    setReelTime(t);
    setDiveQ(q);
  }, []);

  const handleLandingNavChange = useCallback((op: number) => {
    setLandingNavOpacity(op);
  }, []);

  // Add 3D Carousel bag to cart
  const handleAddToCartFromCarousel = useCallback((prod: Product3D) => {
    const itemKey = `${prod.id}-250g-turkish`;
    setCartItems((prev) => {
      const existing = prev.find((it) => it.id === itemKey);
      if (existing) {
        return prev.map((it) => (it.id === itemKey ? { ...it, quantity: it.quantity + 1 } : it));
      }
      return [
        ...prev,
        {
          id: itemKey,
          productId: prod.id,
          name: `بن أبو عوف ${prod.arName}`,
          weight: '250 جرام',
          grind: 'مطحون تركي ناعم',
          price: prod.price,
          quantity: 1,
          image: POUR_STILL_URL,
          palette: {
            body: prod.bagColor,
            bodyDark: prod.bagColor,
            band: prod.labelColor,
            accent: prod.inkColor,
            ink: prod.inkColor,
            bandInk: prod.labelInkColor,
            kind: 'pouch',
            badgeText: prod.roast,
          },
        },
      ];
    });
    setIsCartOpen(true);
  }, []);

  // Add store product to cart
  const handleAddToCartFromStore = useCallback(
    (product: StoreProduct, weight: string, grind: string, price: number) => {
      const itemKey = `${product.id}-${weight}-${grind}`;
      setCartItems((prev) => {
        const existing = prev.find((it) => it.id === itemKey);
        if (existing) {
          return prev.map((it) => (it.id === itemKey ? { ...it, quantity: it.quantity + 1 } : it));
        }
        return [
          ...prev,
          {
            id: itemKey,
            productId: product.id,
            name: product.name,
            weight,
            grind,
            price,
            quantity: 1,
            image: product.image,
            palette: product.palette,
          },
        ];
      });
    },
    []
  );

  // Quick Buy
  const handleQuickBuy = useCallback(
    (product: StoreProduct, weight: string, grind: string, price: number) => {
      handleAddToCartFromStore(product, weight, grind, price);
      setIsCheckoutOpen(true);
    },
    [handleAddToCartFromStore]
  );

  const handleUpdateQuantity = useCallback((id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((it) => {
          if (it.id === id) {
            const newQty = it.quantity + delta;
            return newQty > 0 ? { ...it, quantity: newQty } : null;
          }
          return it;
        })
        .filter(Boolean) as CartItem[]
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  // Apply Coupon dynamically
  const handleApplyCoupon = useCallback(
    (code: string) => {
      const upper = code.trim().toUpperCase();
      const rule = COUPON_CODES[upper];
      if (!rule) {
        return { success: false, message: 'كود الخصم غير صحيح. جرّب ABUAUF10 أو WELCOME.' };
      }
      setAppliedCoupon(upper);
      const disc =
        rule.type === 'percent'
          ? Math.round((subtotal * rule.value) / 100)
          : Math.min(rule.value, subtotal);
      return {
        success: true,
        message: `تم تفعيل ${rule.label} (-${disc} ج.م)`,
      };
    },
    [subtotal]
  );

  const handleNavigateSection = useCallback((sectionId: string) => {
    if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (sectionId === 'process') {
      window.scrollTo({ top: window.innerHeight * 1.4, behavior: 'smooth' });
    } else if (sectionId === 'store' || sectionId === 'products') {
      document.getElementById('store-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (sectionId === 'roastery' || sectionId === 'about') {
      document.getElementById('brewing-guide')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleOrderSuccess = useCallback((_order: OrderConfirmation) => {
    setCartItems([]);
    setAppliedCoupon(null);
  }, []);

  return (
    <div className="relative w-full min-h-screen bg-[#F2ECE4] text-[#2F2219] overflow-x-clip">
      {/* 1. Splash Screen Canvas (2.05s on load) */}
      {!splashDone && (
        <SplashCanvas onHandoff={handleSplashHandoff} onComplete={handleSplashComplete} />
      )}

      {/* 2. Fixed Top Navigation */}
      <Navbar
        opacity={navOpacity}
        cartCount={totalCartCount}
        activeSection={activeSection}
        userName={userName}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateSection={handleNavigateSection}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <main className="relative w-full">
        {/* 3. Section 1: Scroll-scrubbed Green-screen Film (500vh) */}
        <FilmSection
          introActive={introActive}
          onReelTimeUpdate={handleReelTimeUpdate}
          onExploreStore={() => handleNavigateSection('store')}
        />

        {/* 4. Section 2: 3D Ring Carousel & Circle Reveal (Three.js) */}
        <CarouselSection
          diveQ={diveQ}
          reelTime={reelTime}
          onLandingNavChange={handleLandingNavChange}
          onAddToCart={handleAddToCartFromCarousel}
          onExploreStore={() => handleNavigateSection('store')}
        />

        {/* 5. Section 3: Abu Auf Specialty Coffee Boutique & Store */}
        <StoreSection
          onAddToCart={handleAddToCartFromStore}
          onQuickBuy={handleQuickBuy}
          onOpenCart={() => setIsCartOpen(true)}
        />

        {/* 6. Section 4: 93°C Extraction Guide & Roastery Heritage */}
        <BrewingGuide />
      </main>

      {/* 7. Footer */}
      <Footer />

      {/* Floating Quick Cart Pill on Mobile while browsing store */}
      {totalCartCount > 0 && isPastCarousel && !isCartOpen && !isCheckoutOpen && (
        <button
          onClick={() => setIsCartOpen(true)}
          className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-5 py-3 bg-[#3B2719] text-[#F2ECE4] rounded-full shadow-2xl border border-[#C9A27E]/50 flex items-center gap-3 text-xs font-bold active:scale-95 transition-transform"
        >
          <span className="flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#C9A27E]" />
            <span>السلة ({totalCartCount})</span>
          </span>
          <span className="w-px h-4 bg-[#C9A27E]/40" />
          <span className="text-[#F0C892] font-black">{Math.max(0, subtotal - discount)} ج.م</span>
        </button>
      )}

      {/* 8. Slide-over Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        discount={discount}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={() => setAppliedCoupon(null)}
        appliedCoupon={appliedCoupon}
      />

      {/* 9. Local Egyptian Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cartItems}
        subtotal={subtotal}
        discount={discount}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* 10. In-App Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSignedIn={(firstName) => setUserName(firstName)}
      />
    </div>
  );
}
