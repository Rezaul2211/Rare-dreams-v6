const fs = require('fs');
const file = 'src/pages/ProductDetail.tsx';
let lines = fs.readFileSync(file, 'utf8').split('\n');
lines.splice(180, 1);
fs.writeFileSync(file, lines.join('\n'));
console.log('Fixed bracket 2');
