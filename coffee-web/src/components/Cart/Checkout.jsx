import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useOrders } from '../../context/OrderContext';

import { useCart } from '../../context/CartContext';

const Checkout = ({ items, onClearCart }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { addOrder } = useOrders();
  const { cartSubtotal, cartTotal, appliedReward, isCoffeeLover, cartWithGifts, discount } = useCart();
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [shippingForm, setShippingForm] = useState({
    firstName: currentUser?.fullName?.split(' ')[0] || '',
    lastName: currentUser?.fullName?.split(' ').slice(1).join(' ') || '',
    address: '',
    city: '',
    state: '',
    zipCode: ''
  });
  const [promoCode, setPromoCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [qrOrder, setQrOrder] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  
  const shipping = items.length > 0 ? 30000 : 0;
  const tax = Math.round(cartTotal * 0.08);
  const finalTotal = cartTotal + shipping + tax;

  const handleShippingChange = (e) => {
    const { name, value } = e.target;
    setShippingForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCompletePurchase = async (e) => {
    e.preventDefault();
    setError('');

    const invalidItem = items.find(item => !Number.isInteger(Number(item.productId || item.id)) || Number(item.productId || item.id) <= 0);
    if (invalidItem) {
      setError(`Sản phẩm "${invalidItem.name}" chưa đồng bộ mã sản phẩm trên hệ thống. Vui lòng xóa và chọn lại từ cửa hàng.`);
      return;
    }

    const payload = {
      items: items.map(item => ({
        productId: Number(item.productId || item.id),
        quantity: item.quantity,
        size: item.customization?.size || null,
        sugar: item.customization?.sugar || null,
        ice: item.customization?.ice || null,
        toppings: Array.isArray(item.customization?.toppings) ? item.customization.toppings : []
      })),
      shipping: {
        firstName: shippingForm.firstName.trim(),
        lastName: shippingForm.lastName.trim(),
        address: shippingForm.address.trim(),
        city: shippingForm.city.trim(),
        state: shippingForm.state.trim(),
        zipCode: shippingForm.zipCode.trim()
      },
      paymentMethod,
      useCoffeeLoverPerk: isCoffeeLover,
      promoCode: !isCoffeeLover && promoCode.trim() ? promoCode.trim() : null
    };

    setSubmitting(true);
    try {
      const createdOrder = await addOrder(payload);
      onClearCart();
      if (paymentMethod === 'qr_sepay' && createdOrder?.qrPayment) {
        setQrOrder(createdOrder);
      } else {
        alert(`Đặt hàng thành công (#${createdOrder.orderNumber || createdOrder.id})! Tổng thanh toán do hệ thống xác nhận: ${new Intl.NumberFormat('vi-VN').format(createdOrder.total)}đ.`);
        navigate('/my-orders');
      }
    } catch (err) {
      setError(err.message || 'Không thể hoàn tất đơn hàng. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (field, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  if (qrOrder?.qrPayment) {
    const { qrPayment } = qrOrder;
    return (
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-6 bg-stone-950/70 backdrop-blur-md animate-in fade-in duration-300">
        <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden border border-stone-200 max-h-[92vh] overflow-y-auto">
          <div className="p-6 md:p-8 bg-stone-900 text-white flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-amber-300 font-bold mb-1">SePay QR Bank Transfer</p>
              <h2 className="font-headline text-2xl font-bold">Quét mã QR thanh toán đơn #{qrOrder.orderNumber || qrOrder.id}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/my-orders')}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              title="Đóng"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 flex flex-col items-center justify-center">
              <img
                src={qrPayment.qrImageUrl}
                alt={`VietQR ${qrPayment.transferContent}`}
                className="w-full max-w-[260px] rounded-xl shadow-sm bg-white"
              />
              <p className="text-[11px] text-stone-500 mt-3 text-center">
                Mở app ngân hàng bất kỳ và quét mã QR. Số tiền &amp; nội dung sẽ tự động điền sẵn.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Ngân hàng / Chủ tài khoản</p>
                <p className="text-sm font-bold text-stone-800 mt-1">{qrPayment.bank || qrPayment.bankCode} • {qrPayment.accountName}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Số tài khoản Admin</p>
                  <p className="text-base font-bold text-stone-900 font-mono mt-0.5">{qrPayment.accountNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('account', qrPayment.accountNumber)}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-stone-700"
                >
                  {copiedField === 'account' ? 'Đã chép' : 'Copy'}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Số tiền thanh toán</p>
                  <p className="text-lg font-bold text-emerald-700 mt-0.5">
                    {new Intl.NumberFormat('vi-VN').format(qrPayment.amount)}đ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('amount', qrPayment.amount)}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-stone-700"
                >
                  {copiedField === 'amount' ? 'Đã chép' : 'Copy'}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-amber-700 font-bold">Nội dung chuyển khoản</p>
                  <p className="text-base font-bold text-amber-900 font-mono mt-0.5">{qrPayment.transferContent}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('content', qrPayment.transferContent)}
                  className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-amber-800"
                >
                  {copiedField === 'content' ? 'Đã chép' : 'Copy'}
                </button>
              </div>

              <p className="text-xs text-stone-500 leading-relaxed">
                Đơn hàng đang ở trạng thái <strong className="text-stone-800">pending</strong>. Admin sẽ kiểm tra giao dịch và xác nhận pha chế ngay sau khi nhận được tiền.
              </p>

              <button
                type="button"
                onClick={() => navigate('/my-orders')}
                className="w-full py-4 bg-stone-900 text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-stone-800 transition-all shadow-lg"
              >
                Tôi đã chuyển khoản • Xem My Orders
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-32 text-center">
        <h2 className="text-3xl font-headline text-primary mb-6">Your cart is empty</h2>
        <Link to="/shop" className="text-stone-800 underline underline-offset-4 font-bold">Return to Shop</Link>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-700">
      <div className="mb-12">
        <h1 className="font-headline text-4xl font-bold text-stone-800 mb-2">Checkout</h1>
        <p className="text-stone-500 font-body">Review your selection and complete your ritual.</p>
        
        {isCoffeeLover && (
          <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-left-4 duration-1000">
            <span className="material-symbols-outlined text-yellow-600 fill-1">workspace_premium</span>
            <p className="text-sm font-bold text-yellow-700 italic">Bạn đang tận hưởng đặc quyền của Nhà giả kim Coffee Lover!</p>
          </div>
        )}
      </div>

      <form onSubmit={handleCompletePurchase} className="grid grid-cols-1 lg:grid-cols-12 gap-16">
        {/* Left Column: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-12">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-3">
              <span className="material-symbols-outlined text-lg">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* Section: Shipping Information */}
          <section>
            <div className="flex items-center gap-3 mb-8">
              <span className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center font-bold text-sm">1</span>
              <h2 className="font-headline text-2xl text-stone-800">Shipping Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">First Name</label>
                <input required name="firstName" value={shippingForm.firstName} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="Elias" type="text"/>
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">Last Name</label>
                <input required name="lastName" value={shippingForm.lastName} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="Thorne" type="text"/>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">Address</label>
                <input required name="address" value={shippingForm.address} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="1242 Artisan Way, Suite 4" type="text"/>
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">City</label>
                <input required name="city" value={shippingForm.city} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="Portland" type="text"/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">State</label>
                  <input required name="state" value={shippingForm.state} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="OR" type="text"/>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">ZIP Code</label>
                  <input required name="zipCode" value={shippingForm.zipCode} onChange={handleShippingChange} className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="97201" type="text"/>
                </div>
              </div>
            </div>
          </section>

          {/* Section: Payment Method */}
          <section>
            <div className="flex items-center gap-3 mb-8">
              <span className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center font-bold text-sm">2</span>
              <h2 className="font-headline text-2xl text-stone-800">Payment Method</h2>
            </div>
            <div className="space-y-4">
              <div 
                className={`p-6 rounded-xl border-2 transition-all cursor-pointer ${paymentMethod === 'card' ? 'border-stone-800 bg-stone-50' : 'border-transparent bg-white'}`}
                onClick={() => setPaymentMethod('card')}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-stone-800">credit_card</span>
                    <span className="font-bold text-stone-800">Credit or Debit Card</span>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-4 ${paymentMethod === 'card' ? 'border-stone-800 bg-white' : 'border-stone-200 bg-stone-100'}`}></div>
                </div>
                {paymentMethod === 'card' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">Card Number</label>
                      <input className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="0000 0000 0000 0000" type="text"/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">Expiry Date</label>
                        <input className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="MM/YY" type="text"/>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold">CVV</label>
                        <input className="w-full bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all" placeholder="•••" type="password"/>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div 
                className={`p-6 rounded-xl border-2 transition-all cursor-pointer ${paymentMethod === 'wallet' ? 'border-stone-800 bg-stone-50' : 'border-transparent bg-white'}`}
                onClick={() => setPaymentMethod('wallet')}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-stone-400">account_balance_wallet</span>
                    <span className="font-medium text-stone-800">Digital Wallet</span>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-4 ${paymentMethod === 'wallet' ? 'border-stone-800 bg-white' : 'border-stone-200 bg-stone-100'}`}></div>
                </div>
              </div>

              <div 
                className={`p-6 rounded-xl border-2 transition-all cursor-pointer ${paymentMethod === 'qr_sepay' ? 'border-stone-800 bg-stone-50' : 'border-transparent bg-white'}`}
                onClick={() => setPaymentMethod('qr_sepay')}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-stone-800">qr_code_2</span>
                    <div>
                      <span className="font-bold text-stone-800 block">Chuyển khoản mã QR (SePay)</span>
                      <span className="text-xs text-stone-500">Quét mã QR chuyển khoản về tài khoản ngân hàng Admin</span>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-4 ${paymentMethod === 'qr_sepay' ? 'border-stone-800 bg-white' : 'border-stone-200 bg-stone-100'}`}></div>
                </div>
              </div>
            </div>
          </section>

          <button type="submit" disabled={submitting} className="w-full md:w-auto px-16 py-5 bg-stone-800 text-white font-bold rounded-lg shadow-xl hover:bg-stone-700 transition-all uppercase tracking-widest text-xs disabled:opacity-50">
            {submitting ? 'Processing Order...' : 'Complete Purchase'}
          </button>
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-stone-50 rounded-2xl p-8 sticky top-32 border border-stone-100">
            <h2 className="font-headline text-2xl text-stone-800 mb-8 font-bold">Order Summary</h2>
            
            <div className="space-y-6 mb-8 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
              {cartWithGifts.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="w-20 h-24 rounded-lg bg-white overflow-hidden flex-shrink-0 shadow-sm border border-stone-100">
                    <img className="w-full h-full object-cover" src={item.ImageURL || item.imageURL || item.imageUrl || item.image || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800'} alt={item.name} />
                  </div>
                  <div className="flex-grow">
                    <h3 className="font-bold text-stone-800 mb-1 text-sm">{item.name}</h3>
                    <p className="text-[10px] text-stone-400 mb-2 italic uppercase tracking-wider">{item.label}</p>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-stone-500 font-bold">Qty: {item.quantity}</span>
                      <span className="font-bold text-stone-800">{new Intl.NumberFormat('vi-VN').format(parseFloat(item.price) * item.quantity)}đ</span>
                    </div>
                  </div>
                </div>
              ))}
              
              {isCoffeeLover && (
                <div className="flex gap-4 p-3 bg-yellow-500/5 rounded-xl border border-yellow-500/10 animate-in zoom-in duration-500">
                  <div className="w-16 h-20 rounded-lg bg-white overflow-hidden flex-shrink-0 shadow-sm border border-stone-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-yellow-600 text-3xl">cookie</span>
                  </div>
                  <div className="flex-grow">
                    <h3 className="font-bold text-stone-800 mb-0.5 text-xs">Bánh quy bơ (Quà tặng)</h3>
                    <p className="text-[8px] text-yellow-600 font-bold uppercase tracking-widest">Coffee Lover Perk</p>
                    <div className="flex justify-between items-center text-[10px] mt-2">
                      <span className="text-stone-500">Qty: 1</span>
                      <span className="font-black text-yellow-600">FREE</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-stone-200 pt-8 space-y-4">
              <div className="flex justify-between text-stone-500">
                <span className="uppercase tracking-widest text-[10px] font-bold">Subtotal</span>
                <span className="font-bold text-stone-800">{new Intl.NumberFormat('vi-VN').format(cartSubtotal)}đ</span>
              </div>
              
              {appliedReward && (
                <div className="bg-primary/5 px-3 py-2 rounded-lg space-y-1">
                  <div className="flex justify-between text-primary">
                    <span className="uppercase tracking-widest text-[10px] font-bold">Reward: {appliedReward}</span>
                    <span className="font-bold">-{new Intl.NumberFormat('vi-VN').format(discount)}đ</span>
                  </div>
                  <p className="text-[8px] text-primary/60 font-bold uppercase tracking-tighter">
                    Đã áp dụng mã giảm giá từ Vòng quay may mắn!
                  </p>
                </div>
              )}

              <div className="flex justify-between text-stone-500">
                <span className="uppercase tracking-widest text-[10px] font-bold">Shipping</span>
                <span className="font-bold text-stone-800">{new Intl.NumberFormat('vi-VN').format(shipping)}đ</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span className="uppercase tracking-widest text-[10px] font-bold">Estimated Tax</span>
                <span className="font-bold text-stone-800">{new Intl.NumberFormat('vi-VN').format(tax)}đ</span>
              </div>
              <div className="flex justify-between items-end pt-6">
                <span className="font-headline text-2xl font-bold text-stone-800">Total</span>
                <span className="font-headline text-4xl font-bold text-stone-800">{new Intl.NumberFormat('vi-VN').format(finalTotal)}đ</span>
              </div>
            </div>

            <div className="mt-10">
              <div className="flex gap-2">
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="flex-grow bg-white border border-stone-200 rounded-lg px-4 py-3 focus:ring-1 focus:ring-stone-800 outline-none transition-all text-xs"
                  placeholder="PROMO CODE (e.g. RITUAL10)"
                  type="text"
                />
              </div>
            </div>

            <div className="mt-8 p-6 rounded-xl bg-stone-900 text-white flex gap-4">
              <span className="material-symbols-outlined text-stone-400" data-icon="eco">eco</span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Ritual Commitment</p>
                <p className="text-[10px] text-stone-400 leading-relaxed font-light">Roast-to-ship in 48 hours. Sustainable packaging used for all deliveries.</p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
