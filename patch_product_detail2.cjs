const fs = require('fs');
const file = 'src/pages/ProductDetail.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }
    if (product?.image) {
      addUnique(product.image);
    }`;

const replaceStr = `    if (product?.image) {
      addUnique(product.image);
    }
    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }`;

if (content.includes(targetStr)) {
  fs.writeFileSync(file, content.replace(targetStr, replaceStr));
  console.log('Success ordering images');
} else {
  console.log('Target still not found. Try regex.');
}
