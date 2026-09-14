const fs = require('fs');
const file = 'src/pages/admin/ProductForm.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `images: payload.images || [],`;
if (content.includes(targetStr)) {
  content = content.replace(targetStr, `images: Array.isArray(payload.images) && payload.images.length > 0 ? payload.images : (payload.image ? [payload.image] : []),`);
  fs.writeFileSync(file, content);
  console.log('patched images array formatting');
}

const target2 = `image: payload.images?.[0] || payload.image || '',`;
if (content.includes(target2)) {
  content = content.replace(target2, `image: (Array.isArray(payload.images) && payload.images.length > 0) ? payload.images[0] : (payload.image || ''),`);
  fs.writeFileSync(file, content);
  console.log('patched first image selection');
}
