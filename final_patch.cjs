const fs = require('fs');
const file = 'src/pages/ProductDetail.tsx';
let lines = fs.readFileSync(file, 'utf8').split('\n');

const replaceLines = `    if (product?.image) {
      addUnique(product.image);
    }
    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }`;

lines.splice(174, 6, replaceLines);
fs.writeFileSync(file, lines.join('\n'));
console.log('Final patch applied');
