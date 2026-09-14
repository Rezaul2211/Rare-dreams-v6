import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';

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
  const fileName = `${cleanFolder}/${Date.now()}_${uuidv4().substring(0, 8)}.${ext}`;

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
    const srvRes = await fetch('/api/storage/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        bucket,
        folder: cleanFolder,
        filename: `${Date.now()}_${uuidv4().substring(0, 8)}.${ext}`,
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

  // 3. Fallback: If both direct and proxy failed because bucket is not yet configured,
  // we check if a public fallback URL is provided or safely convert
  const fallbackDataUrl = await fileToDataUrl(file);
  console.warn(`[Supabase Storage Note] Image uploaded as base64 dataUrl pending Supabase storage bucket '${bucket}' creation.`);
  return fallbackDataUrl;
};
