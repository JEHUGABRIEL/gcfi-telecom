'use client';

import BrushedTitle from '@/shared/components/ui/BrushedTitle';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ProductCard from './ProductCard';
import { getProductPrice } from '../product-price';
import { motion, AnimatePresence } from 'motion/react';
import { useAutoCarousel } from '@/shared/hooks/useAutoCarousel';
import Fuse from 'fuse.js';
import {
  ShoppingCart, Search, Filter, Star, ShoppingBag, X,
  Plus, Minus, Trash2, ArrowUpDown, TrendingUp, MessageSquare,
  AlertCircle, ChevronRight, ArrowRight, Server, Zap, Wifi
} from 'lucide-react';
import { Product, CartItem } from '@/shared/types';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '@/shared/context/AuthContext';
import { useLang } from '@/shared/context/LanguageContext';
import CatalogStatus from '@/shared/components/ui/CatalogStatus';
import { useNotifications } from '@/shared/context/NotificationContext';
import { supabase } from '@/shared/lib/supabase';
import { logError } from '@/shared/lib/supabase-helpers';
import { useProducts, useSaveCart } from '@/shared/lib/queries';
import { trackAddToCart, trackRemoveFromCart, trackBeginCheckout } from '@/shared/lib/ga-events';

const needsUnoptimized = (src: string | undefined | null) =>
  typeof src === 'string' && !src.includes('cloudinary') && !src.includes('unsplash');

function getSortOptions(t: any) {
  const opts = t.boutique.sort_options as unknown as string[];
  return [
    { label: opts[0], value: 'popularity' },
    { label: opts[1], value: 'price-asc' },
    { label: opts[2], value: 'price-desc' },
    { label: opts[3], value: 'rating' },
  ];
}

