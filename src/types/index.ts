export interface Product3D {
  id: string;
  name: string;
  arName: string;
  notes: string;
  arNotes: string;
  bagColor: string;
  labelColor: string;
  inkColor: string;
  labelInkColor: string;
  price: number;
  roast: string;
  origin: string;
}

export interface PackagingPalette {
  body: string;
  bodyDark: string;
  band: string;
  accent: string;
  ink: string;
  bandInk: string;
  kind: 'pouch' | 'pods' | 'giftbox';
  badgeText: string;
}

export interface StoreProduct {
  id: string;
  name: string;
  englishName: string;
  category: 'turkish' | 'specialty' | 'flavored' | 'pods' | 'gifts';
  price: number;
  originalPrice?: number;
  weight: string;
  availableWeights: { label: string; multiplier: number }[];
  roastLevel: 'فاتح' | 'وسط' | 'غامق' | 'محوج سوبر' | 'محوج إكسترا';
  intensity: number; // 1-10
  description: string;
  flavorNotes: string[];
  origin?: string;
  inStock: boolean;
  rating: number;
  reviewsCount: number;
  isBestSeller?: boolean;
  isNew?: boolean;
  image: string;
  palette: PackagingPalette;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  weight: string;
  grind: string;
  price: number;
  quantity: number;
  image: string;
  palette?: PackagingPalette;
}

export type PaymentMethod = 'instapay' | 'vodafone_cash' | 'meeza_card' | 'valu' | 'cod';
export type WalletProvider = 'فودافون كاش' | 'أورنج كاش' | 'اتصالات كاش' | 'WE Pay';

export interface CheckoutForm {
  fullName: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  walletProvider?: WalletProvider;
  vodafoneNumber?: string;
  instapayReference?: string;
  cardHolder?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  valuMonths?: 3 | 6 | 12;
}

export interface OrderConfirmation {
  orderId: string;
  date: string;
  customer: CheckoutForm;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  estimatedDelivery: string;
  couponCode?: string | null;
}
