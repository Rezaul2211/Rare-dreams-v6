const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');
content = content.replace('fetchServerSummary(); // refresh when something changes', 'fetchSupabaseStats(); // refresh when something changes');
fs.writeFileSync(file, content);
console.log('Realtime patch success');
