import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Link } from 'react-router-dom';
import { supabase, getAuthHeaders } from '../../lib/supabase';
import { Order } from '../../types';
import { useStoreConfigStore } from '../../store/useStoreConfigStore';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Truck, 
  PackageCheck, 
  Search, 
  Eye, 
  Phone, 
  MapPin, 
  CreditCard, 
  X, 
  Copy, 
  Check, 
  ShoppingBag, 
  RefreshCw, 
  UserCheck, 
  User,
  Ban, 
  ArrowLeft,
  Printer,
  MessageCircle,
  FileText,
  AlertCircle,
  Building2,
  Home,
  ExternalLink
} from 'lucide-react';
import { SteadfastBookingModal } from '../../components/SteadfastBookingModal';
import OrderInvoice from '../../components/OrderInvoice';

type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

function normalizeOrderStatus(status?: string): OrderStatus {
  const s = (status || 'pending').toLowerCase().trim();
  if (s === 'pending') return 'Pending';
  if (s === 'confirmed') return 'Confirmed';
  if (s === 'processing') return 'Processing';
  if (s === 'shipped') return 'Shipped';
  if (s === 'delivered') return 'Delivered';
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled';
  return 'Pending';
}

const getStatusBadge = (rawStatus: OrderStatus | string) => {
  const status = normalizeOrderStatus(rawStatus);
  switch (status) {
    case 'Pending':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200"><Clock size={11} className="mr-1" /> Pending</span>;
    case 'Confirmed':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200"><CheckCircle2 size={11} className="mr-1" /> Confirmed</span>;
    case 'Processing':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200"><RefreshCw size={11} className="mr-1 animate-spin" /> Processing</span>;
    case 'Shipped':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200"><Truck size={11} className="mr-1" /> Shipped</span>;
    case 'Delivered':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"><PackageCheck size={11} className="mr-1" /> Delivered</span>;
    case 'Cancelled':
      return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200"><XCircle size={11} className="mr-1" /> Cancelled</span>;
    default:
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-800">{status}</span>;
  }
};

