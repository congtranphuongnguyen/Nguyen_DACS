import React, { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { api } from '../../services';

const normalizeShopProduct = (p) => ({
  id: p.productId || p.id,
  productId: p.productId || p.id,
  name: p.productName || p.name,
  price: p.price,
  label: p.label || p.CategoryName || p.category || '',
  roast: p.roast || p.roastLevel || 'N/A',
  region: p.region || 'N/A',
  category: p.CategoryName || p.category || '',
  description: p.description || '',
  image: p.ImageURL || p.imageURL || p.imageUrl || p.image || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800',
  isSoldOut: !!p.isSoldOut,
  isSingleOrigin: !!p.isSingleOrigin,
  roastDate: p.roastDate,
});

const ProductList = ({ sortBy, selectedRoasts, selectedRegions, searchQuery, onResetFilters, currentPage }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getProducts();
        if (active) {
          setProducts(Array.isArray(data) ? data.map(normalizeShopProduct) : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Không thể tải danh sách sản phẩm.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProducts();
    return () => { active = false; };
  }, []);

  const targetCategory = currentPage === 1 ? 'coffee beans' : 'brewing gear';

  const filteredProducts = products.filter(product => {
    const cat = (product.category || '').toLowerCase();
    if (currentPage === 1) {
      if (cat !== 'coffee beans' && cat !== 'beans' && cat !== 'bakery & pastries') return false;
    } else {
      if (cat !== targetCategory && cat !== 'gear') return false;
    }

    const roastMatch = selectedRoasts.length === 0 || selectedRoasts.includes(product.roast);
    const regionMatch = selectedRegions.length === 0 ||
      selectedRegions.some(r => (product.region || '').toLowerCase().includes(r.toLowerCase()));

    const searchLower = searchQuery.toLowerCase();
    const searchMatch = searchQuery === '' ||
      product.name.toLowerCase().includes(searchLower) ||
      (product.roast && product.roast.toLowerCase().includes(searchLower)) ||
      (product.region && product.region.toLowerCase().includes(searchLower));

    return roastMatch && regionMatch && searchMatch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low-high') {
      return parseFloat(a.price) - parseFloat(b.price);
    }
    if (sortBy === 'price-high-low') {
      return parseFloat(b.price) - parseFloat(a.price);
    }
    return 0;
  });

  const handleResetClick = () => {
    if (onResetFilters) {
      onResetFilters();
    }
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <section className="flex-1 py-24 text-center text-stone-500">
        Đang tải sản phẩm từ hệ thống...
      </section>
    );
  }

  if (error) {
    return (
      <section className="flex-1 py-16 text-center text-red-600 bg-red-50 rounded-3xl border border-red-100 p-8">
        {error}
      </section>
    );
  }

  return (
    <section className="flex-1">
      {sortedProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16 transition-all duration-500">
          {sortedProducts.map((product) => (
            <div
              key={product.id}
              className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both"
            >
              <ProductCard {...product} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 px-8 bg-stone-50 rounded-[40px] border border-stone-100 animate-in fade-in zoom-in duration-700">
          <div className="w-24 h-24 bg-white shadow-sm rounded-full flex items-center justify-center mx-auto mb-8 animate-bounce transition-all duration-1000">
            <span className="material-symbols-outlined text-stone-300 text-5xl">inventory_2</span>
          </div>
          <h3 className="text-2xl font-headline font-bold text-stone-800 mb-4 tracking-tight leading-snug">Rất tiếc, chúng tôi không tìm thấy lựa chọn này.</h3>
          <p className="text-stone-500 italic max-w-md mx-auto leading-relaxed text-base font-sans font-medium">
            Hãy thử từ khóa khác nhé! Chúng tôi vẫn còn rất nhiều hành trình hương vị khác đang chờ bạn khám phá.
          </p>

          <button
            onClick={handleResetClick}
            className="mt-10 px-10 py-5 bg-stone-800 text-white rounded-2xl text-sm font-bold hover:bg-stone-700 transition-all hover:shadow-xl hover:-translate-y-1 active:scale-95 flex items-center gap-2 mx-auto"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            RESET FILTERS
          </button>
        </div>
      )}
    </section>
  );
};

export default ProductList;
