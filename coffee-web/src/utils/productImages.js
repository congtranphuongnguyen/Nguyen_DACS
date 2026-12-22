export const LOCAL_FALLBACK_ESPRESSO = '/images/espresso.jpg';
export const LOCAL_FALLBACK_LATTE = '/images/latte-art.jpg';
export const LOCAL_FALLBACK_TEA = '/images/peach-tea.jpg';

const CURATED_PRODUCT_IMAGES = {
  'espresso alchemist': 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600&auto=format&fit=crop',
  'espresso đen đá': 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600&auto=format&fit=crop',
  'espresso sữa đá': 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=600&auto=format&fit=crop',
  'cà phê đen': 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600&auto=format&fit=crop',
  'cà phê sữa': 'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600&auto=format&fit=crop',
  'bạc xỉu': 'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600&auto=format&fit=crop',
  'cold brew cam sả': 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600&auto=format&fit=crop',
  'cold brew': 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600&auto=format&fit=crop',
  'latte nghệ thuật': 'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600&auto=format&fit=crop',
  'latte': 'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600&auto=format&fit=crop',
  'matcha latte': 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?q=80&w=600&auto=format&fit=crop',
  'trà đào đá xay': LOCAL_FALLBACK_TEA,
  'butter croissant': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&q=80&w=600',
  'chocolate muffin': 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=600',
};

const isInvalidPlaceholderUrl = (url) => {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('hero.png') ||
    lower.includes('vite.svg') ||
    lower.includes('react.svg') ||
    lower.startsWith('src/assets/')
  );
};

export const getFallbackImage = (product) => {
  const name = (product?.productName || product?.name || '').toLowerCase();
  const category = (product?.categoryName || product?.CategoryName || product?.category || '').toLowerCase();

  if (category.includes('trà') || name.includes('trà') || name.includes('matcha')) {
    return LOCAL_FALLBACK_TEA;
  }

  if (
    name.includes('latte') ||
    name.includes('bạc xỉu') ||
    name.includes('sữa') ||
    product?.isSecret ||
    product?.IsSecret
  ) {
    return LOCAL_FALLBACK_LATTE;
  }

  return LOCAL_FALLBACK_ESPRESSO;
};

export const resolveProductImage = (product) => {
  const candidate =
    product?.imageUrl ||
    product?.imageURL ||
    product?.ImageURL ||
    product?.image;

  if (!isInvalidPlaceholderUrl(candidate)) {
    return candidate.trim();
  }

  const normalizedName = (product?.productName || product?.name || '').trim().toLowerCase();
  if (normalizedName && CURATED_PRODUCT_IMAGES[normalizedName]) {
    return CURATED_PRODUCT_IMAGES[normalizedName];
  }

  return getFallbackImage(product);
};

export const handleProductImageError = (event, product) => {
  const img = event?.currentTarget;
  if (!img || img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.onerror = null;
  img.src = getFallbackImage(product);
};