const formatDate = (dateVal: any) => {
  if (!dateVal) return 'N/A';
  if (dateVal?.toDate) {
    return dateVal.toDate().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return new Date(dateVal).toLocaleDateString();
};

// Memoized Order Card Component
const OrderCard = memo(({ 
  order, 
  onStatusChange, 
  onSelectOrder, 
  onCopy, 
  copiedId, 
  isUpdating,
  onBookCourier
}: { 
  order: Order; 
  onStatusChange: (id: string, status: OrderStatus) => void;
  onSelectOrder: (order: Order) => void;
  onCopy: (id: string) => void;
  copiedId: string | null;
  isUpdating: boolean;
  onBookCourier: (order: Order) => void;
}) => {
  const districtName = order.district || (order.city?.includes(',') ? order.city.split(',').pop()?.trim() : order.city);
  const thanaName = order.thana || (order.city?.includes(',') ? order.city.split(',')[0]?.trim() : '');

  return (
    <div 
      className={`bg-white rounded-2xl p-3.5 sm:p-4 border transition-all hover:shadow-xs w-full min-w-0 ${
        order.status === 'Pending' ? 'border-amber-300 bg-amber-50/20' : 'border-neutral-200'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full min-w-0">
        {/* Order Summary */}
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="font-mono text-[11px] font-black text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded-lg">
              #{order.id.slice(0, 8)}
            </span>
            <button 
              onClick={() => onCopy(order.id)} 
              className="text-neutral-400 hover:text-black transition-colors cursor-pointer"
              title="Copy ID"
            >
              {copiedId === order.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            </button>
            {getStatusBadge(order.status as OrderStatus)}

            {/* Location Badges for Quick Glance */}
            {districtName && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200">
                <MapPin size={10} className="text-blue-600" />
                <span>{districtName}</span>
                {thanaName && <span className="text-blue-600 font-medium">({thanaName})</span>}
              </span>
            )}

            <span className="text-[11px] text-neutral-400 font-medium ml-auto sm:ml-0">
              {formatDate(order.createdAt)}
            </span>
          </div>

          {/* Customer & Location Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs w-full min-w-0">
            {/* 1. Customer */}
            <div className="min-w-0">
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-wider">গ্রাহক (Customer)</p>
              <p className="font-bold text-neutral-900 text-sm truncate mt-0.5">{order.customerName || 'Guest User'}</p>
              <div className="flex items-center gap-2 mt-1">
                <a href={`tel:${order.phone}`} className="text-neutral-800 font-mono font-bold hover:underline flex items-center space-x-1 text-xs">
                  <Phone size={11} className="text-emerald-600 shrink-0" />
                  <span>{order.phone}</span>
                </a>
              </div>
            </div>

            {/* 2. District, Thana & Detailed Address Separated */}
            <div className="min-w-0">
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-wider">ডেলিভারি লোকেশন ও ঠিকানা</p>
              
              {/* Distinct Badges for District & Thana */}
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200 shadow-2xs">
                  <span className="text-[9px] uppercase font-bold text-blue-600">জেলা:</span>
                  <span>{districtName || 'N/A'}</span>
                </span>
                {thanaName && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-purple-50 text-purple-900 border border-purple-200 shadow-2xs">
                    <span className="text-[9px] uppercase font-bold text-purple-600">থানা:</span>
                    <span>{thanaName}</span>
                  </span>
                )}
              </div>

              {/* Local House / Road Address */}
              <p className="text-[11px] text-neutral-700 font-medium mt-1 line-clamp-2 bg-neutral-50 px-2 py-1 rounded-lg border border-neutral-200/60" title={order.address}>
                <span className="font-bold text-neutral-900">ঠিকানা: </span>
                {order.address || 'N/A'}
              </p>
            </div>

            {/* 3. Payment & Total */}
            <div className="min-w-0">
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-wider">পেমেন্ট ও সর্বমোট</p>
              <p className="font-medium text-neutral-900 mt-0.5">
                <span className="font-black text-neutral-900 text-sm font-mono">৳ {order.total?.toFixed(0)}</span>
                <span className="text-neutral-600 text-[10px] uppercase font-bold ml-1.5 bg-neutral-100 px-1.5 py-0.5 rounded">
                  {order.paymentMethod}
                </span>
              </p>
              <p className="text-[10px] text-neutral-500 font-medium mt-1">
                পণ্য: <b className="text-neutral-800">{(order.products || []).length} টি</b> | ডেলিভারি: <b className="text-neutral-800">৳{order.shipping || 0}</b>
              </p>
            </div>
          </div>

          {/* Ordered items */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar w-full min-w-0">
            {order.products?.slice(0, 3).map((p, idx) => (
              <div key={idx} className="flex items-center space-x-1.5 bg-neutral-50 border border-neutral-200/80 rounded-xl px-2 py-0.5 text-[11px] shrink-0">
                <div className="w-5 h-5 bg-neutral-200 rounded overflow-hidden shrink-0">
                  {p.images?.[0] && <img src={p.images[0] || undefined} alt="" className="w-full h-full object-cover" loading="lazy" />}
                </div>
                <span className="font-bold truncate max-w-[100px] text-neutral-800">{p.name}</span>
                <span className="text-neutral-400">x{p.quantity}</span>
              </div>
            ))}
            {(order.products?.length || 0) > 3 && (
              <span className="text-[10px] text-neutral-500 font-bold px-1.5 py-0.5 bg-neutral-100 rounded-lg shrink-0">
                +{order.products.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Quick Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5 border-t lg:border-t-0 pt-2 lg:pt-0 shrink-0">
          {normalizeOrderStatus(order.status) === 'Pending' && (
            <>
              <button 
                onClick={() => onStatusChange(order.id, 'Confirmed')}
                disabled={isUpdating}
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
              >
                <UserCheck size={13} />
                <span>Confirm</span>
              </button>
              <button 
                onClick={() => onStatusChange(order.id, 'Cancelled')}
                disabled={isUpdating}
                className="px-2.5 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <Ban size={13} />
                <span>Reject</span>
              </button>
            </>
          )}

          {/* Steadfast Courier 1-Click Booking or Status Badge */}
          {order.courierTrackingCode ? (
            <div className="flex items-center gap-1.5 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200/80 rounded-xl px-2.5 py-1 text-xs">
              <Truck size={13} className="text-[#FF6A00]" />
              <a 
                href={`https://steadfast.com.bd/t/${order.courierTrackingCode}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-black text-[#FF6A00] hover:underline text-xs flex items-center gap-1"
                title="Steadfast এ লাইভ ট্র্যাকিং দেখুন"
              >
                <span>#{order.courierTrackingCode}</span>
                <ExternalLink size={10} />
              </a>
              <span className="text-[10px] bg-orange-100 text-orange-900 font-black px-1.5 py-0.2 rounded uppercase">
                {order.courierStatus || 'Booked'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onBookCourier(order); }}
              className="px-2.5 py-1.5 bg-gradient-to-r from-[#FF6A00] to-[#EE0979] hover:brightness-105 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
              title="Steadfast Courier এ ১-ক্লিকে পার্সেল বুক করুন"
            >
              <Truck size={13} />
              <span>স্টেডফাস্ট বুকিং</span>
            </button>
          )}

          {/* Status Dropdown */}
          <select
            value={order.status}
            onChange={(e) => onStatusChange(order.id, e.target.value as OrderStatus)}
            disabled={isUpdating}
            className="bg-neutral-50 border border-neutral-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-neutral-800 outline-none focus:ring-2 focus:ring-black cursor-pointer"
          >
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button 
            onClick={() => onSelectOrder(order)}
            className="px-3 py-1.5 bg-black text-white hover:bg-neutral-800 rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center space-x-1 cursor-pointer"
          >
            <Eye size={13} />
            <span>Details</span>
          </button>
        </div>
      </div>
    </div>
  );
});

