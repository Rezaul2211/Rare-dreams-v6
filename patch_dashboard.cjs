const fs = require('fs');
const file = 'src/pages/admin/AdminDashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetContent = `    const fetchSupabaseStats = async () => {
      try {
        const [{ count: pCount }, { count: cCount }] = await Promise.all([
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('users').select('*', { count: 'exact', head: true })
        ]);
        
        setStats(prev => ({
          ...prev,
          totalProducts: pCount || prev.totalProducts,
          totalCustomers: cCount || prev.totalCustomers
        }));
      } catch (e) {
        console.warn("Supabase static stats aggregation error:", e);
      }
    };
    
    fetchSupabaseStats();`;

const replaceContent = `    const fetchSupabaseStats = async () => {
      try {
        const [{ count: pCount }, { count: cCount }, { count: oCount, data: orders }] = await Promise.all([
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('users').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('total, order_status, created_at', { count: 'exact' })
        ]);
        
        const validOrders = orders || [];
        let totalSales = 0;
        let p = 0, pr = 0, s = 0, d = 0, c = 0;
        validOrders.forEach(o => {
          totalSales += Number(o.total || 0);
          const st = (o.order_status || 'pending').toLowerCase();
          if (st === 'pending') p++;
          else if (st === 'processing') pr++;
          else if (st === 'shipped') s++;
          else if (st === 'delivered') d++;
          else if (st === 'cancelled') c++;
        });

        setStatusCounts({
          pending: p,
          processing: pr,
          shipped: s,
          delivered: d,
          cancelled: c
        });

        setStats(prev => ({
          ...prev,
          totalProducts: pCount || prev.totalProducts,
          totalCustomers: cCount || prev.totalCustomers,
          totalOrders: oCount || prev.totalOrders,
          totalSales: totalSales
        }));
        
        setAllOrdersList(validOrders);
      } catch (e) {
        console.warn("Supabase static stats aggregation error:", e);
      }
    };
    
    fetchSupabaseStats();`;

if (content.includes(targetContent)) {
  fs.writeFileSync(file, content.replace(targetContent, replaceContent));
  console.log('Success patch dashboard');
} else {
  console.log('Target not found in dashboard');
}
