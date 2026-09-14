const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// fix ord.id slice
content = content.replace(/ord\.id\?\.slice\(0, 8\)/g, "String(ord.id || '').slice(0, 8)");

// fix statusCounts missing total
const targetStatusCounts = `        setStatusCounts({
          pending: p,
          processing: pr,
          shipped: s,
          delivered: d,
          cancelled: c
        });`;
const replaceStatusCounts = `        setStatusCounts({
          pending: p,
          processing: pr,
          shipped: s,
          delivered: d,
          cancelled: c,
          total: p + pr + s + d + c
        });`;
content = content.replace(targetStatusCounts, replaceStatusCounts);

fs.writeFileSync(file, content);
console.log('Fixed potential crash points in AdminDashboard');
