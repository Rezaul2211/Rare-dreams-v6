import { supabase } from './supabase';
import { AddressItem } from '../types';

/**
 * Universal Zero-Quota Supabase Database Service
 * Replaces all Firebase Firestore reads & writes with Supabase PostgreSQL
 */

// Generic Key-Value store using site_settings table
export async function getSupabaseSetting<T = any>(key: string, fallback: T): Promise<T> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('data')
      .eq('key', key)
      .maybeSingle();

    if (error || !data || !data.data) {
      return fallback;
    }
    return data.data as T;
  } catch (err) {
    console.warn(`[Supabase] Error reading setting ${key}:`, err);
    return fallback;
  }
}

export async function setSupabaseSetting(key: string, data: any): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('site_settings')
      .upsert({
        key,
        data,
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.warn(`[Supabase] Error writing setting ${key}:`, error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[Supabase] Exception writing setting ${key}:`, err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// PRODUCTS
// ----------------------------------------------------------------------------

function extractColorStocks(p: any): Record<string, number> {
  if (p.colorStocks && typeof p.colorStocks === 'object') return p.colorStocks;
  if (p.color_stocks && typeof p.color_stocks === 'object') return p.color_stocks;
  if (Array.isArray(p.specifications)) {
    const meta = p.specifications.find((s: any) => s.label === '__color_stocks');
    if (meta?.value) {
      try {
        const parsed = JSON.parse(meta.value);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch (e) {}
    }
  }
  return {};
}

export async function getSupabaseProducts(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return data.map((p: any) => ({
      id: p.id,
      code: p.sku || p.id,
      name: p.name,
      price: Number(p.price) || 0,
      originalPrice: p.original_price ? Number(p.original_price) : undefined,
      costPrice: p.cost_price ? Number(p.cost_price) : undefined,
      discount: p.discount_percentage ? Number(p.discount_percentage) : undefined,
      category: p.category || '',
      subcategory: p.subcategory || '',
      description: p.description || '',
      image: p.image || (p.images && p.images[0]) || '',
      images: Array.isArray(p.images) ? p.images : [],
      sizes: Array.isArray(p.sizes) ? p.sizes : [],
      colors: Array.isArray(p.colors) ? p.colors : [],
      sizeOptions: Array.isArray(p.size_options) ? p.size_options : [],
      colorOptions: Array.isArray(p.color_options) ? p.color_options : [],
      colorStocks: extractColorStocks(p),
      colorImageMap: p.color_image_map || {},
      sku: p.sku || '',
      stockQuantity: Number(p.stock_quantity) || 10,
      inStock: p.in_stock !== false,
      rating: Number(p.rating) || 5,
      reviewsCount: Number(p.reviews_count) || 0,
      isFeatured: Boolean(p.is_featured),
      isFlashSale: Boolean(p.is_flash_sale),
      isNew: Boolean(p.is_new),
      isBestSeller: Boolean(p.is_best_seller),
      isMostLoved: Boolean(p.is_most_loved),
      dailyDrop: Boolean(p.daily_drop),
      videoUrl: p.video_url || '',
      status: p.status || 'published',
      createdAt: p.created_at ? new Date(p.created_at) : new Date(),
    }));
  } catch (err) {
    console.warn('[Supabase] Error fetching products:', err);
    return [];
  }
}

export async function getSupabaseProductById(idOrCode: string): Promise<any | null> {
  try {
    const target = idOrCode.trim();
    let { data, error } = await supabase
      .from('products')
      .select('*')
      .ilike('sku', target)
      .maybeSingle();

    if (!data) {
      const res = await supabase
        .from('products')
        .select('*')
        .eq('id', target)
        .maybeSingle();
      data = res.data;
      error = res.error;
    }

    if (error || !data) return null;

    return {
      id: data.id,
      code: data.sku || data.id,
      name: data.name,
      price: Number(data.price) || 0,
      originalPrice: data.original_price ? Number(data.original_price) : undefined,
      costPrice: data.cost_price ? Number(data.cost_price) : undefined,
      discount: data.discount_percentage ? Number(data.discount_percentage) : undefined,
      category: data.category || '',
      subcategory: data.subcategory || '',
      description: data.description || '',
      image: data.image || (data.images && data.images[0]) || '',
      images: Array.isArray(data.images) ? data.images : [],
      sizes: Array.isArray(data.sizes) ? data.sizes : [],
      colors: Array.isArray(data.colors) ? data.colors : [],
      sizeOptions: Array.isArray(data.size_options) ? data.size_options : [],
      colorOptions: Array.isArray(data.color_options) ? data.color_options : [],
      colorStocks: extractColorStocks(data),
      colorImageMap: data.color_image_map || {},
      sku: data.sku || '',
      stockQuantity: Number(data.stock_quantity) || 10,
      inStock: data.in_stock !== false,
      rating: Number(data.rating) || 5,
      reviewsCount: Number(data.reviews_count) || 0,
      isFeatured: Boolean(data.is_featured),
      isFlashSale: Boolean(data.is_flash_sale),
      isNew: Boolean(data.is_new),
      isBestSeller: Boolean(data.is_best_seller),
      isMostLoved: Boolean(data.is_most_loved),
      dailyDrop: Boolean(data.daily_drop),
      videoUrl: data.video_url || '',
      status: data.status || 'published',
      createdAt: data.created_at ? new Date(data.created_at) : new Date(),
    };
  } catch (err) {
    console.warn(`[Supabase] Error fetching product ${idOrCode}:`, err);
    return null;
  }
}

export async function saveSupabaseProduct(p: any): Promise<boolean> {
  try {
    const { error } = await supabase.from('products').upsert({
      id: String(p.id),
      name: p.name || 'Product',
      price: Number(p.price) || 0,
      original_price: p.originalPrice ? Number(p.originalPrice) : null,
      cost_price: p.costPrice ? Number(p.costPrice) : null,
      discount_percentage: p.discount ? Number(p.discount) : null,
      category: p.category || '',
      subcategory: p.subcategory || '',
      description: p.description || '',
      image: p.image || (p.images && p.images[0]) || '',
      images: Array.isArray(p.images) ? p.images : [],
      sizes: Array.isArray(p.sizes) ? p.sizes : [],
      colors: Array.isArray(p.colors) ? p.colors : [],
      size_options: Array.isArray(p.sizeOptions) ? p.sizeOptions : [],
      color_options: Array.isArray(p.colorOptions) ? p.colorOptions : [],
      color_image_map: p.colorImageMap || {},
      sku: p.sku || '',
      stock_quantity: Number(p.stockQuantity) || 10,
      in_stock: p.inStock !== false,
      rating: Number(p.rating) || 5,
      reviews_count: Number(p.reviewsCount) || 0,
      is_featured: Boolean(p.isFeatured),
      is_flash_sale: Boolean(p.isFlashSale),
      is_new: Boolean(p.isNew),
      is_best_seller: Boolean(p.isBestSeller),
      is_most_loved: Boolean(p.isMostLoved),
      daily_drop: Boolean(p.dailyDrop),
      video_url: p.videoUrl || '',
      status: p.status || 'published',
      specifications: (() => {
        const baseSpecs = Array.isArray(p.specifications) ? p.specifications.filter((s: any) => s.label !== '__color_stocks') : [];
        if (p.colorStocks && Object.keys(p.colorStocks).length > 0) {
          baseSpecs.push({
            label: '__color_stocks',
            value: JSON.stringify(p.colorStocks)
          });
        }
        return baseSpecs;
      })(),
      created_at: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    return !error;
  } catch (err) {
    console.warn('[Supabase] Error saving product:', err);
    return false;
  }
}

export async function deleteSupabaseProduct(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    return !error;
  } catch (err) {
    console.warn('[Supabase] Error deleting product:', err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// ORDERS
// ----------------------------------------------------------------------------

export async function getSupabaseOrders(limitCount = 200): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limitCount);

    if (error || !data) return [];

    return data.map((o: any) => ({
      id: o.id,
      customerName: o.customer_name || 'Customer',
      phone: o.customer_phone || '',
      address: o.customer_address || '',
      city: o.customer_city || '',
      orderNotes: o.customer_notes || '',
      products: Array.isArray(o.items) ? o.items : [],
      subtotal: Number(o.subtotal) || 0,
      shipping: Number(o.delivery_charge) || 0,
      discount: Number(o.discount) || 0,
      total: Number(o.total) || 0,
      paymentMethod: o.payment_method || 'cod',
      paymentStatus: o.payment_status || 'pending',
      status: o.order_status || 'Pending',
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      steadfastTrackingCode: o.steadfast_tracking_code || '',
      steadfastConsignmentId: o.steadfast_consignment_id || '',
    }));
  } catch (err) {
    console.warn('[Supabase] Error fetching orders:', err);
    return [];
  }
}

export async function getSupabaseOrderById(orderId: string): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      customerName: data.customer_name || 'Customer',
      phone: data.customer_phone || '',
      address: data.customer_address || '',
      city: data.customer_city || '',
      orderNotes: data.customer_notes || '',
      products: Array.isArray(data.items) ? data.items : [],
      subtotal: Number(data.subtotal) || 0,
      shipping: Number(data.delivery_charge) || 0,
      discount: Number(data.discount) || 0,
      total: Number(data.total) || 0,
      paymentMethod: data.payment_method || 'cod',
      paymentStatus: data.payment_status || 'pending',
      status: data.order_status || 'Pending',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      steadfastTrackingCode: data.steadfast_tracking_code || '',
      steadfastConsignmentId: data.steadfast_consignment_id || '',
    };
  } catch (err) {
    console.warn(`[Supabase] Error fetching order ${orderId}:`, err);
    return null;
  }
}

export async function saveSupabaseOrder(o: any): Promise<boolean> {
  try {
    const { error } = await supabase.from('orders').upsert({
      id: String(o.id),
      order_number: String(o.id || o.orderNumber),
      customer_name: o.customerName || 'Customer',
      customer_phone: o.phone || '',
      customer_address: o.address || '',
      customer_city: o.city || o.district || '',
      customer_notes: o.orderNotes || '',
      items: Array.isArray(o.products) ? o.products : [],
      subtotal: Number(o.subtotal) || 0,
      delivery_charge: Number(o.shipping || o.deliveryCost) || 0,
      discount: Number(o.discount) || 0,
      total: Number(o.total) || 0,
      payment_method: o.paymentMethod || 'cod',
      payment_status: o.paymentStatus || 'pending',
      order_status: o.status || 'Pending',
      source: 'website',
      created_at: o.createdAt ? (typeof o.createdAt === 'string' ? o.createdAt : new Date().toISOString()) : new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    return !error;
  } catch (err) {
    console.warn('[Supabase] Error saving order:', err);
    return false;
  }
}

export async function updateSupabaseOrderStatus(orderId: string, updates: Partial<{
  status: string;
  paymentStatus: string;
  steadfastTrackingCode: string;
  steadfastConsignmentId: string;
  notes: string;
}>): Promise<boolean> {
  try {
    const payload: any = { updated_at: new Date().toISOString() };
    if (updates.status) payload.order_status = updates.status;
    if (updates.paymentStatus) payload.payment_status = updates.paymentStatus;
    if (updates.steadfastTrackingCode) payload.steadfast_tracking_code = updates.steadfastTrackingCode;
    if (updates.steadfastConsignmentId) payload.steadfast_consignment_id = updates.steadfastConsignmentId;

    const { error } = await supabase
      .from('orders')
      .update(payload)
      .eq('id', orderId);

    return !error;
  } catch (err) {
    console.warn(`[Supabase] Error updating order ${orderId}:`, err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// REVIEWS
// ----------------------------------------------------------------------------

export async function getSupabaseReviews(productId?: string): Promise<any[]> {
  try {
    const allReviews = await getSupabaseSetting<any[]>('product_reviews', []);
    if (!productId) return allReviews;
    return allReviews.filter((r: any) => r.productId === productId);
  } catch (err) {
    console.warn('[Supabase] Error getting reviews:', err);
    return [];
  }
}

export async function addSupabaseReview(review: any): Promise<boolean> {
  try {
    const current = await getSupabaseReviews();
    const newReview = {
      id: review.id || `rev-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      ...review,
      createdAt: new Date().toISOString()
    };
    const updated = [newReview, ...current.filter((r: any) => r.id !== newReview.id)];
    return await setSupabaseSetting('product_reviews', updated);
  } catch (err) {
    console.warn('[Supabase] Error adding review:', err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// ROLES & USERS
// ----------------------------------------------------------------------------

export async function getSupabaseRoles(): Promise<any[]> {
  const superAdmin = (
    ((import.meta as any).env?.VITE_SUPER_ADMIN_EMAIL as string | undefined) ||
    'xmrezaul.karim998@gmail.com'
  )
    .toLowerCase()
    .trim();
  return await getSupabaseSetting<any[]>('authorized_roles', [
    { email: superAdmin, role: 'admin', phone: '', name: 'Super Admin' },
    { email: 'admin@raredreamsbd.com', role: 'admin', phone: '', name: 'Admin' }
  ]);
}

export async function saveSupabaseRoles(roles: any[]): Promise<boolean> {
  return await setSupabaseSetting('authorized_roles', roles);
}

export async function getSupabaseUsers(): Promise<any[]> {
  return await getSupabaseSetting<any[]>('registered_users', []);
}

export async function saveSupabaseUser(user: any): Promise<boolean> {
  try {
    const users = await getSupabaseUsers();
    const existingIndex = users.findIndex((u: any) => u.uid === user.uid || (u.email && u.email === user.email));
    if (existingIndex !== -1) {
      users[existingIndex] = { ...users[existingIndex], ...user, updatedAt: new Date().toISOString() };
    } else {
      users.unshift({ ...user, createdAt: new Date().toISOString() });
    }
    return await setSupabaseSetting('registered_users', users);
  } catch (err) {
    console.warn('[Supabase] Error saving user:', err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// NOTIFICATIONS
// ----------------------------------------------------------------------------

export async function getSupabaseNotifications(userId?: string): Promise<any[]> {
  try {
    const all = await getSupabaseSetting<any[]>('system_notifications', []);
    if (!userId) return all;
    return all.filter((n: any) => !n.userId || n.userId === userId);
  } catch {
    return [];
  }
}

export async function addSupabaseNotification(notif: any): Promise<boolean> {
  try {
    const all = await getSupabaseNotifications();
    const newNotif = {
      id: notif.id || `notif-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      ...notif,
      createdAt: new Date().toISOString(),
      read: false
    };
    const updated = [newNotif, ...all.slice(0, 99)];
    return await setSupabaseSetting('system_notifications', updated);
  } catch {
    return false;
  }
}

// ----------------------------------------------------------------------------
// USER ADDRESSES (Zero-Quota Cloud & Local Persistence)
// ----------------------------------------------------------------------------

export interface UserAddressRecord extends AddressItem {
  userId?: string;
  userPhone?: string;
}

export async function getUserAddresses(userId?: string, phone?: string): Promise<AddressItem[]> {
  try {
    // 1. Try fetching from user_addresses table in Supabase if exists
    try {
      let query = supabase.from('user_addresses').select('*').order('created_at', { ascending: false });
      if (userId) {
        query = query.or(`user_id.eq.${userId}${phone ? `,phone.eq.${phone}` : ''}`);
      } else if (phone) {
        query = query.eq('phone', phone);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((d: any) => ({
          id: d.id,
          name: d.name || d.recipient_name || '',
          phone: d.phone || d.recipient_phone || '',
          address: d.address || d.street_address || '',
          city: d.city || d.district || '',
          district: d.district || d.city || '',
          thana: d.thana || d.upazila || '',
          upazila: d.upazila || d.thana || '',
          email: d.email || '',
          postalCode: d.postal_code || '',
          isDefault: Boolean(d.is_default),
          createdAt: d.created_at,
          updatedAt: d.updated_at
        }));
      }
    } catch (tblErr) {
      // Table may not exist yet, proceed to site_settings store
    }

    // 2. Fetch from site_settings user_addresses_map
    const addressMap = await getSupabaseSetting<Record<string, AddressItem[]>>('user_addresses_map', {});
    let addresses: AddressItem[] = [];

    if (userId && addressMap[userId]) {
      addresses = addressMap[userId];
    } else if (phone && addressMap[phone]) {
      addresses = addressMap[phone];
    } else {
      // Check registered_users store
      const users = await getSupabaseUsers();
      const matchedUser = users.find((u: any) => (userId && u.uid === userId) || (phone && u.phoneNumber === phone));
      if (matchedUser && Array.isArray(matchedUser.addresses) && matchedUser.addresses.length > 0) {
        addresses = matchedUser.addresses;
      }
    }

    // 3. Fallback / Merge with LocalStorage cached addresses
    try {
      const cached = localStorage.getItem('rare_dreams_saved_addresses');
      if (cached) {
        const localAddrs: AddressItem[] = JSON.parse(cached);
        if (Array.isArray(localAddrs) && localAddrs.length > 0) {
          const mapById = new Map<string, AddressItem>();
          addresses.forEach(a => mapById.set(a.id, a));
          localAddrs.forEach(a => {
            if (!mapById.has(a.id)) {
              mapById.set(a.id, a);
            }
          });
          addresses = Array.from(mapById.values());
        }
      }
    } catch {}

    // Sort: default first, then most recently updated
    return addresses.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));
  } catch (err) {
    console.warn('[Supabase] Error fetching user addresses:', err);
    try {
      const cached = localStorage.getItem('rare_dreams_saved_addresses');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  }
}

export async function saveUserAddress(
  address: Partial<AddressItem>,
  userId?: string,
  userPhone?: string
): Promise<AddressItem[]> {
  try {
    const cleanId = address.id || `addr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const fullAddress: AddressItem = {
      id: cleanId,
      name: (address.name || '').trim(),
      phone: (address.phone || userPhone || '').trim(),
      address: (address.address || '').trim(),
      city: (address.city || address.district || '').trim(),
      district: (address.district || address.city || '').trim(),
      thana: (address.thana || address.upazila || '').trim(),
      upazila: (address.upazila || address.thana || '').trim(),
      email: (address.email || '').trim(),
      postalCode: (address.postalCode || '').trim(),
      isDefault: Boolean(address.isDefault),
      createdAt: address.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // 1. Get current list
    const current = await getUserAddresses(userId, userPhone || fullAddress.phone);
    let updated: AddressItem[];

    if (fullAddress.isDefault) {
      updated = current.map(a => ({ ...a, isDefault: false }));
    } else {
      updated = [...current];
    }

    const existingIndex = updated.findIndex(a => a.id === fullAddress.id);
    if (existingIndex !== -1) {
      updated[existingIndex] = { ...updated[existingIndex], ...fullAddress };
    } else {
      // If this is the only address, make it default
      if (updated.length === 0) {
        fullAddress.isDefault = true;
      }
      updated.unshift(fullAddress);
    }

    // Sort: default first
    updated.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));

    // 2. Save into LocalStorage for zero-latency instant access
    try {
      localStorage.setItem('rare_dreams_saved_addresses', JSON.stringify(updated));
    } catch {}

    // 3. Save into Supabase site_settings map
    const addressMap = await getSupabaseSetting<Record<string, AddressItem[]>>('user_addresses_map', {});
    if (userId) addressMap[userId] = updated;
    if (userPhone || fullAddress.phone) addressMap[userPhone || fullAddress.phone] = updated;
    await setSupabaseSetting('user_addresses_map', addressMap);

    // 4. Try saving to user_addresses table if present
    try {
      await supabase.from('user_addresses').upsert({
        id: fullAddress.id,
        user_id: userId || null,
        recipient_name: fullAddress.name,
        phone: fullAddress.phone,
        street_address: fullAddress.address,
        district: fullAddress.district,
        thana: fullAddress.thana,
        city: fullAddress.city,
        postal_code: fullAddress.postalCode,
        is_default: fullAddress.isDefault,
        updated_at: new Date().toISOString()
      });
    } catch {}

    // 5. Sync to server endpoint if running
    try {
      fetch('/api/user-addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, phone: userPhone || fullAddress.phone, addresses: updated })
      }).catch(() => {});
    } catch {}

    return updated;
  } catch (err) {
    console.warn('[Supabase] Error saving user address:', err);
    return [];
  }
}

export async function deleteUserAddress(
  addressId: string,
  userId?: string,
  phone?: string
): Promise<AddressItem[]> {
  try {
    const current = await getUserAddresses(userId, phone);
    const updated = current.filter(a => a.id !== addressId);
    
    // If we deleted the default and others exist, make the first one default
    if (updated.length > 0 && !updated.some(a => a.isDefault)) {
      updated[0].isDefault = true;
    }

    // Save LocalStorage
    try {
      localStorage.setItem('rare_dreams_saved_addresses', JSON.stringify(updated));
    } catch {}

    // Save Supabase site_settings
    const addressMap = await getSupabaseSetting<Record<string, AddressItem[]>>('user_addresses_map', {});
    if (userId) addressMap[userId] = updated;
    if (phone) addressMap[phone] = updated;
    await setSupabaseSetting('user_addresses_map', addressMap);

    // Try delete from user_addresses table
    try {
      await supabase.from('user_addresses').delete().eq('id', addressId);
    } catch {}

    // Server sync
    try {
      fetch('/api/user-addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, phone, addresses: updated })
      }).catch(() => {});
    } catch {}

    return updated;
  } catch (err) {
    console.warn('[Supabase] Error deleting user address:', err);
    return [];
  }
}

export async function setDefaultUserAddress(
  addressId: string,
  userId?: string,
  phone?: string
): Promise<AddressItem[]> {
  try {
    const current = await getUserAddresses(userId, phone);
    const updated = current.map(a => ({
      ...a,
      isDefault: a.id === addressId
    }));
    updated.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));

    // Save LocalStorage
    try {
      localStorage.setItem('rare_dreams_saved_addresses', JSON.stringify(updated));
    } catch {}

    // Save Supabase
    const addressMap = await getSupabaseSetting<Record<string, AddressItem[]>>('user_addresses_map', {});
    if (userId) addressMap[userId] = updated;
    if (phone) addressMap[phone] = updated;
    await setSupabaseSetting('user_addresses_map', addressMap);

    return updated;
  } catch (err) {
    console.warn('[Supabase] Error setting default address:', err);
    return [];
  }
}

export async function saveAddressFromOrder(orderData: {
  name: string;
  phone: string;
  address: string;
  district?: string;
  thana?: string;
  email?: string;
  userId?: string;
}): Promise<void> {
  try {
    if (!orderData.name || !orderData.phone || !orderData.address) return;

    const cleanPhone = orderData.phone.trim().replace(/[\s-]/g, '');
    const cleanAddress = orderData.address.trim();
    const cleanName = orderData.name.trim();
    const cleanDistrict = (orderData.district || '').trim();
    const cleanThana = (orderData.thana || '').trim();

    const current = await getUserAddresses(orderData.userId, cleanPhone);
    
    // Check if an identical or near-identical address already exists
    const match = current.find(a => 
      a.phone.replace(/[\s-]/g, '') === cleanPhone &&
      a.address.toLowerCase().trim() === cleanAddress.toLowerCase()
    );

    if (match) {
      // Update existing address with latest info
      await saveUserAddress({
        ...match,
        name: cleanName,
        district: cleanDistrict || match.district,
        thana: cleanThana || match.thana,
        email: orderData.email || match.email,
        updatedAt: new Date().toISOString()
      }, orderData.userId, cleanPhone);
    } else {
      // Add as a new address
      await saveUserAddress({
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        district: cleanDistrict,
        thana: cleanThana,
        city: cleanThana ? `${cleanThana}, ${cleanDistrict}` : cleanDistrict,
        email: orderData.email || '',
        isDefault: current.length === 0, // Default if first address
      }, orderData.userId, cleanPhone);
    }
  } catch (err) {
    console.warn('[Supabase] Error saving address from order:', err);
  }
}
