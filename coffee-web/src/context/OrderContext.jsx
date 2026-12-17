import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services';
import { useAuth } from './AuthContext';
import { parseBackendDate } from '../utils/dateUtils';

const OrderContext = createContext();

export const useOrders = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return context;
};

const normalizeOrder = (order) => {
  const parsedDate = parseBackendDate(order.createdAt || order.orderDate) || new Date();
  return {
    ...order,
    id: (order.id ?? order.orderId ?? order.orderNumber ?? '').toString(),
    user: order.userEmail || order.user || '',
    status: (order.status || 'pending').toLowerCase(),
    createdAt: parsedDate.toISOString(),
    date: parsedDate.toLocaleDateString('vi-VN'),
  };
};

export const OrderProvider = ({ children }) => {
  const { isLoggedIn, currentUser, refreshUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [notification, setNotification] = useState(null);

  const refreshOrders = useCallback(async () => {
    if (!isLoggedIn) {
      setOrders([]);
      setOrdersError('');
      return [];
    }

    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await api.getOrders();
      const normalized = Array.isArray(data) ? data.map(normalizeOrder) : [];
      setOrders(normalized);
      return normalized;
    } catch (error) {
      setOrdersError(error.message || 'Không thể tải danh sách đơn hàng.');
      return [];
    } finally {
      setOrdersLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    localStorage.removeItem('ritual_orders');
    if (isLoggedIn && currentUser?.id) {
      refreshOrders();
    } else {
      setOrders([]);
      setOrdersError('');
    }
  }, [isLoggedIn, currentUser?.id, refreshOrders]);

  const addOrder = async (orderPayload) => {
    const savedOrder = await api.createOrder(orderPayload);
    const normalized = normalizeOrder(savedOrder);
    setOrders((prev) => [normalized, ...prev]);

    await refreshUser();

    return normalized;
  };

  const updateStatus = async (orderId, newStatus) => {
    const updatedOrder = await api.updateOrderStatus(orderId, newStatus);
    const normalized = normalizeOrder(updatedOrder);

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId.toString()
          ? { ...order, ...normalized, itemList: order.itemList }
          : order
      )
    );

    if (normalized.status === 'ready' && normalized.user) {
      const userName = normalized.user.split('@')[0];
      setNotification({
        title: 'Order Ready!',
        message: `${userName} ơi, cafe của bạn đã pha xong rồi, mời bạn tới quầy nhận nhé!`,
        type: 'ai',
      });
    }

    if (normalized.status === 'completed' || normalized.status === 'cancelled') {
      await refreshUser();
    }

    return normalized;
  };

  const updateOrder = (orderId, updates) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, ...updates } : order))
    );
  };

  const deleteOrderByUser = (orderId) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, isDeletedByUser: true } : order
      )
    );
  };

  const clearNotification = () => setNotification(null);

  const resetOrders = () => {
    setOrders([]);
    localStorage.removeItem('ritual_orders');
    localStorage.setItem('ordersCount', '0');
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        ordersLoading,
        ordersError,
        refreshOrders,
        addOrder,
        updateStatus,
        updateOrder,
        deleteOrderByUser,
        resetOrders,
        notification,
        clearNotification,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};
