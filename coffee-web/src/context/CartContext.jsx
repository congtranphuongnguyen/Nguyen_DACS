import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUI } from './UIContext';
import { useAuth } from './AuthContext';
import { api } from '../services';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const { currentUser, isLoggedIn, authLoading } = useAuth();
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { showToast } = useUI();

  const totalPurchased = currentUser?.totalOrders ?? 0;
  const isCoffeeLover = !authLoading && isLoggedIn && (!!currentUser?.isCoffeeLover || totalPurchased >= 5);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const hasLegacyItem = cart.some((item) => {
      const n = Number(item.productId || item.id);
      return !Number.isInteger(n) || n <= 0;
    });
    if (!hasLegacyItem) return;

    let active = true;
    api.getProducts()
      .then((catalog) => {
        if (!active || !Array.isArray(catalog)) return;
        setCart((prev) =>
          prev
            .map((item) => {
              const n = Number(item.productId || item.id);
              if (Number.isInteger(n) && n > 0) return item;
              const itemName = (item.name || item.productName || '').trim().toLowerCase();
              const matched = catalog.find(
                (p) => (p.productName || p.name || '').trim().toLowerCase() === itemName
              );
              if (!matched) return null;
              const realId = matched.productId || matched.id;
              return {
                ...item,
                id: realId,
                productId: realId,
                name: matched.productName || matched.name,
                price: matched.price,
              };
            })
            .filter(Boolean)
        );
      })
      .catch(() => {});

    return () => { active = false; };
  }, [cart]);

  const addToCart = (product) => {
    const numericId = Number(product.productId || product.id);
    const normalizedId = Number.isInteger(numericId) && numericId > 0 ? numericId : product.id;
    const normalizedProduct = {
      ...product,
      id: normalizedId,
      productId: normalizedId,
      name: product.name || product.productName,
      image: product.image || product.ImageURL || product.imageURL || product.imageUrl,
    };

    setCart(prev => {
      const existingItemIndex = prev.findIndex(item =>
        item.id === normalizedProduct.id &&
        JSON.stringify(item.customization || null) === JSON.stringify(normalizedProduct.customization || null)
      );

      if (existingItemIndex > -1) {
        const newCart = [...prev];
        newCart[existingItemIndex] = {
          ...newCart[existingItemIndex],
          quantity: newCart[existingItemIndex].quantity + 1
        };
        return newCart;
      }
      return [...prev, { ...normalizedProduct, quantity: 1 }];
    });
    showToast(`${normalizedProduct.name} added to cart!`);
  };

  const removeFromCart = (productId, customization = null) => {
    setCart(prev => prev.filter(item => {
      const matchesId = item.id === productId;
      const matchesCustomization = JSON.stringify(item.customization || null) === JSON.stringify(customization || null);
      return !(matchesId && matchesCustomization);
    }));
  };

  const updateQuantity = (productId, delta, customization = null) => {
    setCart(prev => prev.map(item => {
      const matchesId = item.id === productId;
      const matchesCustomization = JSON.stringify(item.customization || null) === JSON.stringify(customization || null);
      if (matchesId && matchesCustomization) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('activeReward');
    localStorage.removeItem('discountRate');
    localStorage.removeItem('hasSpun');
  };

  const toggleCart = (open) => {
    setIsCartOpen(open !== undefined ? open : !isCartOpen);
  };

  const cartSubtotal = cart.reduce((sum, item) => {
    const priceStr = typeof item.price === 'string' ? item.price : (item.price ?? 0).toString();
    const cleanPrice = parseFloat(priceStr.replace(/\./g, '').replace(/[^0-9.-]+/g, '')) || 0;
    return sum + (cleanPrice * item.quantity);
  }, 0);

  // Display preview only; authoritative discount & total are computed on the server
  const discount = isCoffeeLover ? Math.round(cartSubtotal * 0.1) : 0;
  const cartTotal = Math.max(0, cartSubtotal - discount);

  const cartWithGifts = isCoffeeLover && cart.length > 0
    ? [...cart, { id: 'gift-cookie', name: 'Bánh Quy Bơ (Quà tặng)', price: 0, quantity: 1, image: 'https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&q=80&w=800', label: 'Coffee Lover Perk' }]
    : cart;

  return (
    <CartContext.Provider value={{
      cart,
      cartWithGifts,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      toggleCart,
      cartCount: cartWithGifts.reduce((sum, item) => sum + item.quantity, 0),
      cartSubtotal,
      cartTotal,
      appliedReward: isCoffeeLover ? 'Coffee Lover 10%' : null,
      isCoffeeLover,
      freeGift: isCoffeeLover ? 'Bánh Quy Bơ (Quà tặng)' : null,
      discount
    }}>
      {children}
    </CartContext.Provider>
  );
};
