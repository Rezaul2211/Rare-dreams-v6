const fs = require('fs');
const file = 'src/pages/ProductDetail.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetObj = `    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }
    if (product?.image) {
      addUnique(product.image);
    }`;

const replacement = `    if (product?.image) {
      addUnique(product.image);
    }
    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }`;

if (content.includes(targetObj)) {
  fs.writeFileSync(file, content.replace(targetObj, replacement));
  console.log('patched image ordering priority in displayImages');
} else {
  console.log('could not find target string to replace in displayImages');
}
