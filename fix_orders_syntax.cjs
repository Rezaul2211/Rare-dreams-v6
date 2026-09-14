const fs = require('fs');
const file = 'src/pages/admin/AdminOrders.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/\s*\/>\s*\)\)\}/m, `
            />
          )})}
`);

fs.writeFileSync(file, content);
console.log('Fixed AdminOrders syntax');
