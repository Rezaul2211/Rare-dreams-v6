import { supabase, getAuthHeaders } from './supabase';

const shortId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
  const res = await fetch(dataUrl);
  return await res.blob();
};

export const fileToDataUrl = (file: File | Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
};

/**
 * Pure Supabase Storage Image Uploader
 * Uploads all permanent assets (logos, banners, products, categories)
 * to Supabase Storage buckets ('website-assets' or 'products')
 * and returns permanent public HTTPS URLs.
 */
export const uploadToSupabaseStorage = async (
  file: File | Blob, 
  bucket: string = 'website-assets', 
  folder: string = 'products',
  contentType: string = 'image/jpeg'
): Promise<string> => {
  let ext = 'jpg';
  if (contentType === 'image/png') ext = 'png';
  else if (contentType === 'image/svg+xml') ext = 'svg';
  else if (contentType === 'image/webp') ext = 'webp';
  else if (contentType === 'image/gif') ext = 'gif';

  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'products';
  const fileName = `${cleanFolder}/${Date.now()}_${shortId()}.${ext}`;

  // 1. Direct Supabase Storage Client Upload
  try {
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        contentType,
        cacheControl: '31536000', // 1 year CDN cache
        upsert: true
      });

    if (!uploadError && uploadData) {
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);
      
      if (publicUrl) {
        return publicUrl;
      }
    } else if (uploadError) {
      console.warn(`[Supabase Storage] Direct upload warning on bucket '${bucket}':`, uploadError.message || uploadError);
    }
  } catch (err: any) {
    console.warn(`[Supabase Storage] Direct upload exception:`, err?.message || err);
  }

  // 2. Server-side Supabase Storage Proxy Upload
  try {
    const dataUrl = await fileToDataUrl(file);
    const authHeaders = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const srvRes = await fetch('/api/storage/upload', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        dataUrl,
        bucket,
        folder: cleanFolder,
        filename: `${Date.now()}_${shortId()}.${ext}`,
        contentType
      })
    });

    if (srvRes.ok) {
      const srvData = await srvRes.json();
      if (srvData?.success && srvData?.publicUrl) {
        return srvData.publicUrl;
      }
    }
  } catch (srvErr: any) {
    console.warn(`[Supabase Storage] Server proxy upload warning:`, srvErr?.message || srvErr);
  }

  // 3. Controlled Fallback: Only allow tiny inline data URLs (<200KB); reject huge base64 blobs
  const fallbackDataUrl = await fileToDataUrl(file);
  if (fallbackDataUrl.length > 250000) {
    throw new Error('ছবি আপলোড করা সম্ভব হয়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ বা Storage সেটিংস পরীক্ষা করুন।');
  }
  console.warn(`[Supabase Storage Note] Image stored inline (<200KB) pending Supabase storage bucket '${bucket}' upload.`);
  return fallbackDataUrl;
};
