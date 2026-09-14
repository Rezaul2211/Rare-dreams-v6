const fs = require('fs');
const file = 'src/pages/admin/AdminOrders.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/\{filteredOrders\.map\(\(order\) => \(/g, "{filteredOrders.map((order) => { if(!order) return null; return (");
content = content.replace(/className="text-xs text-neutral-500 font-medium whitespace-nowrap"\>\s*\{\(order\.status \|\| 'Pending'\)\.toUpperCase\(\)\}\s*\<\/span\>/g, 'className="text-xs text-neutral-500 font-medium whitespace-nowrap">{String(order.status || "Pending").toUpperCase()}</span>');
content = content.replace(/String\(order\.status \|\| 'Pending'\)\.toLowerCase\(\)/g, "String(order.status || 'Pending').toLowerCase()");

// close the parenthesis of map
content = content.replace(/\)\}\s*\<\/div\>\s*\<\/div\>\s*\<\/div\>\s*\)\}\s*\<\/div\>/, ')};</div></div></div>)}</div>');

fs.writeFileSync(file, content);
console.log('Patched AdminOrders');
