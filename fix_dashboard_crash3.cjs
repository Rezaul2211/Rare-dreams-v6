const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/\(o\.status \|\| ''\)\.toLowerCase\(\)/g, "String(o.status || '').toLowerCase()");

fs.writeFileSync(file, content);
console.log('Fixed more potential crashes 3');
