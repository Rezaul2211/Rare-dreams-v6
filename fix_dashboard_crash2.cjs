const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/(o\.order_status \|\| 'pending')\.toLowerCase\(\)/g, "String(o.order_status || 'pending').toLowerCase()");
content = content.replace(/(ord\.status \|\| 'Pending')\.toLowerCase\(\)/g, "String(ord.status || 'Pending').toLowerCase()");

fs.writeFileSync(file, content);
console.log('Fixed more potential crashes');