OrderCard.displayName = 'OrderCard';

export default function AdminOrders() {
  const { config } = useStoreConfigStore();
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const cached = localStorage.getItem('cached_admin_orders');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [];
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = localStorage.getItem('cached_admin_orders');
      return !cached;
    } catch (e) {
      return true;
    }
  });
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedFullAddress, setCopiedFullAddress] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bookingOrder, setBookingOrder] = useState<Order | null>(null);
  const [refreshingTrackingId, setRefreshingTrackingId] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const handleBookingSuccess = (orderId: string, result: { consignmentId: string | number; trackingCode: string; status: string }) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          courierName: 'steadfast',
          courierConsignmentId: result.consignmentId,
          courierTrackingCode: result.trackingCode,
          courierStatus: result.status,
          status: o.status === 'Pending' || o.status === 'Confirmed' ? 'Processing' : o.status
        };
      }
      return o;
    }));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => prev ? {
        ...prev,
        courierName: 'steadfast',
        courierConsignmentId: result.consignmentId,
        courierTrackingCode: result.trackingCode,
        courierStatus: result.status,
        status: prev.status === 'Pending' || prev.status === 'Confirmed' ? 'Processing' : prev.status
      } : null);
    }
  };

  const handleRefreshTracking = async (order: Order) => {
    const code = order.courierTrackingCode || order.courierConsignmentId;
    if (!code) return;

    setRefreshingTrackingId(order.id);
    try {
      const authHeaders = await getAuthHeaders({
        'x-steadfast-api-key': config.steadfastApiKey || '',
        'x-steadfast-secret-key': config.steadfastSecretKey || ''
      });
      const res = await fetch(`/api/courier/steadfast/track/${code}`, {
        headers: authHeaders
      });
      const data = await res.json();
      if (res.ok && data.success && data.status) {
        try {
          await supabase.from('orders').update({
            courier_status: data.status,
            updated_at: new Date().toISOString()
          }).eq('id', order.id);
        } catch (e) {}
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, courierStatus: data.status } : o));
        if (selectedOrder?.id === order.id) {
          setSelectedOrder(prev => prev ? { ...prev, courierStatus: data.status } : null);
        }
      }
    } catch (err) {
      console.error("Tracking update error:", err);
    } finally {
      setRefreshingTrackingId(null);
    }
  };

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    // 1. First fetch from Zero-Quota Server API
    let serverOrdersLoaded = false;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/orders', { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.orders)) {
          const normalizedServerOrders = data.orders.map((o: any) => ({
            ...o,
            status: normalizeOrderStatus(o.status || o.order_status),
          }));
          setOrders(normalizedServerOrders);
          serverOrdersLoaded = true;
          try {
            localStorage.setItem('cached_admin_orders', JSON.stringify(normalizedServerOrders));
          } catch (e) {}
        }
      }
    } catch (srvErr) {
      console.warn("Server orders fetch notice:", srvErr);
    }

    // 2. Supabase Cloud Database Fetch (Zero Quota, Fast & Complete)
    try {
      const { data: supaOrders, error: sErr } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (!sErr && Array.isArray(supaOrders) && supaOrders.length > 0) {
        const mappedOrders: Order[] = supaOrders.map(o => ({
          id: o.id,
          customerName: o.customer_name,
          phone: o.customer_phone,
          address: o.customer_address,
          city: o.customer_city,
          orderNotes: o.customer_notes,
          products: o.items || [],
          subtotal: o.subtotal,
          shipping: o.delivery_charge,
          total: o.total,
          paymentMethod: o.payment_method,
          paymentStatus: o.payment_status,
          courierTrackingCode: o.steadfast_tracking_code || o.courierTrackingCode || '',
          courierConsignmentId: o.steadfast_consignment_id || o.courierConsignmentId || '',
          courierStatus: o.courier_status || o.courierStatus || '',
          status: normalizeOrderStatus(o.order_status),
          createdAt: o.created_at,
          updatedAt: o.updated_at,
        } as any));

        setOrders(mappedOrders);
        serverOrdersLoaded = true;
        try {
          localStorage.setItem('cached_admin_orders', JSON.stringify(mappedOrders));
        } catch (e) {}
      }
    } catch (supaErr) {
      console.warn("Supabase orders fetch notice:", supaErr);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus } : prev);
    } catch (error) {
      console.error("Error updating order status", error);
      alert('Failed to update order status in database.');
      fetchOrders();
    } finally {
      setUpdatingId(null);
    }
  }, [fetchOrders]);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  const handleCopyFullAddress = useCallback((order: Order) => {
    const dist = order.district || (order.city?.includes(',') ? order.city.split(',').pop()?.trim() : order.city) || 'N/A';
    const thana = order.thana || (order.city?.includes(',') ? order.city.split(',')[0]?.trim() : '') || 'N/A';
    const text = `গ্রাহকের নাম: ${order.customerName || 'N/A'}
মোবাইল: ${order.phone || 'N/A'}
জেলা: ${dist}
থানা/উপজেলা: ${thana}
ঠিকানা: ${order.address || 'N/A'}
সর্বমোট প্রদেয়: ৳${order.total?.toFixed(0)} (${order.paymentMethod?.toUpperCase() || 'COD'})
অর্ডার আইডি: #${order.id}`;

    navigator.clipboard.writeText(text);
    setCopiedFullAddress(true);
    setTimeout(() => setCopiedFullAddress(false), 2000);
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const normalized = normalizeOrderStatus(order.status);
      const matchesTab = activeTab === 'All' || normalized === activeTab;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        order.id.toLowerCase().includes(q) ||
        (order.customerName && order.customerName.toLowerCase().includes(q)) ||
        (order.phone && order.phone.includes(q)) ||
        (order.district && order.district.toLowerCase().includes(q)) ||
        (order.thana && order.thana.toLowerCase().includes(q)) ||
        (order.city && order.city.toLowerCase().includes(q)) ||
        (order.address && order.address.toLowerCase().includes(q));

      return matchesTab && matchesSearch;
    });
  }, [orders, activeTab, searchQuery]);

  const { pendingCount, confirmedCount, processingCount, shippedCount, deliveredCount, cancelledCount, totalRevenue } = useMemo(() => {
    let p = 0, c = 0, pr = 0, s = 0, d = 0, can = 0, rev = 0;
    orders.forEach(o => {
      const st = normalizeOrderStatus(o.status);
      if (st === 'Pending') p++;
      else if (st === 'Confirmed') c++;
      else if (st === 'Processing') pr++;
      else if (st === 'Shipped') s++;
      else if (st === 'Delivered') {
        d++;
        rev += Number(o.total || 0);
      } else if (st === 'Cancelled') can++;
    });
    return {
      pendingCount: p,
      confirmedCount: c,
      processingCount: pr,
      shippedCount: s,
      deliveredCount: d,
      cancelledCount: can,
      totalRevenue: rev
    };
  }, [orders]);

  if (selectedOrder) {
    const districtName = selectedOrder.district || (selectedOrder.city?.includes(',') ? selectedOrder.city.split(',').pop()?.trim() : selectedOrder.city) || 'Dhaka';
    const thanaName = selectedOrder.thana || (selectedOrder.city?.includes(',') ? selectedOrder.city.split(',')[0]?.trim() : '') || 'Bashundhara R/A';
    const fullStreetAddress = selectedOrder.address || selectedOrder.shippingAddress || 'N/A';
    const customerPhone = selectedOrder.phone || '';
    const customerName = selectedOrder.customerName || selectedOrder.name || 'Guest Customer';
    const items = selectedOrder.products || selectedOrder.items || [];
    const shippingCost = Number(selectedOrder.shippingCost || selectedOrder.shipping || selectedOrder.deliveryCost || 0);
    const totalAmount = Number(selectedOrder.total || 0);
    const subtotal = Math.max(0, totalAmount - shippingCost);

    return (
      <div className="w-full max-w-4xl mx-auto space-y-4 pb-16 animate-in fade-in duration-150">
        
        {/* =========================================================================
            A) NORMAL ADMIN ORDER DETAILS VIEW (SCREEN ONLY, COMPLETELY PRESERVED)
            Keep ALL internal management controls, Call, WhatsApp, PENDING, Courier, etc.
           ========================================================================= */}
        <div className="no-print space-y-4">
          {/* Top Bar Navigation & Actions */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-neutral-700 hover:text-neutral-950 bg-white border border-neutral-200 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-2xs hover:bg-neutral-50"
            >
              <ArrowLeft size={16} />
              <span>অর্ডারের তালিকায় ফিরুন (Back to All Orders)</span>
            </button>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInvoiceModal(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-2xs"
                title="গ্রাহকের চালান প্রিভিউ দেখুন"
              >
                <Eye size={15} className="text-sky-600" />
                <span>চালান প্রিভিউ (Preview Invoice)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <Printer size={15} />
                <span>চালান প্রিন্ট / PDF (Print Invoice)</span>
              </button>
            </div>
          </div>

          {/* Primary Admin Order Details Card */}
          <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs p-5 sm:p-6 space-y-5">
            {/* Header: Order ID & Date */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-black text-base sm:text-lg text-neutral-900">
                    Order #{selectedOrder.id}
                  </span>
                  {getStatusBadge(selectedOrder.status as OrderStatus)}
                </div>
                <p className="text-xs text-neutral-500 mt-1 flex items-center gap-2">
                  <Clock size={12} />
                  <span>
                    অর্ডার তারিখ: {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }) : 'N/A'}
                  </span>
                </p>
              </div>

              {/* Status Change Dropdown */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-neutral-600">স্ট্যাটাস:</label>
                <select
                  value={selectedOrder.status}
                  disabled={updatingId === selectedOrder.id}
                  onChange={(e) => {
                    const newStatus = e.target.value as OrderStatus;
                    handleStatusChange(selectedOrder.id, newStatus);
                    setSelectedOrder((prev: any) => prev ? { ...prev, status: newStatus } : null);
                  }}
                  className="bg-neutral-50 border border-neutral-300 rounded-xl px-3 py-1.5 text-xs font-bold text-neutral-900 outline-none focus:ring-2 focus:ring-black cursor-pointer"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Customer Contact & Delivery Address Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Customer Contact Card */}
              <div className="bg-sky-50/40 rounded-2xl border border-sky-200/80 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sky-800 font-black text-xs sm:text-[13px] border-b border-sky-100 pb-2">
                    <User size={14} className="text-sky-600" />
                    <span>গ্রাহকের তথ্য (Customer Contact)</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">নাম</span>
                    <p className="text-sm font-black text-slate-900">{customerName}</p>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">মোবাইল নম্বর</span>
                    <p className="font-mono font-black text-sm text-slate-900">{customerPhone || 'N/A'}</p>
                  </div>

                  {selectedOrder.email && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">ইমেইল</span>
                      <p className="text-xs text-slate-700">{selectedOrder.email}</p>
                    </div>
                  )}
                </div>

                {/* Call & WhatsApp Quick Buttons for Admin Operations */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-100/80">
                  {customerPhone ? (
                    <a
                      href={`tel:${customerPhone}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold text-xs rounded-xl border border-sky-300 transition-colors shadow-2xs"
                    >
                      <Phone size={13} className="text-sky-700" />
                      <span>কল করুন</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl">
                      কল করুন
                    </span>
                  )}

                  {customerPhone ? (
                    <a
                      href={`https://wa.me/88${customerPhone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-300 transition-colors shadow-2xs"
                    >
                      <MessageCircle size={13} className="text-emerald-700" />
                      <span>WhatsApp</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl">
                      WhatsApp
                    </span>
                  )}
                </div>
              </div>

              {/* Delivery Address Card */}
              <div className="bg-emerald-50/40 rounded-2xl border border-emerald-200/80 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-800 font-black text-xs sm:text-[13px] border-b border-emerald-100 pb-2">
                    <MapPin size={14} className="text-emerald-600" />
                    <span>ডেলিভারি ঠিকানা (Delivery Address)</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <span className="text-[10px] font-bold text-slate-400 block">জেলা</span>
                      <p className="font-bold text-slate-900 truncate mt-0.5">{districtName}</p>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <span className="text-[10px] font-bold text-slate-400 block">থানা / উপজেলা</span>
                      <p className="font-bold text-slate-900 truncate mt-0.5">{thanaName}</p>
                    </div>
                  </div>

                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-400 block">পূর্ণাঙ্গ ঠিকানা</span>
                    <p className="text-xs font-semibold text-slate-900 mt-1 leading-relaxed whitespace-pre-wrap">
                      {fullStreetAddress}
                    </p>
                  </div>
                </div>

                {/* 1-Click Copy Full Address */}
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyFullAddress(selectedOrder)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-300 shadow-2xs transition-colors cursor-pointer"
                  >
                    {copiedFullAddress ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedFullAddress ? 'সম্পূর্ণ ঠিকানা কপি হয়েছে' : '১-ক্লিকে ঠিকানা কপি'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Payment Method & Payment Status Strip (Preserved for Admin Operations) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-50 rounded-2xl border border-neutral-200 p-3.5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-neutral-600 shadow-2xs">
                  <CreditCard size={16} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide block">
                    Payment Method
                  </span>
                  <span className="font-black text-sm text-neutral-900 uppercase">
                    {selectedOrder.paymentMethod || 'COD'}
                  </span>
                </div>
              </div>

              <div className="flex items-center sm:justify-end gap-3">
                <div className="w-8 h-8 rounded-xl bg-white border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
                  <Clock size={16} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide block">
                    Payment Status
                  </span>
                  <span className="inline-block font-black text-xs uppercase px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                    {selectedOrder.paymentStatus || 'PENDING'}
                  </span>
                </div>
              </div>
            </div>

            {/* Steadfast Courier Service Card (Fully Interactive) */}
            <div className="bg-gradient-to-br from-orange-50/70 via-white to-pink-50/30 p-4 rounded-2xl border border-orange-200/90 space-y-3 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF6A00] to-[#EE0979] text-white flex items-center justify-center shadow-2xs">
                    <Truck size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-neutral-900 uppercase tracking-wider">
                      স্টেডফাস্ট কুরিয়ার পার্সেল ডেলিভারি
                    </h3>
                    <p className="text-[10px] text-neutral-500">
                      {selectedOrder.courierTrackingCode ? 'পার্সেল বুকিং সম্পন্ন হয়েছে' : 'এখনও কুরিয়ারে বুকিং দেওয়া হয়নি'}
                    </p>
                  </div>
                </div>

                {selectedOrder.courierTrackingCode ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRefreshTracking(selectedOrder)}
                      disabled={refreshingTrackingId === selectedOrder.id}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-700 bg-white hover:bg-neutral-100 border border-neutral-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                      title="রিয়েল-টাইম ডেলিভারি স্ট্যাটাস চেক করুন"
                    >
                      <RefreshCw size={12} className={refreshingTrackingId === selectedOrder.id ? "animate-spin text-[#FF6A00]" : ""} />
                      <span>স্ট্যাটাস রিফ্রেশ</span>
                    </button>

                    <a
                      href={`https://steadfast.com.bd/t/${selectedOrder.courierTrackingCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-[#FF6A00] hover:bg-[#E55F00] px-2.5 py-1 rounded-lg transition-all shadow-2xs cursor-pointer"
                    >
                      <span>লাইভ ট্র্যাকিং</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setBookingOrder(selectedOrder); }}
                    className="inline-flex items-center gap-1.5 text-xs font-black text-white bg-gradient-to-r from-[#FF6A00] to-[#EE0979] hover:brightness-105 active:scale-95 px-3.5 py-1.5 rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Truck size={14} />
                    <span>১-ক্লিকে পার্সেল বুক করুন</span>
                  </button>
                )}
              </div>

              {selectedOrder.courierTrackingCode && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-2xs">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase block">Tracking Code</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="font-mono font-black text-neutral-900 text-xs">
                        {selectedOrder.courierTrackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(String(selectedOrder.courierTrackingCode));
                          setCopiedId('tracking');
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="text-neutral-400 hover:text-black cursor-pointer"
                      >
                        {copiedId === 'tracking' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-2xs">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase block">Consignment ID</span>
                    <span className="font-mono font-black text-neutral-800 text-xs mt-0.5 block">
                      {selectedOrder.courierConsignmentId || 'N/A'}
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-2xs">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase block">কুরিয়ার স্ট্যাটাস</span>
                    <span className="inline-block mt-0.5 font-bold text-xs uppercase px-2 py-0.5 rounded-md bg-orange-100 text-orange-900">
                      {selectedOrder.courierStatus || 'in_review'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Ordered Products Table */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-black uppercase text-neutral-900 flex items-center gap-2">
                <ShoppingBag size={14} className="text-neutral-600" />
                <span>অর্ডারকৃত পণ্যসমূহ ({items.length} টি)</span>
              </h4>

              <div className="border border-neutral-200 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-12 px-4 py-2 bg-neutral-50 text-[11px] font-bold text-neutral-500 uppercase border-b border-neutral-200">
                  <div className="col-span-6">পণ্য</div>
                  <div className="col-span-2 text-center">পরিমাণ</div>
                  <div className="col-span-2 text-right">মূল্য</div>
                  <div className="col-span-2 text-right">মোট</div>
                </div>

                <div className="divide-y divide-neutral-100 text-xs">
                  {items.map((item: any, idx: number) => {
                    const imgUrl = item.images?.[0] || item.image || (item as any)?.product?.images?.[0] || '';
                    const itemName = item.name || (item as any)?.product?.name || 'Product';
                    const qty = Number(item.quantity || 1);
                    const price = Number(item.price || 0);
                    const lineTotal = qty * price;

                    return (
                      <div key={idx} className="grid grid-cols-12 px-4 py-3 items-center">
                        <div className="col-span-6 flex items-center gap-3 pr-2 min-w-0">
                          <div className="w-12 h-12 rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50 shrink-0">
                            {imgUrl ? (
                              <img src={imgUrl} alt={itemName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-neutral-300">
                                <ShoppingBag size={16} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-neutral-900 text-xs leading-snug line-clamp-2">
                              {itemName}
                            </p>
                            {(item.selectedSize || item.selectedColor) && (
                              <p className="text-[10px] text-neutral-500 mt-0.5">
                                {item.selectedSize && <span className="mr-2">সাইজ: <b>{item.selectedSize}</b></span>}
                                {item.selectedColor && <span>রং: <b>{item.selectedColor}</b></span>}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="col-span-2 text-center font-mono font-bold text-neutral-700">
                          {qty} ×
                        </div>

                        <div className="col-span-2 text-right font-mono font-bold text-neutral-700">
                          ৳{price.toLocaleString()}
                        </div>

                        <div className="col-span-2 text-right font-mono font-black text-neutral-900">
                          ৳{lineTotal.toLocaleString()}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtotal & Totals Summary */}
                <div className="bg-neutral-50 p-4 border-t border-neutral-200">
                  <div className="w-64 ml-auto space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-neutral-600">
                      <span>সাবটোটাল:</span>
                      <span className="font-mono font-bold text-neutral-900">৳{subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <span>ডেলিভারি চার্জ:</span>
                      <span className="font-mono font-bold text-neutral-900">৳{shippingCost.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-neutral-200 text-sm font-black text-neutral-900">
                      <span>সর্বমোট:</span>
                      <span className="font-mono text-base text-sky-700">৳{totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Notes */}
            {selectedOrder.orderNotes && (
              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-xs text-amber-900">
                <span className="font-bold block">অর্ডার নোট (Customer Order Notes):</span>
                <p className="mt-0.5">{selectedOrder.orderNotes}</p>
              </div>
            )}
          </div>
        </div>

        {/* =========================================================================
            B) PRINT / PDF INVOICE VIEW (PRINT MEDIA ONLY)
            Strictly follows the provided reference image and fits on exactly ONE A4 page.
            Hidden on normal screen, rendered exclusively when window.print() is called.
           ========================================================================= */}
        <div className="hidden print:block invoice-print-container">
          <OrderInvoice order={selectedOrder} />
        </div>

        {/* =========================================================================
            C) INVOICE PREVIEW MODAL (OPTIONAL SCREEN PREVIEW FOR ADMIN)
            Allows admin to inspect the exact printable invoice on-screen without printing.
           ========================================================================= */}
        {showInvoiceModal && (
          <div className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="bg-white rounded-3xl p-4 sm:p-6 max-w-3xl w-full max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl border border-neutral-200">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div>
                  <h3 className="font-black text-neutral-900 text-sm sm:text-base flex items-center gap-2">
                    <FileText size={18} className="text-sky-600" />
                    <span>গ্রাহক চালান প্রিভিউ (Print / PDF Invoice Preview)</span>
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    প্রিন্ট বা PDF হিসেবে সেভ করার সময় চালানটি এমন দেখাবে (ঠিক রেফারেন্স ডিজাইনের মতো)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowInvoiceModal(false);
                      setTimeout(() => window.print(), 150);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 px-3.5 py-1.5 rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>প্রিন্ট করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInvoiceModal(false)}
                    className="p-1.5 rounded-xl hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer"
                    title="বন্ধ করুন"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Scrollable invoice viewport */}
              <div className="bg-slate-100 p-2 sm:p-4 rounded-2xl overflow-x-auto">
                <OrderInvoice order={selectedOrder} />
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 pb-12 animate-in fade-in duration-150">
      <Link 
        to="/admin" 
        className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-neutral-900 transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Back to Admin Dashboard</span>
      </Link>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 w-full min-w-0">
        <div>
          <h1 className="text-base sm:text-xl font-black uppercase tracking-tight text-neutral-900">
            Order Management
          </h1>
          <p className="text-[11px] sm:text-xs text-neutral-500 font-medium">
            Review, confirm, manage and track customer orders ({orders.length} total)
          </p>
        </div>

        <button 
          onClick={fetchOrders} 
          disabled={loading}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-neutral-200 rounded-xl text-xs font-bold hover:bg-neutral-50 transition-colors shadow-2xs cursor-pointer shrink-0"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-start gap-3">
          <AlertCircle className="text-red-600 mt-0.5 shrink-0" size={18} />
          <div>
            <h3 className="text-sm font-bold text-red-900">Database Connection Error</h3>
            <p className="text-xs text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full min-w-0">
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-neutral-200 shadow-2xs">
          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Total Orders</p>
          <p className="text-lg sm:text-xl font-black text-neutral-900 mt-0.5">{orders.length}</p>
        </div>
        <div className="bg-amber-50/60 p-3 sm:p-3.5 rounded-2xl border border-amber-200 shadow-2xs">
          <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider flex items-center justify-between">
            <span>Pending</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          </p>
          <p className="text-lg sm:text-xl font-black text-amber-900 mt-0.5">{pendingCount}</p>
        </div>
        <div className="bg-blue-50/60 p-3 sm:p-3.5 rounded-2xl border border-blue-200 shadow-2xs">
          <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Processing/Ship</p>
          <p className="text-lg sm:text-xl font-black text-blue-900 mt-0.5">{confirmedCount + processingCount + shippedCount}</p>
        </div>
        <div className="bg-emerald-50/60 p-3 sm:p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
          <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Sales</p>
          <p className="text-lg sm:text-xl font-black text-emerald-900 mt-0.5">৳ {totalRevenue.toFixed(0)}</p>
        </div>
      </div>

      {/* Search & Tabs */}
      <div className="bg-white p-3 rounded-2xl border border-neutral-200 shadow-2xs space-y-2.5 w-full min-w-0">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input 
            type="text" 
            placeholder="Search Order ID, Name, Phone, District, Thana, Address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-neutral-50 border border-neutral-200 rounded-xl pl-8 pr-7 py-1.5 text-xs sm:text-sm outline-none focus:bg-white focus:border-black transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs font-bold w-full min-w-0">
          {[
            { label: 'All', count: orders.length },
            { label: 'Pending', count: pendingCount },
            { label: 'Confirmed', count: confirmedCount },
            { label: 'Processing', count: processingCount },
            { label: 'Shipped', count: shippedCount },
            { label: 'Delivered', count: deliveredCount },
            { label: 'Cancelled', count: cancelledCount },
          ].map(tab => (
            <button
              key={tab.label}
              onClick={() => setActiveTab(tab.label)}
              className={`px-3 py-1 rounded-xl whitespace-nowrap transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer ${
                activeTab === tab.label 
                  ? 'bg-neutral-900 text-white shadow-xs' 
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === tab.label ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center text-neutral-400 text-xs font-bold">
          <RefreshCw size={18} className="animate-spin mx-auto mb-2 text-neutral-900" />
          Loading orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center space-y-2">
          <ShoppingBag size={28} className="mx-auto text-neutral-300" />
          <p className="text-sm font-bold text-neutral-800">No orders found</p>
          <p className="text-xs text-neutral-500">No orders match your filter.</p>
        </div>
      ) : (
        <div className="space-y-2.5 w-full min-w-0">
          {filteredOrders.map((order) => { if(!order) return null; return (
            <OrderCard
              key={order.id}
              order={order}
              onStatusChange={handleStatusChange}
              onSelectOrder={setSelectedOrder}
              onCopy={copyToClipboard}
              copiedId={copiedId}
              isUpdating={updatingId === order.id}
              onBookCourier={(ord) => setBookingOrder(ord)}
            />
          )})}

        </div>
      )}

      {/* Steadfast Courier 1-Click Booking Modal */}
      <SteadfastBookingModal
        isOpen={!!bookingOrder}
        onClose={() => setBookingOrder(null)}
        order={bookingOrder}
        storeConfig={config}
        onBookingSuccess={handleBookingSuccess}
      />
    </div>
  );
}
