const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://ijopjjhqznggyiwzgoce.supabase.co', 'sb_publishable_bEiyoxRI1qpBddh7McHnyQ_pPCJkL0m');
async function test() {
  const result = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('total, order_status, created_at', { count: 'exact' })
  ]);
  console.log(JSON.stringify(result, null, 2));
}
test();
