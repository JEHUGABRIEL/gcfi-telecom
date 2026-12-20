'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart, Package, ShoppingBag } from 'lucide-react';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import { useLang } from '@/shared/context/LanguageContext';
import type { Product } from '@/shared/types';
import { getProductPrice } from '../product-price';

type ProductCardProps = {
  product: Product;
  cart?: {
    onOrder: () => void;
    saved: boolean;
    onToggleWishlist: () => void;
  };
};

export default function ProductCard({ product, cart }: ProductCardProps) {
  const { t } = useLang();
  const card = useRef<HTMLElement>(null);
  const inView = useInView(card, { amount: 0.5, once: true });
  const href = `/boutique/${product.id}`;
  const discount = product.discount ?? 0;
  const price = getProductPrice(product);
  const orderLabel = t.home_page.products_order_cta;
  const orderClass = 'product-order-button inline-flex min-h-10 w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-bold';

  return (
    <article ref={card} data-in-view={inView}
      className="product-card relative isolate flex min-h-[21rem] min-w-0 items-end overflow-hidden rounded-2xl bg-slate-100 p-4 shadow-sm focus-within:ring-2 focus-within:ring-[var(--order-red)] dark:bg-slate-800">
      {product.image ? (
        <Image src={product.image} alt={product.name} fill
          className="-z-20 object-cover"
          sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          unoptimized={!product.image.includes('cloudinary') && !product.image.includes('unsplash')} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 -z-20 grid place-items-center">
          <Package className="size-16 text-slate-400 dark:text-slate-500" />
        </div>
      )}
      {cart && <Link href={href} aria-label={product.name} className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-none" />}
      <div className="product-card-info w-full space-y-2 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-black via-black/90 via-[36%] to-transparent to-[82%]" />
        {cart && (
          <button type="button" onClick={cart.onToggleWishlist} aria-pressed={cart.saved}
            aria-label={`${t.profile_page.my_wishlist} : ${product.name}`}
            className="product-card-control absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-white text-slate-800 hover:text-[var(--order-red)] aria-pressed:bg-[var(--order-red)] aria-pressed:text-white">
            <Heart aria-hidden="true" className={cart.saved ? 'size-4 fill-current' : 'size-4'} />
          </button>
        )}
        <h3 className="text-lg font-bold leading-tight wrap-anywhere">{product.name}</h3>
        <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold">
          {price.toLocaleString()} FCFA
          {discount > 0 && <del className="text-sm font-normal text-slate-300">{product.price.toLocaleString()} FCFA</del>}
        </p>
        {cart ? (
          <button type="button" onClick={cart.onOrder} className={`${orderClass} product-card-control relative z-20`}>
            <ShoppingBag aria-hidden="true" className="size-4" /> {orderLabel}
          </button>
        ) : (
          <Link href={href} aria-label={`${orderLabel} : ${product.name}`} className={`${orderClass} after:absolute after:inset-0`}>
            <ShoppingBag aria-hidden="true" className="size-4" /> {orderLabel}
          </Link>
        )}
      </div>
    </article>
  );
}
