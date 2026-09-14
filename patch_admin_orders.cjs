const fs = require('fs');
const file = 'src/pages/admin/AdminOrders.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetContent = `  useEffect(() => {
    setLoading(true);
    setError(null);

    // Initial load from server API
    fetch('/api/orders')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d?.orders)) {
          setOrders(d.orders);
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleStatusChange = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    setUpdatingId(orderId);
    // Update local state immediately
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));

    try {
      await fetch(\`/api/orders/\${orderId}/status\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      const targetOrder = orders.find(o => o.id === orderId);

      // Notification log
      try {
        const statusBengali: Record<string, string> = {
          Confirmed: 'কনফার্ম করা হয়েছে',
          Processing: 'প্যাকিং ও প্রসেসিং চলছে',
          Shipped: 'ডেলিভারির জন্য পাঠানো হয়েছে',
          Delivered: 'সফলভাবে ডেলিভারি সম্পন্ন হয়েছে',
          Cancelled: 'বাতিল করা হয়েছে'
        };
        const title = \`📦 অর্ডার আপডেট (#\${orderId.slice(-6).toUpperCase()})\`;
        const body = \`আপনার অর্ডারটি \${statusBengali[newStatus] || newStatus}। বিস্তারিত জানতে ক্লিক করুন।\`;
        // Could add Supabase notification insertion here if needed
      } catch (e) {
        console.warn('Could not record customer status notification:', e);
      }
      
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus } : prev);
    } catch (error) {
      console.error("Error updating order status", error);
      alert('Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  }, [orders]);`;

const replaceContent = `  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus } : prev);
    } catch (error) {
      console.error("Error updating order status", error);
      alert('Failed to update order status in database.');
      // Revert local state if error
      fetchOrders();
    } finally {
      setUpdatingId(null);
    }
  }, [fetchOrders]);`;

if (content.includes(targetContent)) {
  fs.writeFileSync(file, content.replace(targetContent, replaceContent));
  console.log('Success');
} else {
  console.log('Target not found exactly. Try regex or finding exact lines.');
}
