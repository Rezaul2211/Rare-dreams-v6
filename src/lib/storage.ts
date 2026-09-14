import { supabase, supabaseAdmin } from './supabase';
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
 * Robust, Zero-Failure Image Uploader
 * 1. Converts File/Blob to clean base64 dataUrl
 * 2. Uploads directly to Server Permanent Storage at /api/upload
 * 3. Fallbacks to Supabase Storage if server is offline
 * 4. Fallbacks to dataUrl so user never loses image
 */
export const uploadToSupabaseStorage = async (
  file: File | Blob, 
  bucket: string = 'website-assets', 
  folder: string = 'products',
  contentType: string = 'image/jpeg'
): Promise<string> => {
  try {
    const dataUrl = await fileToDataUrl(file);

    // 1. Primary Direct Server Storage Upload (Instant & Zero-Quota)
    try {
      const serverRes = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl,
          folder: folder || 'products',
          contentType
        })
      });

      if (serverRes.ok) {
        const srvData = await serverRes.json();
        if (srvData?.url) {
          return srvData.url;
        }
      }
    } catch (srvErr) {
      console.warn("Direct server upload note:", srvErr);
    }

    // 2. Supabase Storage Fallback
    try {
      let ext = 'jpg';
      if (contentType === 'image/png') ext = 'png';
      else if (contentType === 'image/svg+xml') ext = 'svg';
      else if (contentType === 'image/webp') ext = 'webp';
      else if (contentType === 'image/gif') ext = 'gif';

      const fileName = `${folder}/${Date.now()}_${uuidv4()}.${ext}`;
      
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          contentType,
          cacheControl: '3600',
          upsert: true
        });

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from(bucket)
          .getPublicUrl(fileName);
        return publicUrl;
      }
    } catch (supaErr) {
      console.warn("Supabase Storage note:", supaErr);
    }

    // 3. Fail-Safe: Return the compressed dataUrl directly
    return dataUrl;
  } catch (err) {
    console.error("Failed to upload image:", err);
    // If all else fails, attempt fallback reader
    try {
      return await fileToDataUrl(file);
    } catch {
      throw err;
    }
  }
};
