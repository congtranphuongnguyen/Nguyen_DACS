import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services';
import { useCart } from '../context/CartContext';

const normalizeCatalogItem = (p) => ({
  id: p.productId || p.id,
  productId: p.productId || p.id,
  name: p.productName || p.name || '',
  price: p.price || 0,
  image: p.ImageURL || p.imageURL || p.imageUrl || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=600',
  description: p.description || '',
  category: (p.CategoryName || p.category || '').toLowerCase(),
});

const AISommelier = () => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.getProducts()
      .then((data) => {
        if (active && Array.isArray(data)) {
          setCatalog(data.map(normalizeCatalogItem));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const questions = [
    {
      id: 1,
      text: "Khẩu vị ưu tiên của bạn là gì?",
      options: [
        { label: "Đắng Đậm Đà", value: "Đắng", icon: "bolt" },
        { label: "Chua Thanh Khiết", value: "Chua", icon: "eco" }
      ]
    },
    {
      id: 2,
      text: "Bạn cần một nguồn năng lượng thế nào?",
      options: [
        { label: "Mạnh Mẽ (High Caffeine)", value: "Mạnh", icon: "rocket_launch" },
        { label: "Nhẹ Nhàng (Balanced)", value: "Nhẹ", icon: "water_drop" }
      ]
    },
    {
      id: 3,
      text: "Bạn thích sự nguyên bản hay kết hợp?",
      options: [
        { label: "Cà Phê Đen Nguyên Bản", value: "Đen", icon: "palette" },
        { label: "Cà Phê Sữa Mượt Mà", value: "Sữa", icon: "opacity" }
      ]
    }
  ];

  const handleAnswer = (value) => {
    const newAnswers = [...answers, value];
    setAnswers(newAnswers);
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      setStep(3); // Result step
    }
  };

  const recommendation = useMemo(() => {
    if (step !== 3 || catalog.length === 0) return null;
    const [flavor, strength, prep] = answers;

    const findByName = (keyword) =>
      catalog.find((p) => p.name.toLowerCase().includes(keyword.toLowerCase()));

    let suggestedDrink, suggestedBeans;

    if (flavor === "Đắng" && strength === "Mạnh") {
      suggestedDrink = findByName('Espresso') || catalog.find(p => p.category !== 'coffee beans' && p.category !== 'brewing gear');
      suggestedBeans = findByName('The Obsidian') || catalog.find(p => p.category === 'coffee beans');
    } else if (flavor === "Chua" && strength === "Nhẹ") {
      suggestedDrink = findByName('Cold Brew') || catalog.find(p => p.category !== 'coffee beans' && p.category !== 'brewing gear');
      suggestedBeans = findByName('Ethiopia Yirgacheffe') || catalog.find(p => p.category === 'coffee beans');
    } else if (prep === "Sữa") {
      suggestedDrink = findByName('Cà phê sữa') || findByName('Latte') || catalog.find(p => p.category !== 'coffee beans' && p.category !== 'brewing gear');
      suggestedBeans = findByName('Morning Mist') || catalog.find(p => p.category === 'coffee beans');
    } else {
      suggestedDrink = findByName('Cà phê đen') || findByName('Espresso') || catalog.find(p => p.category !== 'coffee beans' && p.category !== 'brewing gear');
      suggestedBeans = findByName('Golden Hour') || catalog.find(p => p.category === 'coffee beans');
    }

    if (!suggestedDrink || !suggestedBeans) return null;
    return { drink: suggestedDrink, beans: suggestedBeans };
  }, [step, answers, catalog]);

  const handleTryNow = () => {
    if (recommendation) {
      addToCart(recommendation.drink);
      addToCart(recommendation.beans);
      navigate('/cart');
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#FAF9F6] pt-32 pb-24 px-6 md:px-12 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Mystical Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#4E342E] rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#3E2723] rounded-full blur-[120px] animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-4xl w-full relative z-10">
        {step < 3 ? (
          <div className="text-center space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#D4AF37] opacity-80">Alchemist Selection</p>
              <h1 className="font-headline text-4xl md:text-6xl font-bold italic tracking-tight leading-tight">
                {questions[step].text}
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {questions[step].options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleAnswer(opt.value)}
                  className="group relative p-12 bg-[#1A1A1A] border border-white/5 rounded-[3rem] overflow-hidden transition-all hover:border-[#D4AF37]/30 hover:bg-[#252525] hover:shadow-[0_0_50px_rgba(212,175,55,0.1)] active:scale-[0.98]"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#D4AF37]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <span className="material-symbols-outlined text-5xl mb-6 text-[#D4AF37] opacity-60 group-hover:opacity-100 transition-all scale-100 group-hover:scale-110">
                    {opt.icon}
                  </span>
                  <p className="font-headline text-2xl font-bold tracking-tight">{opt.label}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-center gap-2 mt-12">
              {questions.map((_, i) => (
                <div key={i} className={`h-1 rounded-full transition-all duration-500 ${i === step ? 'w-12 bg-[#D4AF37]' : 'w-4 bg-white/10'}`}></div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center space-y-16 animate-in fade-in zoom-in duration-1000">
            <div className="space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#D4AF37] mb-4">Discovery Complete</p>
              <h2 className="font-headline text-5xl md:text-7xl font-bold italic tracking-tighter">Gu Cafe của bạn là...</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 text-left">
              {/* Drink Result */}
              <div className="bg-[#1A1A1A] rounded-[3rem] p-10 border border-white/5 relative overflow-hidden group shadow-2xl">
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#D4AF37]/5 rounded-full blur-3xl group-hover:bg-[#D4AF37]/10 transition-all"></div>
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#D4AF37]/60 mb-6">Món Nước Hoàn Hảo</p>
                <div className="flex gap-8 items-center mb-8">
                  <div className="w-32 h-32 rounded-2xl overflow-hidden bg-black/40 shadow-inner">
                    <img src={recommendation.drink?.image} alt={recommendation.drink?.name} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" />
                  </div>
                  <div>
                    <h3 className="font-headline text-3xl font-bold mb-2 italic tracking-tight">{recommendation.drink?.name}</h3>
                    <p className="text-sm text-[#FAF9F6]/50 font-light leading-relaxed">{recommendation.drink?.description}</p>
                  </div>
                </div>
              </div>

              {/* Beans Result */}
              <div className="bg-[#1A1A1A] rounded-[3rem] p-10 border border-white/5 relative overflow-hidden group shadow-2xl">
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#4E342E]/10 rounded-full blur-3xl group-hover:bg-[#4E342E]/20 transition-all"></div>
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#D4AF37]/60 mb-6">Túi Cafe Phù Hợp</p>
                <div className="flex gap-8 items-center mb-8">
                  <div className="w-32 h-32 rounded-2xl overflow-hidden bg-black/40 shadow-inner">
                    <img src={recommendation.beans?.image} alt={recommendation.beans?.name} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" />
                  </div>
                  <div>
                    <h3 className="font-headline text-3xl font-bold mb-2 italic tracking-tight">{recommendation.beans?.name}</h3>
                    <p className="text-sm text-[#FAF9F6]/50 font-light leading-relaxed">{recommendation.beans?.description}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 justify-center pt-8">
              <button
                onClick={() => { setStep(0); setAnswers([]); }}
                className="px-12 py-5 rounded-2xl border border-white/10 font-bold text-[10px] uppercase tracking-widest hover:bg-white/5 transition-all"
              >
                Làm lại từ đầu
              </button>
              <button
                onClick={handleTryNow}
                className="px-12 py-5 rounded-2xl bg-[#D4AF37] text-black font-bold text-[10px] uppercase tracking-widest hover:bg-[#B8962E] transition-all shadow-[0_0_50px_rgba(212,175,55,0.3)] hover:scale-105 active:scale-95"
              >
                Thử ngay cặp đôi này
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Alchemist Quotes at bottom */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full text-center px-6">
        <p className="text-[9px] font-serif italic text-white/20 tracking-widest uppercase">
          "The secret of alchemy is not in the stone, but in the roast."
        </p>
      </div>
    </div>
  );
};

export default AISommelier;
