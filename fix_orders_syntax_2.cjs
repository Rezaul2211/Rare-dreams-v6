const fs = require('fs');
const file = 'src/pages/admin/AdminOrders.tsx';
let lines = fs.readFileSync(file, 'utf8').split('\n');
lines.splice(456, 6);
fs.writeFileSync(file, lines.join('\n'));
console.log('Fixed duplicate lines');
