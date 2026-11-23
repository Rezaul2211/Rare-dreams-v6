export interface BannerSlide {
  id: number;
  image: string;
  title: string;
  titleAccent?: string;
  subtitle: string;
  link: string;
  tag?: string;
  theme?: 'dark' | 'pink' | 'olive' | 'light';
  tagColor?: string;
  titleColor?: string;
  accentColor?: string;
  subtitleColor?: string;
  buttonBg?: string;
  buttonText?: string;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  code?: string; // Unique short code (e.g. RD001, RD002) for clean URL and display
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  comparePrice?: number;
  originalPrice?: number;
  costPrice?: number;
  discount?: number;
  discountPercentage?: number;
  isFlashSale?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  dailyDrop?: boolean;
  daily_drop?: boolean;
  isBestSeller?: boolean;
  isMostLoved?: boolean;
  mega_sale?: boolean;
  popularityScore?: number;
  rating?: number;
  reviewsCount?: number;
  stockQuantity: number;
  inStock?: boolean;
  sizes?: string[];
  colors?: string[];
  sizeOptions?: string[];
  colorOptions?: string[];
  colorStocks?: Record<string, number>; // Stock per color (e.g. { "Red": 5, "Blue": 3 })
  colorImageMap?: Record<string, string>; // Maps color name to exact image URL (e.g. { 'Black': 'https://...', 'Blue': 'https://...' })
  brand?: string;
  material?: string; // Fabric / ফ্যাব্রিক
  fit?: string; // Fit / ফিট
  sleeve?: string; // Sleeve / স্লিভ
  collar?: string; // Collar / কলার
  pocket?: string; // Pocket / পকেট
  usage?: string; // Usage / ব্যবহার
  specifications?: ProductSpecification[];
  description: string;
  images: string[];
  image?: string;
  videoUrl?: string;
  status: 'published' | 'draft';
  sku?: string;
  createdAt: any;
  updatedAt?: any;
}

export interface CartItem extends Product {
  cartItemId: string;
  selectedSize?: string;
  selectedColor?: string;
  selectedColorImage?: string;
  quantity: number;
}

export interface AddressItem {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string; // Used for upazila/area or district
  district?: string;
  thana?: string;
  upazila?: string;
  email?: string;
  postalCode?: string;
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentMethodItem {
  id: string;
  type: 'bKash' | 'Nagad' | 'Card' | 'Bank';
  accountNumber: string;
  accountName: string;
  isDefault?: boolean;
}

export interface User {
  uid: string;
  id?: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  phone?: string;
  photoURL?: string;
  role: 'customer' | 'admin' | 'seller';
  addresses?: AddressItem[];
  paymentMethods?: PaymentMethodItem[];
  createdAt: any;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  address: string;
  email?: string;
  orderNotes?: string;
  deliveryArea?: string;
  city?: string;
  district?: string;
  upazila?: string;
  thana?: string;
  postalCode?: string;
  products: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: 'bKash' | 'nagad' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed';
  senderNumber?: string;
  transactionId?: string;
  status: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  courierName?: string;
  courierConsignmentId?: number | string;
  courierTrackingCode?: string;
  courierStatus?: string;
  courierBookedAt?: any;
  courierNote?: string;
  createdAt: any;
}

export interface StoreConfig {
  logoUrl?: string;
  faviconUrl?: string;
  facebookUrl: string;
  instagramUrl: string;
  whatsappNumber: string;
  youtubeUrl: string;
  tiktokUrl: string;
  helplineNumber: string;
  supportEmail: string;
  tradeLicenseNo: string;
  tinNo: string;
  dbidNo: string;
  address: string;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  // Steadfast Courier API Configuration
  steadfastApiKey?: string;
  steadfastSecretKey?: string;
  steadfastBaseUrl?: string;
  steadfastEnabled?: boolean;
  // SEO & Google Indexing Configuration
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  googleSiteVerification?: string;
  canonicalDomain?: string;
  ogImage?: string;
  // Tracking & Pixels
  facebookPixelId?: string;
  facebookPageId?: string;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  rating: number;
  comment: string;
  images?: string[];
  isVerifiedPurchase?: boolean;
  helpfulCount?: number;
  createdAt: any;
  adminReply?: string;
  adminReplyAt?: any;
}

export interface PriceAlert {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  initialPrice: number;
  targetPrice?: number;
  currentPrice: number;
  userEmail?: string;
  userPhone?: string;
  userId?: string;
  status: 'active' | 'triggered' | 'cancelled';
  createdAt: any;
  notifiedAt?: any;
  notifiedPrice?: number;
  notificationChannels?: ('email' | 'sms' | 'in_app')[];
}

export interface UserNotification {
  id: string;
  userId?: string;
  userEmail?: string;
  userPhone?: string;
  type: 'price_drop' | 'order_update' | 'promotion' | 'system';
  title: string;
  message: string;
  productId?: string;
  productName?: string;
  productImage?: string;
  oldPrice?: number;
  newPrice?: number;
  discountPercentage?: number;
  url?: string;
  read: boolean;
  createdAt: any;
}

