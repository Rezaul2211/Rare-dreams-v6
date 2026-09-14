const fs = require('fs');
const file = 'src/pages/admin/AdminOrders.tsx';
let lines = fs.readFileSync(file, 'utf8').split('\n');

const replaceContent = `    }
  }, []);

  useEffect(() => {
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
      fetchOrders();
    } finally {
      setUpdatingId(null);
    }
  }, [fetchOrders]);`;

lines.splice(429, 27, replaceContent);
fs.writeFileSync(file, lines.join('\n'));
console.log('Fixed syntax syntax');
