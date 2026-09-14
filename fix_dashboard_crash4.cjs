const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/\{recentOrders\.map\(\(ord, idx\) => \{/g, "{recentOrders.map((ord, idx) => { if (!ord) return null;");

fs.writeFileSync(file, content);
console.log('Fixed potential null map elements');
