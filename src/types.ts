export type SizeOption = 'S' | 'M' | 'L' | 'XL';

export type CollectionCategory = 'jackets' | 'hoodies' | 'shirts' | 'bottoms';

export type CollectionFilter = 'all' | CollectionCategory;

export type RoutePath =
  | '/'
  | '/collection'
  | '/collection/all'
  | '/collection/jackets'
  | '/collection/hoodies'
  | '/collection/shirts'
  | '/collection/bottoms'
  | '/outfit'
  | '/new-arrivals'
  | '/best-sellers'
  | '/cart';

export type InfoModalKey =
  | 'contact'
  | 'shipping'
  | 'returns'
  | 'faq'
  | null;

export interface Product {
  id: number;
  docId?: string;
  name: string;
  sub: string;
  price: number;
  img: string;
  side?: string;
  back?: string;
  badge?: string;
  category: CollectionCategory;
  imgClassName?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  stock?: number;
  updatedAt?: Date | null;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipping'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: number;
  name: string;
  size: string;
  qty: number;
  price: number;
  img: string;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  customerName: string;
  wilaya: string;
  phone: string;
  deliveryType: 'desk' | 'home';
  status: OrderStatus;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  notes?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ProductFormInput {
  name: string;
  sub: string;
  price: number;
  img: string;
  side?: string;
  back?: string;
  badge?: string;
  category: CollectionCategory;
  stock: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
}

export interface OutfitPiece {
  role: string;
  name: string;
  price: number;
  img: string;
}

export interface Outfit {
  id: number;
  name: string;
  sub: string;
  modalSub: string;
  price: number;
  img: string;
  badge?: string;
  imgClassName?: string;
  pieces: OutfitPiece[];
}

export interface CartItem {
  id: number;
  productId?: number;
  name: string;
  sub: string;
  size: string;
  price: number;
  qty: number;
  img: string;
}

export interface CategorySlide {
  id: string;
  title: string;
  cta: string;
  route: RoutePath;
  img: string;
  alt: string;
  bgClassName: string;
}
