const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /const deliveredRevenue = allOrdersList[\s\S]*?const pendingRevenue = allOrdersList[\s\S]*?\), 0\);/m;

const replacement = `const deliveredRevenue = allOrdersList
    .filter(o => o && String(o.status || '').toLowerCase() === 'delivered')
    .reduce((sum, o) => sum + (o ? Number(o.totalAmount || o.total || 0) : 0), 0);

  const pendingRevenue = allOrdersList
    .filter(o => o && String(o.status || '').toLowerCase() === 'pending')
    .reduce((sum, o) => sum + (o ? Number(o.totalAmount || o.total || 0) : 0), 0);`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed AdminDashboard syntax');
