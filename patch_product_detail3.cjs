const fs = require('fs');
const file = 'src/pages/ProductDetail.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /    if \(product\?\.images && Array\.isArray\(product\.images\)\) \{\n      product\.images\.forEach\(addUnique\);\n    \}\n    if \(product\?\.image\) \{\n      addUnique\(product\.image\);\n    \}/g;

const replacement = `    if (product?.image) {
      addUnique(product.image);
    }
    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }`;

if (regex.test(content)) {
  fs.writeFileSync(file, content.replace(regex, replacement));
  console.log('regex success');
} else {
  console.log('regex failed');
}
