import React from 'react';
import { 
  FileText, 
  MapPin, 
  Home, 
  Shield, 
  CreditCard, 
  ShoppingBag, 
  User, 
  Phone, 
  Calendar 
} from 'lucide-react';
import { Order } from '../types';
import Logo from './Logo';

interface OrderInvoiceProps {
  order: Order;
  onCopyAddress?: () => void;
  isAddressCopied?: boolean;
}

export const OrderInvoice: React.FC<OrderInvoiceProps> = ({
  order
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const paperRef = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);
  const [measuredHeight, setMeasuredHeight] = React.useState(1000);

  const TARGET_WIDTH = 700;

  React.useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const parent = containerRef.current.parentElement;
      const parentWidth = parent ? parent.clientWidth : window.innerWidth;
      const availableWidth = Math.max(300, parentWidth - 12);
      
      if (availableWidth < TARGET_WIDTH) {
        setScale(availableWidth / TARGET_WIDTH);
      } else {
        setScale(1);
      }

      if (paperRef.current) {
        setMeasuredHeight(paperRef.current.scrollHeight || 1000);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current?.parentElement) {
      ro = new ResizeObserver(updateScale);
      ro.observe(containerRef.current.parentElement);
      if (paperRef.current) {
        ro.observe(paperRef.current);
      }
    }

    return () => {
      window.removeEventListener('resize', updateScale);
      ro?.disconnect();
    };
  }, []);

  const districtName = order.district || (order.city?.includes(',') ? order.city.split(',').pop()?.trim() : order.city) || 'ঢাকা';
  const thanaName = order.thana || (order.city?.includes(',') ? order.city.split(',')[0]?.trim() : '') || 'Bashundhara R/A';
  const fullStreetAddress = order.address || order.shippingAddress || 'N/A';
  const customerPhone = order.phone || '';
  const customerName = order.customerName || order.name || 'Guest Customer';

  const orderDateFormatted = React.useMemo(() => {
    if (!order.createdAt) return '9/18/2026';
    try {
      const d = (order.createdAt as any)?.toDate ? (order.createdAt as any).toDate() : new Date(order.createdAt);
      return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
    } catch {
      return '9/18/2026';
    }
  }, [order.createdAt]);

  const items = order.products || order.items || [];
  const shippingCost = Number(order.shippingCost || order.shipping || order.deliveryCost || 0);
  const totalAmount = Number(order.total || 0);
  const subtotal = Math.max(0, totalAmount - shippingCost);

  // Status display in English (Delivered, Processing, Confirmed, Pending)
  const statusDisplay = order.status || 'Delivered';

  // Payment Method
  const paymentMethodDisplay = order.paymentMethod === 'COD' || !order.paymentMethod
    ? 'Cash on Delivery (COD)'
    : `${order.paymentMethod}`;

  return (
    <div 
      ref={containerRef}
      className="invoice-outer-wrapper w-full flex justify-center items-start overflow-hidden py-1"
      style={{
        height: scale < 1 ? `${Math.ceil(measuredHeight * scale) + 8}px` : 'auto'
      }}
    >
      <div 
        ref={paperRef}
        id="invoice-document"
        className="invoice-paper relative bg-white rounded-3xl border border-sky-100/90 shadow-sm p-7 font-sans text-neutral-900 leading-normal select-text box-border shrink-0"
        style={{
          width: `${TARGET_WIDTH}px`,
          minWidth: `${TARGET_WIDTH}px`,
          maxWidth: `${TARGET_WIDTH}px`,
          transform: scale < 1 ? `scale(${scale})` : 'none',
          transformOrigin: 'top center',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 55%, #F4F8FD 100%)',
        }}
      >
        {/* Soft Decorative Botanical Foliage Watermark */}
        <div 
          aria-hidden="true" 
          className="pointer-events-none absolute -top-8 -right-6 w-64 h-64 opacity-25 text-sky-400"
        >
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M120 20 C140 60, 190 70, 180 120 C170 170, 110 170, 80 140 C50 110, 70 50, 120 20 Z" fill="currentColor" opacity="0.35" />
            <path d="M140 40 C170 60, 190 90, 170 130 C150 170, 100 160, 70 120 C40 80, 100 20, 140 40 Z" fill="#60A5FA" opacity="0.2" />
            <path d="M160 30 C175 45, 180 70, 165 85 C150 100, 125 95, 120 75 C115 55, 145 15, 160 30 Z" fill="#93C5FD" opacity="0.5" />
            <path d="M185 80 C195 95, 195 115, 185 125 C175 135, 155 130, 150 115 C145 100, 175 65, 185 80 Z" fill="#BAE6FD" opacity="0.6" />
          </svg>
        </div>

        <div 
          aria-hidden="true" 
          className="pointer-events-none absolute -bottom-8 -right-6 w-72 h-72 opacity-25 text-sky-400"
        >
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M130 180 C170 160, 185 120, 160 80 C135 40, 95 60, 70 95 C45 130, 90 200, 130 180 Z" fill="#93C5FD" opacity="0.3" />
            <path d="M165 140 C185 125, 190 100, 175 85 C160 70, 140 80, 130 95 C120 110, 145 155, 165 140 Z" fill="#60A5FA" opacity="0.35" />
            <path d="M120 170 C140 160, 150 140, 140 125 C130 110, 110 115, 100 130 C90 145, 100 180, 120 170 Z" fill="#BAE6FD" opacity="0.5" />
          </svg>
        </div>

        {/* 1. TOP HEADER: EXACT SINGLE LOGO (LEFT) + SLOGAN (RIGHT) */}
        <header className="relative z-10 flex items-center justify-between gap-4 pb-4 border-b border-sky-100/90">
          <div className="flex items-center shrink-0">
            <Logo size="xl" />
          </div>

          <div className="text-right shrink-0">
            <p className="text-[13px] font-serif italic text-slate-800 tracking-wide whitespace-nowrap">
              Style <span className="text-sky-500 font-bold mx-1.5">•</span> Comfort <span className="text-sky-500 font-bold mx-1.5">•</span> Confidence
            </p>
            <div className="flex items-center justify-end gap-1.5 mt-1 whitespace-nowrap">
              <div className="w-7 h-px bg-sky-200"></div>
              <span className="text-xs text-sky-600 font-medium italic">
                Fashion for Every Dream
              </span>
              <div className="w-7 h-px bg-sky-200"></div>
            </div>
          </div>
        </header>

        {/* 2. ORDER INVOICE TITLE (LEFT) & ORDER ID CARD (RIGHT) */}
        <section className="relative z-10 flex items-center justify-between gap-4 pt-4 pb-3">
          {/* Left: Invoice Title with Blue Rounded Icon */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-200/80 shadow-2xs">
              <FileText size={24} className="stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
                Order Invoice
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                <span>Thank you for shopping with Rare Dreams</span>
                <span className="text-sky-500">💙</span>
              </p>
            </div>
          </div>

          {/* Right: Order ID & Date Pill Card */}
          <div className="shrink-0">
            <div className="bg-sky-50/70 border border-sky-200/80 rounded-2xl px-4 py-2.5 flex items-center gap-5 shadow-2xs">
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  ORDER ID
                </span>
                <span className="font-mono font-black text-xs text-slate-900 block leading-tight mt-0.5">
                  #{order.id}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5 mt-1">
                  <Calendar size={12} className="text-sky-600" />
                  <span>{orderDateFormatted}</span>
                </span>
              </div>

              <div className="shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100/90 text-emerald-800 border border-emerald-300/80 shadow-2xs whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                  <span>{statusDisplay}</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. TWO-COLUMN BALANCED LAYOUT:
            LEFT COLUMN: Customer Details (top) + Payment Method (bottom)
            RIGHT COLUMN: Delivery Address (spanning full height) */}
        <section className="relative z-10 grid grid-cols-2 gap-4 pt-1 pb-2">
          
          {/* LEFT COLUMN: Customer Details + Payment Method */}
          <div className="flex flex-col gap-3.5 justify-between">
            {/* Card 1: Customer Details */}
            <div className="bg-white/95 rounded-2xl border border-sky-200/80 overflow-hidden shadow-2xs flex-1 flex flex-col justify-between">
              <div>
                <div className="bg-sky-50/90 border-b border-sky-100 px-4 py-2 flex items-center gap-2 text-sky-800 font-black text-xs">
                  <User size={14} className="text-sky-600 shrink-0" />
                  <span>Customer Details</span>
                </div>

                <div className="p-3.5 space-y-3">
                  {/* Name */}
                  <div className="flex items-start gap-2.5">
                    <User size={14} className="text-sky-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">Name</span>
                      <p className="text-xs font-black text-slate-900 leading-snug mt-0.5">
                        {customerName}
                      </p>
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="flex items-start gap-2.5">
                    <Phone size={14} className="text-sky-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">Phone Number</span>
                      <p className="font-mono font-black text-xs text-slate-900 leading-snug mt-0.5">
                        {customerPhone || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Payment Method */}
            <div className="bg-sky-50/60 rounded-2xl border border-sky-200/80 p-3.5 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-white text-sky-600 flex items-center justify-center shrink-0 border border-sky-200/80 shadow-2xs">
                <CreditCard size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block leading-none">
                  Payment Method
                </span>
                <span className="font-black text-xs text-slate-900 block mt-1 whitespace-nowrap">
                  {paymentMethodDisplay}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Delivery Address */}
          <div className="bg-white/95 rounded-2xl border border-emerald-200/80 overflow-hidden shadow-2xs flex flex-col justify-between">
            <div>
              <div className="bg-emerald-50/90 border-b border-emerald-100 px-4 py-2 flex items-center gap-2 text-emerald-800 font-black text-xs">
                <MapPin size={14} className="text-emerald-600 shrink-0" />
                <span>Delivery Address</span>
              </div>

              <div className="p-3.5 space-y-3 text-xs">
                {/* District */}
                <div className="flex items-start gap-2.5">
                  <MapPin size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">District</span>
                    <p className="font-bold text-slate-900 text-xs mt-0.5">
                      {districtName}
                    </p>
                  </div>
                </div>

                {/* Thana / Upazila */}
                <div className="flex items-start gap-2.5">
                  <Home size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">Thana / Upazila</span>
                    <p className="font-bold text-slate-900 text-xs mt-0.5">
                      {thanaName}
                    </p>
                  </div>
                </div>

                {/* Full Address */}
                <div className="flex items-start gap-2.5">
                  <Shield size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">
                      Full Address
                    </span>
                    <p className="font-semibold text-slate-900 text-xs leading-relaxed mt-0.5 whitespace-pre-wrap break-words">
                      {fullStreetAddress}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </section>

        {/* 4. ITEMS IN ORDER (PRODUCT TABLE & TOTALS) */}
        <section className="relative z-10 rounded-2xl border border-sky-200/80 bg-white/95 overflow-hidden shadow-2xs my-3">
          {/* Section Header */}
          <div className="bg-sky-50/80 border-b border-sky-100 px-4 py-2.5 flex items-center gap-2 text-sky-900 font-black text-xs">
            <ShoppingBag size={15} className="text-sky-600 shrink-0" />
            <span>Items in Order</span>
          </div>

          {/* Table Column Headers */}
          <div className="grid grid-cols-12 px-4 py-2 bg-slate-50/90 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <div className="col-span-6">Product</div>
            <div className="col-span-2 text-center whitespace-nowrap">Quantity</div>
            <div className="col-span-2 text-right whitespace-nowrap">Price</div>
            <div className="col-span-2 text-right whitespace-nowrap">Total</div>
          </div>

          {/* Product Items Rows */}
          <div className="divide-y divide-slate-100">
            {items.map((item, idx) => {
              const imgUrl = item.images?.[0] || item.image || (item as any)?.product?.images?.[0] || '';
              const itemName = item.name || (item as any)?.product?.name || 'Product';
              const qty = Number(item.quantity || 1);
              const price = Number(item.price || 0);
              const lineTotal = qty * price;

              return (
                <div key={idx} className="grid grid-cols-12 px-4 py-3 items-center text-xs text-slate-800">
                  {/* Product Info with Image */}
                  <div className="col-span-6 flex items-center gap-3 pr-2 min-w-0">
                    <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0 shadow-2xs">
                      {imgUrl ? (
                        <img 
                          src={imgUrl} 
                          alt={itemName} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <ShoppingBag size={16} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-xs leading-snug break-words">
                        {itemName}
                      </p>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {item.selectedSize && <span className="mr-2">Size: <b>{item.selectedSize}</b></span>}
                          {item.selectedColor && <span>Color: <b>{item.selectedColor}</b></span>}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="col-span-2 text-center font-mono font-bold text-slate-800 text-xs">
                    {qty} ×
                  </div>

                  {/* Unit Price */}
                  <div className="col-span-2 text-right font-mono font-bold text-slate-800 text-xs">
                    ৳{price.toLocaleString()}
                  </div>

                  {/* Line Total */}
                  <div className="col-span-2 text-right font-mono font-black text-slate-900 text-xs">
                    ৳{lineTotal.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals Section (Subtotal, Delivery Charge, Total Amount) */}
          <div className="border-t border-slate-100 bg-slate-50/40 p-4">
            <div className="w-64 ml-auto space-y-1.5 text-xs pr-1">
              {/* Subtotal */}
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Subtotal</span>
                <span className="font-mono font-bold text-slate-900 whitespace-nowrap">
                  ৳{subtotal.toLocaleString()}
                </span>
              </div>

              {/* Delivery Charge */}
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Delivery Charge</span>
                <span className="font-mono font-bold text-slate-900 whitespace-nowrap">
                  ৳{shippingCost.toLocaleString()}
                </span>
              </div>

              {/* Total Amount in Solid Blue Box */}
              <div className="bg-[#0066CC] text-white rounded-xl px-4 py-2.5 flex items-center justify-between mt-2 shadow-xs">
                <span className="font-black text-xs tracking-wide">Total Amount</span>
                <span className="font-mono font-black text-sm whitespace-nowrap">
                  ৳{totalAmount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. FOOTER: THANK YOU & BRAND ACCENTS */}
        <footer className="relative z-10 pt-3 flex flex-col items-start gap-1">
          <div className="flex items-center gap-1.5">
            <span className="text-2xl font-serif italic font-bold text-[#0066CC] leading-none">
              Thank you!
            </span>
            <span className="text-sky-600 text-lg">💙</span>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            আপনার বিশ্বাসই আমাদের অনুপ্রেরণা।
          </p>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Rare Dreams
            </span>
            <div className="w-16 h-px bg-slate-300"></div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default OrderInvoice;
