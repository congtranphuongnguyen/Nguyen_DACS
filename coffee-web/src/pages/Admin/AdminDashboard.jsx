import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useOrders } from '../../context/OrderContext';
import { api } from '../../services';
import { parseBackendDate, toLocalDateKey } from '../../utils/dateUtils';

const splitOrderItems = (itemsStr) => {
  if (!itemsStr || typeof itemsStr !== 'string') return [];
  const parts = [];
  let current = '';
  let depth = 0;

  for (const ch of itemsStr) {
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;

    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
};

const AdminDashboard = () => {
  const { currentUser } = useAuth();
  const { orders, ordersLoading, ordersError, refreshOrders, updateStatus } = useOrders();
  const [activeTab, setActiveTab] = useState('products');
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateKey());
  const [showAllDates, setShowAllDates] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [imageErrors, setImageErrors] = useState({});

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await api.getProducts(null, true);
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Không thể tải danh sách sản phẩm.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    localStorage.removeItem('admin_products');
    fetchProducts();
    refreshOrders();
  }, [refreshOrders]);

  useEffect(() => {
    if (activeTab === 'orders' || activeTab === 'overview' || activeTab === 'reports') {
      refreshOrders();
    }
  }, [activeTab, refreshOrders]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    imageURL: '',
    description: '',
    roast: 'Medium Roast',
    region: 'N/A',
    category: 'Hot Classics',
    isHidden: false,
    isSecret: false,
    isSoldOut: false
  });

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.productName || product.name || '',
        price: product.price ?? '',
        imageURL: product.ImageURL || product.imageURL || product.imageUrl || product.image || '',
        description: product.description || '',
        roast: product.roast || 'Medium Roast',
        region: product.region || 'N/A',
        category: product.CategoryName || product.categoryName || product.category || 'Hot Classics',
        isHidden: !!product.isHidden,
        isSecret: !!product.isSecret,
        isSoldOut: !!product.isSoldOut
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        price: '',
        imageURL: '',
        description: '',
        roast: 'Medium Roast',
        region: 'N/A',
        category: 'Hot Classics',
        isHidden: false,
        isSecret: false,
        isSoldOut: false
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    setFeedback(null);

    const productId = editingProduct?.productId || editingProduct?.id;
    const payload = {
      productName: formData.name.trim(),
      price: parseFloat(formData.price),
      imageURL: formData.imageURL?.trim() || null,
      categoryName: formData.category,
      description: formData.description?.trim() || null,
      isHidden: !!formData.isHidden,
      isSecret: !!formData.isSecret,
      isSoldOut: !!formData.isSoldOut
    };

    try {
      if (editingProduct) {
        await api.updateProduct(productId, payload);
        setFeedback({ type: 'success', message: `Đã cập nhật sản phẩm "${payload.productName}".` });
      } else {
        await api.createProduct(payload);
        setFeedback({ type: 'success', message: `Đã thêm sản phẩm mới "${payload.productName}".` });
      }

      await fetchProducts();
      handleCloseModal();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Thao tác sản phẩm thất bại.' });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${name}" không?`)) {
      return;
    }

    setFeedback(null);
    try {
      await api.deleteProduct(id);
      setProducts(prev => prev.filter(p => (p.productId || p.id) !== id));
      setFeedback({ type: 'success', message: `Đã xóa sản phẩm "${name}".` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Không thể xóa sản phẩm.' });
    }
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    setFeedback(null);
    try {
      await updateStatus(orderId, nextStatus);
      setFeedback({ type: 'success', message: `Đã cập nhật trạng thái đơn #${orderId} sang "${nextStatus}".` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Không thể cập nhật trạng thái đơn hàng.' });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Group orders by local date for reports and overview
  const dailyStats = useMemo(() => {
    const stats = {};
    orders.forEach(order => {
      if (!order.createdAt || order.status === 'cancelled') return;
      const date = toLocalDateKey(order.createdAt);
      if (!date) return;

      if (!stats[date]) {
        stats[date] = { count: 0, revenue: 0, orders: [] };
      }
      stats[date].count += 1;
      const price = typeof order.total === 'string'
        ? parseFloat(order.total.replace(/[^0-9.-]+/g, ''))
        : Number(order.total);
      stats[date].revenue += Number.isNaN(price) ? 0 : price;
      stats[date].orders.push(order);
    });
    return Object.entries(stats)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [orders]);

  const todayKey = toLocalDateKey();
  const todayStats = dailyStats.find(s => s.date === todayKey) || { count: 0, revenue: 0, orders: [] };

  const downloadReport = (dateData) => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,Order ID,Customer,Items,Total,Status\n"
      + dateData.orders.map(o => `${dateData.date},${o.id},${o.user},"${o.items}",${o.total},${o.status}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `report_${dateData.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Safe filtered orders calculation using local calendar date
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (showAllDates) return true;
      if (!order.createdAt) return false;
      return toLocalDateKey(order.createdAt) === selectedDate;
    }).sort((a, b) => {
      const da = parseBackendDate(a.createdAt)?.getTime() || 0;
      const db = parseBackendDate(b.createdAt)?.getTime() || 0;
      return db - da;
    });
  }, [orders, selectedDate, showAllDates]);

  const analytics = useMemo(() => {
    const toppingCounts = {};
    const productCounts = {};

    todayStats.orders.forEach(order => {
      let foundToppingInItems = false;
      const itemSegments = splitOrderItems(order.items);

      itemSegments.forEach(segment => {
        const match = segment.match(/^(.+?)\s*\(([^)]+)\)$/);
        if (match) {
          const itemName = match[1].trim();
          const detailText = match[2];
          const qtyMatch = detailText.match(/^(\d+)/);
          const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

          if (itemName && !itemName.toLowerCase().includes('quà tặng')) {
            productCounts[itemName] = (productCounts[itemName] || 0) + qty;
          }

          const plusIdx = detailText.indexOf('+');
          if (plusIdx !== -1) {
            const toppingsPart = detailText.slice(plusIdx + 1);
            toppingsPart.split(',').forEach(rawTopping => {
              const name = rawTopping.trim();
              if (name) {
                foundToppingInItems = true;
                toppingCounts[name] = (toppingCounts[name] || 0) + qty;
              }
            });
          }
        } else if (segment) {
          productCounts[segment] = (productCounts[segment] || 0) + 1;
        }
      });

      if (!foundToppingInItems && order.topping) {
        order.topping.split(',').forEach(rawTopping => {
          const name = rawTopping.trim();
          if (name) {
            toppingCounts[name] = (toppingCounts[name] || 0) + 1;
          }
        });
      }
    });

    const topToppings = Object.entries(toppingCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const topProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const alerts = [];
    const pendingOrders = orders.filter(o => o.status === 'pending');
    const processingOrders = orders.filter(o => o.status === 'processing');
    const readyOrders = orders.filter(o => o.status === 'ready');
    const soldOutProducts = products.filter(p => p.isSoldOut);

    if (pendingOrders.length > 0) {
      alerts.push({
        id: 'pending-orders',
        type: 'warning',
        icon: 'pending_actions',
        title: 'Đơn chờ tiếp nhận',
        message: `Hiện có ${pendingOrders.length} đơn hàng đang chờ Admin xác nhận sang trạng thái pha chế.`
      });
    }

    if (readyOrders.length > 0) {
      alerts.push({
        id: 'ready-orders',
        type: 'info',
        icon: 'notifications_active',
        title: 'Đơn sẵn sàng giao/nhận',
        message: `Có ${readyOrders.length} đơn đã pha xong (ready), chờ hoàn tất giao cho khách.`
      });
    } else if (processingOrders.length > 0) {
      alerts.push({
        id: 'processing-orders',
        type: 'info',
        icon: 'coffee_maker',
        title: 'Đang pha chế',
        message: `Quầy bar đang thực hiện ${processingOrders.length} đơn hàng.`
      });
    }

    if (soldOutProducts.length > 0) {
      alerts.push({
        id: 'sold-out',
        type: 'warning',
        icon: 'inventory_2',
        title: 'Sản phẩm hết hàng',
        message: `${soldOutProducts.length} sản phẩm đang ở trạng thái Sold Out.`
      });
    }

    return { topToppings, topProducts, alerts };
  }, [orders, products, todayStats]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-12 animate-in fade-in duration-700">
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-4">Control Center</p>
          <h1 className="text-5xl font-serif font-bold text-stone-900 leading-tight">Admin Dashboard</h1>
        </div>
        <div className="flex bg-stone-100 p-1.5 rounded-2xl border border-stone-200 overflow-x-auto no-scrollbar">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === 'overview' ? 'bg-white shadow-md text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Overview
          </button>
          <button 
            onClick={() => setActiveTab('products')}
            className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === 'products' ? 'bg-white shadow-md text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Products
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === 'orders' ? 'bg-white shadow-md text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Orders
          </button>
          <button 
            onClick={() => setActiveTab('reports')}
            className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === 'reports' ? 'bg-white shadow-md text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Reports
          </button>
          <button 
            onClick={() => setActiveTab('feedback')}
            className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === 'feedback' ? 'bg-white shadow-md text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Feedback
          </button>
        </div>
      </header>

      {feedback && (
        <div className={`mb-8 p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          feedback.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
        }`}>
          <div className="flex items-center gap-3 text-sm font-medium">
            <span className="material-symbols-outlined text-lg">
              {feedback.type === 'error' ? 'error' : 'check_circle'}
            </span>
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold uppercase tracking-wider opacity-70 hover:opacity-100"
          >
            Đóng
          </button>
        </div>
      )}

      {activeTab === 'overview' && (
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-12">
          {/* Operational Alerts Area */}
          <div className="space-y-6">
            <h2 className="text-2xl font-serif font-bold text-stone-800 tracking-tight flex items-center gap-3">
              <span className="material-symbols-outlined text-stone-400">notifications_active</span>
              Thông báo vận hành
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analytics.alerts.length > 0 ? analytics.alerts.map(alert => (
                <div key={alert.id} className={`p-6 rounded-[2rem] border flex gap-5 items-start transition-all hover:shadow-lg ${
                  alert.type === 'warning' 
                    ? 'bg-amber-50/50 border-amber-100 text-amber-900' 
                    : 'bg-blue-50/50 border-blue-100 text-blue-900'
                }`}>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                    alert.type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    <span className="material-symbols-outlined">{alert.icon}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm mb-1 uppercase tracking-wider">{alert.title}</h4>
                    <p className="text-sm opacity-80 leading-relaxed font-medium">{alert.message}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-2 p-12 bg-stone-50 rounded-[2rem] border border-stone-100 text-center">
                  <p className="text-stone-400 italic text-sm">Hệ thống vận hành ổn định. Chưa có cảnh báo mới.</p>
                </div>
              )}
            </div>
          </div>

          {/* Trending Toppings Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-stone-100 shadow-sm">
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-xl font-serif font-bold text-stone-800 tracking-tight">Top 3 Topping bán chạy hôm nay</h3>
                <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Real-time Analytics</span>
              </div>
              
              <div className="space-y-8">
                {analytics.topToppings.length > 0 ? analytics.topToppings.map(([name, count], index) => (
                  <div key={name} className="relative">
                    <div className="flex justify-between items-end mb-3">
                      <div className="flex items-center gap-4">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'
                        }`}>{index + 1}</span>
                        <span className="font-bold text-stone-800">{name}</span>
                      </div>
                      <span className="text-sm font-bold text-stone-900">{count} lượt chọn</span>
                    </div>
                    <div className="h-3 bg-stone-50 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          index === 0 ? 'bg-stone-900' : index === 1 ? 'bg-stone-500' : 'bg-stone-300'
                        }`}
                        style={{ width: `${(count / analytics.topToppings[0][1]) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )) : (
                  <p className="text-stone-400 italic text-center py-4">
                    {todayStats.count > 0
                      ? 'Các đơn hôm nay chưa có món nào chọn thêm topping.'
                      : 'Chưa có dữ liệu topping trong ngày.'}
                  </p>
                )}

                {analytics.topProducts.length > 0 && (
                  <div className="pt-8 border-t border-stone-100 space-y-5">
                    <div className="flex justify-between items-center">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-stone-500">Top 3 Món bán chạy hôm nay</h4>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{todayStats.count} đơn hôm nay</span>
                    </div>
                    {analytics.topProducts.map(([name, count], index) => (
                      <div key={name} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center text-xs font-bold">{index + 1}</span>
                          <span className="font-semibold text-stone-800">{name}</span>
                        </div>
                        <span className="font-bold text-stone-900">{count} món</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats Card */}
            <div className="bg-stone-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-16 translate-x-16 blur-3xl"></div>
              <h3 className="text-xl font-serif font-bold mb-8 italic">Quick Insight</h3>
              <div className="space-y-10">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-2">Đơn hàng hôm nay</p>
                  <p className="text-4xl font-bold font-headline">{todayStats.count}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-2">Doanh thu dự tính</p>
                  <p className="text-4xl font-bold font-headline">
                    {new Intl.NumberFormat('vi-VN').format(todayStats.revenue)}đ
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'products' && (
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-serif font-bold text-stone-800 tracking-tight">Product Catalog</h2>
            <button 
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-6 py-4 bg-stone-900 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-stone-800 transition-all shadow-xl cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">add_circle</span>
              New Product
            </button>
          </div>

          <div className="bg-white rounded-[2rem] border border-stone-150 shadow-md overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50/70 border-b border-stone-150">
                  <th className="px-8 py-5 text-[10px] uppercase tracking-widest font-bold text-stone-400">Product</th>
                  <th className="px-8 py-5 text-[10px] uppercase tracking-widest font-bold text-stone-400">Category</th>
                  <th className="px-8 py-5 text-[10px] uppercase tracking-widest font-bold text-stone-400">Price</th>
                  <th className="px-8 py-5 text-[10px] uppercase tracking-widest font-bold text-stone-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map(product => {
                  const productId = product.productId || product.id;
                  const hasImageError = imageErrors[productId];
                  const imageUrl = product.imageURL || product.imageUrl || product.image;

                  return (
                    <tr key={productId} className="hover:bg-stone-50/20 transition-colors group">
                      <td className="px-8 py-7 align-middle">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-2xl bg-stone-100 border border-stone-200/60 overflow-hidden shadow-inner flex-shrink-0 flex items-center justify-center text-stone-400">
                            {hasImageError || !imageUrl ? (
                              <span className="material-symbols-outlined text-2xl">local_cafe</span>
                            ) : (
                              <img 
                                src={imageUrl} 
                                alt={product.productName || product.name} 
                                className="w-full h-full object-cover" 
                                onError={() => setImageErrors(prev => ({ ...prev, [productId]: true }))}
                              />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-stone-850 text-sm leading-snug">{product.productName || product.name}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                              {product.isHidden && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-bold rounded uppercase">Hidden</span>}
                              {product.isSecret && <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[8px] font-bold rounded uppercase">Secret</span>}
                              {product.isSoldOut && <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[8px] font-bold rounded uppercase">Sold Out</span>}
                              {product.roast && product.roast !== 'N/A' && (
                                <p className="text-xs text-stone-400 font-medium">{product.roast}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-7 align-middle">
                        <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-[9px] font-bold uppercase tracking-widest border border-stone-200/30">
                          {product.CategoryName || product.category || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="px-8 py-7 align-middle font-semibold text-stone-800 text-xs">
                        {new Intl.NumberFormat('vi-VN').format(parseFloat(product.price))}đ
                      </td>
                      <td className="px-8 py-7 align-middle text-right">
                        <div className="flex justify-end gap-3">
                          <button 
                            onClick={() => handleOpenModal(product)}
                            className="p-2 hover:bg-stone-100 rounded-xl text-stone-600 hover:text-stone-900 transition-colors flex items-center justify-center cursor-pointer border border-stone-200/40 hover:border-stone-300"
                            title="Chỉnh sửa"
                          >
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>
                          <button 
                            onClick={() => handleDeleteProduct(productId, product.productName || product.name)}
                            className="p-2 hover:bg-red-50 rounded-xl text-stone-400 hover:text-red-600 transition-colors flex items-center justify-center cursor-pointer border border-stone-200/40 hover:border-red-200"
                            title="Xóa"
                          >
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loading && (
              <div className="py-12 text-center text-stone-400 text-sm italic">
                Đang tải danh sách sản phẩm...
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
            <h2 className="text-2xl font-serif font-bold text-stone-800 tracking-tight">Daily Manifest</h2>
            <div className="flex flex-wrap items-center gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-100 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-stone-400 text-sm">calendar_month</span>
                <input 
                  type="date" 
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setShowAllDates(false);
                  }}
                  className="bg-transparent border-none focus:ring-0 text-xs font-bold uppercase tracking-widest text-stone-800 outline-none cursor-pointer"
                />
              </div>
              <div className="h-4 w-[1px] bg-stone-200 hidden md:block"></div>
              <button 
                onClick={() => {
                  setSelectedDate(toLocalDateKey());
                  setShowAllDates(false);
                }}
                className={`px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                  !showAllDates
                    ? 'bg-stone-900 text-white shadow-md hover:bg-stone-800'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                Hôm nay (Today)
              </button>
              <button
                onClick={() => setShowAllDates(prev => !prev)}
                className={`px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                  showAllDates
                    ? 'bg-stone-900 text-white shadow-md hover:bg-stone-800'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {showAllDates ? `Đang xem tất cả (${orders.length})` : `Tất cả đơn (${orders.length})`}
              </button>
              <button
                onClick={() => refreshOrders()}
                disabled={ordersLoading}
                className="px-4 py-2 bg-white border border-stone-200 text-stone-700 rounded-xl text-[9px] font-bold uppercase tracking-widest hover:bg-stone-100 transition-all disabled:opacity-50"
              >
                {ordersLoading ? 'Đang tải...' : 'Làm mới'}
              </button>
            </div>
          </div>

          {ordersError && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {ordersError}
            </div>
          )}

          <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50/50 border-b border-stone-100">
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Order ID</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Time</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Customer</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Items & Feedback</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Total</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Status</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {filteredOrders.map(order => {
                  let formattedTime = "N/A";
                  let isNew = false;
                  try {
                    const orderTime = new Date(order.createdAt);
                    if (!isNaN(orderTime.getTime())) {
                      isNew = (new Date() - orderTime) < 5 * 60 * 1000;
                      formattedTime = orderTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + orderTime.toLocaleDateString('vi-VN');
                    }
                  } catch (e) {}
                  
                  return (
                    <tr key={order.id} className="hover:bg-stone-50/30 transition-colors group">
                      <td className="px-8 py-6">
                         <div className="flex items-center gap-2">
                           <span className="font-bold text-stone-800 text-xs">{order.id}</span>
                           {isNew && (
                             <span className="px-2 py-0.5 rounded bg-red-500 text-white text-[8px] font-black uppercase animate-pulse">New</span>
                           )}
                           {order.flavorNote && (
                             <span className="material-symbols-outlined text-amber-500 text-sm" title="Có ghi chú từ khách">book_5</span>
                           )}
                         </div>
                      </td>
                      <td className="px-8 py-6 text-[10px] font-medium text-stone-500">{formattedTime}</td>
                      <td className="px-8 py-6 text-sm text-stone-600">{order.user}</td>
                      <td className="px-8 py-6 max-w-[250px]">
                        <p className="text-sm text-stone-500 italic truncate mb-1">{order.items}</p>
                        {order.flavorNote && (
                          <div className="bg-amber-50/50 p-2 rounded-lg border border-amber-100/50">
                            <div className="flex items-center gap-1 mb-1">
                              {[...Array(5)].map((_, i) => (
                                <span key={i} className={`material-symbols-outlined text-[10px] ${i < order.flavorNote.rating ? 'text-amber-500' : 'text-stone-200'}`} style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                              ))}
                            </div>
                            <p className="text-[10px] text-amber-800 font-medium leading-tight">"{order.flavorNote.comment}"</p>
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-6 font-medium text-stone-800">{order.total?.toString().includes('đ') ? order.total : new Intl.NumberFormat('vi-VN').format(parseFloat(order.total?.toString().replace(/[^0-9.-]+/g,"") || 0)) + 'đ'}</td>
                      <td className="px-8 py-6">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest ${
                          order.status === 'pending' ? 'bg-amber-50 text-amber-600' : 
                          order.status === 'processing' ? 'bg-blue-50 text-blue-600' : 
                          order.status === 'ready' ? 'bg-emerald-50 text-emerald-600 animate-pulse' : 
                          'bg-stone-100 text-stone-400'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex justify-end gap-2">
                          {order.status === 'pending' && (
                            <button 
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleOrderStatusChange(order.id, 'processing')}
                              className="px-4 py-2 bg-stone-900 text-white rounded-lg text-[9px] font-bold uppercase tracking-widest hover:bg-stone-800 transition-all disabled:opacity-50"
                            >
                              {updatingOrderId === order.id ? 'Đang lưu...' : 'Bắt đầu làm'}
                            </button>
                          )}
                          {order.status === 'processing' && (
                            <button 
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleOrderStatusChange(order.id, 'ready')}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-[9px] font-bold uppercase tracking-widest hover:bg-blue-500 transition-all disabled:opacity-50"
                            >
                              {updatingOrderId === order.id ? 'Đang lưu...' : 'Đã xong / Mời lấy'}
                            </button>
                          )}
                          {order.status === 'ready' && (
                            <button 
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleOrderStatusChange(order.id, 'completed')}
                              className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-[9px] font-bold uppercase tracking-widest hover:bg-emerald-500 transition-all disabled:opacity-50"
                            >
                              {updatingOrderId === order.id ? 'Đang lưu...' : 'Đã nhận hàng'}
                            </button>
                          )}
                          {(order.status === 'pending' || order.status === 'processing' || order.status === 'ready') && (
                            <button
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleOrderStatusChange(order.id, 'cancelled')}
                              className="px-3 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-[9px] font-bold uppercase tracking-widest hover:bg-red-100 transition-all disabled:opacity-50"
                            >
                              Hủy
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredOrders.length === 0 && (
              <div className="py-20 text-center text-stone-400">
                <p className="text-sm italic">
                  {showAllDates
                    ? 'Chưa có đơn hàng nào trên hệ thống.'
                    : `Không có đơn hàng nào trong ngày ${selectedDate.split('-').reverse().join('/')}.`}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === 'reports' && (
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-serif font-bold text-stone-800 tracking-tight">Revenue History</h2>
          </div>

          <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50/50 border-b border-stone-100">
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Date</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Total Orders</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400">Total Revenue</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest font-bold text-stone-400 text-right">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {dailyStats.map(stat => (
                  <tr key={stat.date} className="hover:bg-stone-50/30 transition-colors group">
                    <td className="px-8 py-6">
                      <span className="font-bold text-stone-800">{stat.date.split('-').reverse().join('/')}</span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-[10px] font-bold">
                        {stat.count} orders
                      </span>
                    </td>
                    <td className="px-8 py-6 font-medium text-stone-900 text-lg">
                      {new Intl.NumberFormat('vi-VN').format(stat.revenue)}đ
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button 
                        onClick={() => downloadReport(stat)}
                        className="flex items-center gap-2 ml-auto px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all"
                      >
                        <span className="material-symbols-outlined text-sm">download</span>
                        Tải báo cáo
                      </button>
                    </td>
                  </tr>
                ))}
                {dailyStats.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-8 py-20 text-center text-stone-400 italic">No revenue data available yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'feedback' && (
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-serif font-bold text-stone-800 tracking-tight">Phản hồi khách hàng</h2>
            <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Dựa trên Sổ tay Hương vị</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {orders.filter(o => o.flavorNote).length > 0 ? orders.filter(o => o.flavorNote).map(order => (
              <div key={order.id} className="bg-white p-8 rounded-[2.5rem] border border-stone-100 shadow-sm hover:shadow-xl transition-all group">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-1">#{order.id} • {(order.user || 'guest').split('@')[0]}</p>
                    <div className="flex gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={`material-symbols-outlined text-sm ${i < order.flavorNote.rating ? 'text-amber-500' : 'text-stone-100'}`} style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] text-stone-300 font-medium">{order.date}</span>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                    <p className="text-xs text-stone-400 uppercase tracking-widest font-bold mb-2">Sản phẩm</p>
                    <p className="text-sm font-bold text-stone-800 line-clamp-1">{order.items}</p>
                  </div>
                  
                  <div className="p-6 bg-amber-50/30 rounded-[2rem] border border-amber-100/50 relative">
                     <span className="material-symbols-outlined absolute -top-3 -left-3 text-amber-200 text-4xl opacity-50">format_quote</span>
                     <p className="text-sm text-amber-900 font-medium leading-relaxed italic relative z-10">"{order.flavorNote.comment}"</p>
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full py-24 text-center bg-stone-50 rounded-[3rem] border border-stone-100">
                <p className="text-stone-400 italic">Chưa có đánh giá nào từ khách hàng.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-lg bg-stone-900/40 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-stone-100 flex justify-between items-center bg-stone-50" style={{ backdropFilter: 'blur(10px)' }}>
              <h3 className="text-2xl font-serif font-bold text-stone-900">
                {editingProduct ? 'Refine Product' : 'Create New Offering'}
              </h3>
              <button 
                onClick={handleCloseModal}
                className="w-10 h-10 rounded-full hover:bg-stone-200 flex items-center justify-center transition-colors text-stone-400"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-10 space-y-8">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Product Name</label>
                  <input 
                    required
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium"
                    placeholder="e.g. Panama Geisha"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Price (VNĐ)</label>
                  <input 
                    required
                    type="number"
                    min="0"
                    step="1000"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium"
                    placeholder="50000"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Image URL</label>
                <input 
                  name="imageURL"
                  value={formData.imageURL}
                  onChange={handleInputChange}
                  className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Roast Level</label>
                  <select 
                    name="roast"
                    value={formData.roast}
                    onChange={handleInputChange}
                    className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium appearance-none"
                  >
                    <option>Light Roast</option>
                    <option>Medium Roast</option>
                    <option>Dark Roast</option>
                    <option>N/A</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Category</label>
                  <select 
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium appearance-none"
                  >
                    <option value="Hot Classics">Hot Classics</option>
                    <option value="Cold Alchemy">Cold Alchemy</option>
                    <option value="Bakery & Pastries">Bakery & Pastries</option>
                    <option value="Trà & Trà Sữa">Trà & Trà Sữa</option>
                    <option value="Coffee Beans">Coffee Beans</option>
                    <option value="Brewing Gear">Brewing Gear</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input type="checkbox" name="isHidden" checked={!!formData.isHidden} onChange={handleInputChange} className="rounded" />
                  Ẩn sản phẩm (Hidden)
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input type="checkbox" name="isSecret" checked={!!formData.isSecret} onChange={handleInputChange} className="rounded" />
                  Secret Menu
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input type="checkbox" name="isSoldOut" checked={!!formData.isSoldOut} onChange={handleInputChange} className="rounded" />
                  Hết hàng (Sold Out)
                </label>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Short Description</label>
                <textarea 
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full bg-stone-50 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-stone-800 outline-none transition-all font-medium resize-none"
                  placeholder="Describe the flavor notes or features..."
                ></textarea>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 py-5 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-stone-400 border border-stone-100 hover:bg-stone-50 transition-all"
                >
                  Discard
                </button>
                <button 
                  type="submit"
                  disabled={savingProduct}
                  className="flex-[2] py-5 bg-stone-900 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-stone-800 transition-all shadow-xl active:scale-95 disabled:opacity-50"
                >
                  {savingProduct ? 'Saving...' : (editingProduct ? 'Save Changes' : 'Launch Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

