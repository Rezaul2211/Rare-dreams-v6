const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/\.filter\(o => String\(o\.status/g, ".filter(o => o && String(o.status");
content = content.replace(/\.reduce\(\(sum, o\) => sum \+ Number\(o\.totalAmount/g, ".reduce((sum, o) => sum + (o ? Number(o.totalAmount || o.total || 0) : 0)");

fs.writeFileSync(file, content);
console.log('Fixed potential nulls in reduce/filter');
