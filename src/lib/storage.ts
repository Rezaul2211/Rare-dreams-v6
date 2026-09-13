import { supabase, supabaseAdmin } from './supabase';
import { v4 as uuidv4 } from 'uuid';

export const uploadToSupabaseStorage = async (
  file: File | Blob, 
  bucket: string, 
  folder: string,
  contentType: string = 'image/jpeg'
): Promise<string> => {
  try {
    let ext = 'jpg';
    if (contentType === 'image/png') ext = 'png';
    else if (contentType === 'image/svg+xml') ext = 'svg';
    else if (contentType === 'image/webp') ext = 'webp';
    else if (contentType === 'image/gif') ext = 'gif';

    const fileName = `${folder}/${Date.now()}_${uuidv4()}.${ext}`;
    
    // Ensure bucket exists or falls back
    let { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        contentType,
        cacheControl: '3600',
        upsert: false
      });

    // Auto-create bucket if missing
    if (uploadError && uploadError.message.includes('Bucket not found')) {
      console.log(`Bucket '${bucket}' not found. Attempting to create it...`);
      const { error: createError } = await supabaseAdmin.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: 10485760, // 10MB
      });
      
      if (createError && !createError.message.includes('already exists')) {
        throw createError;
      }

      // Retry upload after creating the bucket
      const retry = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          contentType,
          cacheControl: '3600',
          upsert: false
        });
        
      uploadError = retry.error;
    }

    if (uploadError) {
      console.error("Supabase Storage Error:", uploadError);
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl;
  } catch (err) {
    console.error("Failed to upload to Supabase Storage", err);
    throw err;
  }
};

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
  const res = await fetch(dataUrl);
  return await res.blob();
};