export default function StoreModule() {
  const { user, profile, requireAuth } = useAuth();
  const { t, lang } = useLang();
  const { addNotification } = useNotifications();
  const { data: allProducts = [], isPending, isLoadingError, refetch } = useProducts(lang);

  // Déduplication : si la DB a des doublons malgré le filtre langue, on garde le 1er
  const dedupedProducts = React.useMemo(() => {
    const seen = new Set<string>();
    return allProducts.filter(p => {
      const key = p.name?.toLowerCase().trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [allProducts]);

  const categories = React.useMemo(() =>
    ['Tous', ...Array.from(new Set(dedupedProducts.map(p => p.category).filter(Boolean)))],
    [dedupedProducts]
  );

  const [visibleCount, setVisibleCount] = React.useState(8);

  const SLIDES = React.useMemo(() =>
    (t.store_slides as unknown as any[]).map((s: any, i: number) => ({
      src: i === 0 ? '/team/475980817_1823719051736129_3598959440558530252_n.jpg'
        : ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=1600',
           'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=1600',
           'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1600',
           'https://images.unsplash.com/photo-1601445638532-1e3b7d10f63f?auto=format&fit=crop&q=80&w=1600'][i - 1],
      tag: s.tag,
      title: s.title,
      sub: s.sub,
    })),
    [t]
  );

  const heroCarousel = useAutoCarousel(SLIDES.length);
  const { index: heroSlide, reduceMotion } = heroCarousel;
  const [showPromoBanner, setShowPromoBanner] = React.useState(true);
  const promoProducts = React.useMemo(
    () => dedupedProducts.filter(p => p.is_promo || (p.discount ?? 0) > 0).slice(0, 4),
    [dedupedProducts]
  );
  const [wishlist, setWishlist] = React.useState<string[]>([]);
  // Hydratation : localStorage lu après montage uniquement pour éviter le mismatch SSR/client.
  React.useEffect(() => {
    try { setWishlist(JSON.parse(localStorage.getItem('wishlist') || '[]')); } catch { /* ignore */ }
  }, []);
  React.useEffect(() => { localStorage.setItem('wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  };

  const [searchQuery, setSearchQuery] = React.useState('');
  const [showSuggestions, setShowSuggestions] = React.useState(false);

  const fuse = React.useMemo(() => new Fuse(dedupedProducts, {
    keys: ['name', 'description', 'category'],
    threshold: 0.35,
    minMatchCharLength: 2,
  }), [dedupedProducts]);

  const suggestions = React.useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return [];
    return fuse.search(searchQuery).map(r => r.item).slice(0, 5);
  }, [searchQuery, fuse]);

  const [minPrice, setMinPrice] = React.useState(0);
  const [maxPrice, setMaxPrice] = React.useState(500000);
  const [selectedCategory, setSelectedCategory] = React.useState('Tous');
  const [sortBy, setSortBy] = React.useState('popularity');
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<string | null>(null);
  const [cart, setCart] = React.useState<CartItem[]>([]);

  // ✅ Charger le panier depuis Supabase si connecté
  React.useEffect(() => {
    if (!user) return;
    supabase.from('carts').select('items').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { if (data?.items?.length) setCart(data.items as CartItem[]); });
  }, [user?.id]);

  // ✅ Sauvegarder le panier dans Supabase (upsert direct sur la table carts)
  const saveCart = React.useCallback(async (items: CartItem[]) => {
    if (!user) return;
    try {
      await supabase.from('carts').upsert(
        { user_id: user.id, items, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' }
      );
    } catch { /* silencieux */ }
  }, [user?.id]);

  // ✅ Vider le panier en base après commande
  const clearCartInDB = React.useCallback(async () => {
    if (!user) return;
    try {
      await supabase.from('carts').upsert(
        { user_id: user.id, items: [], updated_at: new Date().toISOString() },
        { onConflict: 'user_id' }
      );
    } catch { /* silencieux */ }
  }, [user?.id]);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [toast, setToast] = React.useState<{ name: string; type: 'add' | 'remove' } | null>(null);
  const [cartBump, setCartBump] = React.useState(false);
  const loaderRef = React.useRef<HTMLDivElement>(null);
  const toastTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const bumpTimer  = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (bumpTimer.current)  clearTimeout(bumpTimer.current);
  }, []);

  const filteredProducts = React.useMemo(() => {
    let result = dedupedProducts;
    if (searchQuery.trim()) result = fuse.search(searchQuery).map(r => r.item);
    result = result.filter(p =>
      getProductPrice(p) >= minPrice && getProductPrice(p) <= maxPrice &&
      (selectedCategory === 'Tous' || p.category === selectedCategory)
    );
    return [...result].sort((a, b) => {
      if (sortBy === 'price-asc') return getProductPrice(a) - getProductPrice(b);
      if (sortBy === 'price-desc') return getProductPrice(b) - getProductPrice(a);
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return (b.popularity || 0) - (a.popularity || 0);
    });
  }, [dedupedProducts, searchQuery, minPrice, maxPrice, selectedCategory, sortBy, fuse]);

  const hasMore = visibleCount < filteredProducts.length;

  React.useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) setVisibleCount(prev => Math.min(prev + 4, filteredProducts.length));
    }, { threshold: 0.1 });
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, filteredProducts.length]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const ex = prev.find(i => i.id === product.id);
      const next = ex ? prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
                      : [...prev, { ...product, quantity: 1 }];
      saveCart(next);
      return next;
    });
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: getProductPrice(product),
      quantity: 1,
      category: product.category,
    });
    setToast({ name: product.name, type: 'add' });
    setCartBump(true);
    if (bumpTimer.current)  clearTimeout(bumpTimer.current);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    bumpTimer.current  = setTimeout(() => setCartBump(false), 300);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const orderProduct = (product: Product) => {
    addToCart(product);
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    const item = cart.find(i => i.id === productId);
    if (item) {
      trackRemoveFromCart({
        id: item.id,
        name: item.name,
        price: getProductPrice(item),
        category: item.category,
      });
      setToast({ name: item.name, type: 'remove' });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 3000);
    }
    setCart(prev => {
      const next = prev.filter(i => i.id !== productId);
      saveCart(next);
      return next;
    });
    setCartBump(true);
    if (bumpTimer.current) clearTimeout(bumpTimer.current);
    bumpTimer.current = setTimeout(() => setCartBump(false), 300);
    setItemToDelete(null);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    requireAuth(async () => {
      const orderItems = cart.map(item => ({ ...item, price: getProductPrice(item), discount: 0 }));
      const itemsList = orderItems.map(i => `- ${i.name} (x${i.quantity}) : ${(i.price * i.quantity).toLocaleString()} FCFA`).join('\n');
      const total = cartTotal.toLocaleString();
      const userName = profile?.full_name || 'Client';
      const message = `Bonjour GCFI, je suis ${userName}. Commande :\n\n${itemsList}\n\n*Total : ${total} FCFA*`;
      try {
        if (user) {
          const { error: orderError } = await supabase.from('orders').insert([{
            customer_id: user.id,
            customer_email: user.email,
            total: cartTotal,
            items: orderItems,
            status: 'En préparation'
          }]);
          if (!orderError) {
            addNotification({ title: t.admin_page.notif_order_placed, message: t.admin_page.notif_order_placed_msg, type: 'order' });
          }
        }
      } catch (err) { logError('StoreModule/checkout', err); }
      trackBeginCheckout({
        items: orderItems.map(i => ({
          id: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          category: i.category,
        })),
        total: cartTotal,
      });
      window.open(`https://wa.me/23672727208?text=${encodeURIComponent(message)}`, '_blank');
      setCart([]); setIsCartOpen(false); clearCartInDB();
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      const next = prev.map(item =>
        item.id === productId ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      );
      saveCart(next);
      return next;
    });
  };

  const cartTotal = cart.reduce((sum, i) => sum + getProductPrice(i) * i.quantity, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">

      {/* ── Hero slideshow ── */}
      <div className="relative h-[50vh] min-h-[360px] overflow-hidden" {...heroCarousel.interactionProps}>

        <AnimatePresence mode="sync">
          <motion.div key={heroSlide}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.15, ease: "easeInOut" }} className="absolute inset-0">
            <Image src={SLIDES[heroSlide].src} alt={SLIDES[heroSlide].tag}
              fill className="object-cover" sizes="100vw" priority
              unoptimized={SLIDES[heroSlide].src.startsWith('/')} />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/80" />
        <div className="relative h-full flex flex-col items-center justify-center text-center px-4 pt-16">
          <AnimatePresence mode="wait">
            <motion.div key={heroSlide}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduceMotion ? 0 : -12 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeInOut" }} className="flex flex-col items-center">
              <span className="inline-block px-4 py-1.5 bg-white/15 backdrop-blur-sm border border-white/20 rounded-full text-xs font-black uppercase tracking-widest text-white mb-4">
                {SLIDES[heroSlide].tag}
              </span>
              <h1 className="title-brush-on-black text-4xl md:text-5xl font-black text-white mb-4 leading-tight max-w-3xl">
                <BrushedTitle title={SLIDES[heroSlide].title} />
              </h1>
              <p className="text-white/80 max-w-xl">{SLIDES[heroSlide].sub}</p>
            </motion.div>
          </AnimatePresence>
          <motion.a href="#products" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduceMotion ? 0 : 0.5 }}
            className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-[#C1272D] text-white rounded-xl font-bold text-sm hover:bg-red-600 transition-all shadow-lg">
            {t.boutique.explore_cta} <ArrowRight className="w-4 h-4" />
          </motion.a>
        </div>
      </div>

    <section id="products" className="py-8 bg-white dark:bg-slate-900 transition-colors">
      {/* ── Bannière Produits en Promotion ──────────────────── */}
      <AnimatePresence>
        {showPromoBanner && promoProducts.length > 0 && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="mx-4 mb-8 max-w-7xl sm:mx-6 lg:mx-8 xl:mx-auto"
          >
            <div className="bg-gradient-to-r from-[var(--accent)] to-slate-900 rounded-3xl shadow-2xl overflow-hidden">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                {/* Images produits */}
                <div className="hidden sm:flex gap-2 shrink-0">
                  {promoProducts.slice(0, 3).map(p => (
                    <div key={p.id} className="w-16 h-16 rounded-xl overflow-hidden bg-white/10 shrink-0 relative">
                      {p.image && <Image src={p.image} alt={p.name} fill className="object-cover" sizes="64px"
                        unoptimized={needsUnoptimized(p.image)} />}
                    </div>
                  ))}
                </div>
                {/* Texte */}
                <div className="min-w-36 flex-1">
                  <p className="text-white font-black text-sm uppercase tracking-widest">
                    {t.boutique.promos_title}
                  </p>
                  <p className="text-white/70 text-xs mt-0.5">
                    {promoProducts.length} {t.boutique.promos_subtitle}{(promoProducts.length > 1 ? 's' : '')}
                  </p>
                </div>
                {/* CTA */}
                <div className="flex items-center gap-2 shrink-0">
                  <Link href={`/boutique/${promoProducts[0].id}`}
                    className="bg-white text-[var(--accent)] text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-2xl hover:bg-red-50 transition-colors whitespace-nowrap"
                  >
                    {t.boutique.promos_cta}
                  </Link>
                  <button type="button" aria-label={t.common.close} onClick={() => setShowPromoBanner(false)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2"><BrushedTitle title={t.boutique.title} /></h2>
            <p className="text-slate-500 dark:text-slate-400">{t.boutique.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              <Filter className="w-4 h-4" /> {t.boutique.filter_btn}
            </button>
            <motion.button onClick={() => setIsCartOpen(true)}
              animate={cartBump ? { scale: [1, 1.2, 1] } : {}}
              className="relative flex items-center gap-2 px-4 py-2.5 bg-[var(--accent)] rounded-2xl text-sm font-bold text-white shadow-lg shadow-[var(--accent)]/20 hover:bg-[var(--accent-hover)] transition-colors">
              <ShoppingCart className="w-4 h-4" />
              {t.boutique.cart}
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-[10px] font-black flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input type="text" placeholder={t.boutique.placeholder}
            value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setShowSuggestions(true); }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all" />
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full mt-2 left-0 right-0 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 z-20 overflow-hidden">
              {suggestions.map(s => (
                <button key={s.id} onMouseDown={() => { setSearchQuery(s.name); setShowSuggestions(false); }}
                  className="w-full px-4 py-3 text-left text-sm flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <Image src={s.image} alt={s.name} width={40} height={40} className="rounded-xl object-cover"
                    unoptimized={needsUnoptimized(s.image)} />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-[var(--accent)] font-bold">{getProductPrice(s).toLocaleString()} FCFA</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filters */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-8">
              <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">{t.boutique.filter_category}</label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                      <button key={cat} onClick={() => setSelectedCategory(cat)}
                        className={cn("px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                          selectedCategory === cat ? "bg-[var(--accent)] text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100")}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">{t.boutique.filter_price} {maxPrice.toLocaleString()} FCFA</label>
                  <input type="range" min="0" max="500000" step="5000" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">{t.boutique.sort}</label>
                  <div className="flex flex-wrap gap-2">
                    {getSortOptions(t).map(opt => (
                      <button key={opt.value} onClick={() => setSortBy(opt.value)}
                        className={cn("px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all",
                          sortBy === opt.value ? "bg-[var(--accent)] text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300")}>
                        <ArrowUpDown className="w-3 h-3" /> {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Products — grouped by category when "Tous" selected, flat grid otherwise */}
        {isPending ? (
          <CatalogStatus state="loading" />
        ) : isLoadingError ? (
          <CatalogStatus state="error" onRetry={() => { void refetch(); }} />
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-16 h-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-bold">{t.boutique.empty}</p>
          </div>
        ) : selectedCategory !== 'Tous' ? (
          /* ── Catégorie unique : grille classique ── */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.slice(0, visibleCount).map((product) => (
              <ProductCard key={product.id} product={product}
                cart={{ saved: wishlist.includes(product.id), onToggleWishlist: () => toggleWishlist(product.id), onOrder: () => orderProduct(product) }} />
            ))}
          </div>
        ) : (
          /* ── Toutes catégories : regroupées ── */
          <div className="space-y-14">
            {Array.from(
              filteredProducts.reduce((map, p) => {
                const cat = p.category || 'Autres';
                if (!map.has(cat)) map.set(cat, []);
                map.get(cat)!.push(p);
                return map;
              }, new Map<string, typeof filteredProducts>())
            ).map(([cat, items]) => (
              <div key={cat}>
                {/* Category header */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
                  <span className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 shrink-0">
                    {cat}
                  </span>
                  <div className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product}
                      cart={{ saved: wishlist.includes(product.id), onToggleWishlist: () => toggleWishlist(product.id), onOrder: () => orderProduct(product) }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {hasMore && <div ref={loaderRef} className="flex justify-center mt-10">
          <div className="w-8 h-8 border-4 border-slate-100 dark:border-slate-800 border-t-[var(--accent)] rounded-full animate-spin" />
        </div>}
      </div>

      {/* Cart Modal */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-end">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30 }}
              className="relative w-full max-w-sm h-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{t.boutique.cart_title} <span className="text-[var(--accent)]">({cartCount})</span></h3>
                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <ShoppingBag className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-4" />
                    <p className="text-slate-500 font-bold">{t.boutique.cart_empty}</p>
                  </div>
                ) : cart.map(item => (
                  <div key={item.id} className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} width={64} height={64} className="rounded-xl object-cover"
                        unoptimized={needsUnoptimized(item.image)} />
                    ) : (
                      <ShoppingBag aria-hidden="true" className="mx-4 size-8 shrink-0 text-slate-400" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{item.name}</p>
                      <p className="text-[var(--accent)] font-black text-sm">{(getProductPrice(item) * item.quantity).toLocaleString()} FCFA</p>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQuantity(item.id, -1)} className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                        <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                      </div>
                      <button onClick={() => setItemToDelete(item.id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
              {cart.length > 0 && (
                <div className="p-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between mb-4">
                    <span className="font-bold text-slate-900 dark:text-white">{t.boutique.total}</span>
                    <span className="font-black text-[var(--accent)]">{cartTotal.toLocaleString()} FCFA</span>
                  </div>
                  <button onClick={handleCheckout} className="w-full bg-[var(--accent)] text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-[var(--accent)]/20 flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)]">
                    <MessageSquare className="w-4 h-4" /> {t.boutique.checkout_whatsapp}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {itemToDelete && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setItemToDelete(null)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="relative bg-white dark:bg-slate-800 rounded-3xl p-8 text-center shadow-2xl max-w-sm w-full">
              <AlertCircle className="w-12 h-12 text-[var(--accent)] mx-auto mb-4" />
              <h3 className="font-black text-slate-900 dark:text-white mb-2">{t.boutique.remove_confirm}</h3>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setItemToDelete(null)} className="flex-1 py-3 rounded-2xl font-black text-xs uppercase bg-slate-100 dark:bg-slate-700">{t.boutique.cancel}</button>
                <button onClick={() => removeFromCart(itemToDelete)} className="flex-1 py-3 rounded-2xl font-black text-xs uppercase bg-[var(--accent)] text-white">{t.boutique.remove_btn}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            className={cn("fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border",
              toast.type === 'add' ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-700 dark:border-slate-200"
                                   : "bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-400 border-red-100 dark:border-red-800")}>
            {toast.type === 'add' ? <ChevronRight className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
            <span className="text-sm font-bold">{toast.type === 'add' ? `${toast.name} ${t.boutique.toast_added}` : `${toast.name} ${t.boutique.toast_removed}`}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
    </div>
  );
}
