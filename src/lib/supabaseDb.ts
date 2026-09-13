import { supabase } from './supabase';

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

export async function getSupabaseProductById(id: string): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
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
    console.warn(`[Supabase] Error fetching product ${id}:`, err);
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
  return await getSupabaseSetting<any[]>('authorized_roles', [
    { email: 'xmrezaul.karim998@gmail.com', role: 'admin', phone: '', name: 'Super Admin' },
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
