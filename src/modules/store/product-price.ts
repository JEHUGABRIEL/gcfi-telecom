import type { Product } from '@/shared/types';

export function getProductPrice({ price, discount = 0 }: Pick<Product, 'price' | 'discount'>) {
  return discount > 0 ? Math.round(price * (1 - discount / 100)) : price;
}
