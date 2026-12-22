import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getLocalShippingFees,
  subscribeLocalStore,
  type ShippingFees,
} from '../services/localStoreService';
import type { InfoModalKey, RoutePath } from '../types';

interface FooterProps {
  variant?: 'home' | 'compact';
  currentRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  onOpenInfo: (key: InfoModalKey) => void;
}

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; subtitle: string; points: string[] }
> = {
  contact: {
    title: 'CONTACT US',
    subtitle: 'فريق خدمة عملاء NOVERA في خدمتكم طوال أيام الأسبوع',
    points: [
      'ساعات العمل: من السبت إلى الخميس، 09:00 – 20:00',
      'البريد الإلكتروني: care@novera-store.dz',
      'تأكيد الطلبات يتم هاتفياً خلال 24 ساعة من تسجيل الطلب.',
    ],
  },
  shipping: {
    title: 'SHIPPING',
    subtitle: 'التوصيل السريع متوفر إلى 58 ولاية جزائرية',
    points: [
      'مدة التسليم المتوقعة: 24 إلى 72 ساعة حسب الولاية.',
      'الدفع عند الاستلام بعد معاينة الطلب.',
    ],
  },
  returns: {
    title: 'RETURNS',
    subtitle: 'سياسة الاستبدال والاسترجاع المبسطة',
    points: [
      'يمكنك استبدال المقاس خلال 7 أيام من تاريخ الاستلام.',
      'يجب أن تكون القطعة بحالتها الأصلية مع البطاقة والغلاف.',
      'الاستبدال يتم عبر نفس شركة التوصيل بكل سهولة.',
    ],
  },
  faq: {
    title: 'FAQ',
    subtitle: 'الأسئلة الشائعة حول الطلب والمقاسات',
    points: [
      'كيف أختار المقاس المناسب؟ جميع القطع متوفرة بمقاسات S / M / L / XL بقصة عصرية مريحة.',
      'هل يمكنني شراء الإطلالة كاملة؟ نعم، من صفحة الإطلالات المنسقة يمكنك إضافة الطقم كاملاً أو قطعة بقطعة.',
      'هل الدفع إلكتروني؟ الدفع يتم نقداً عند الاستلام في جميع الولايات.',
    ],
  },
};

export function Footer({ variant = 'compact', currentRoute, onNavigate, onOpenInfo }: FooterProps) {
  const allShopLinks: { label: string; route: RoutePath }[] = [
    { label: 'Home', route: '/' },
    { label: 'New Arrivals', route: '/new-arrivals' },
    { label: 'Collection', route: '/collection/all' },
    { label: 'Outfits', route: '/outfit' },
    { label: 'Best Sellers', route: '/best-sellers' },
    { label: 'Cart', route: '/cart' },
  ];
  const shopLinks = allShopLinks.filter((link) =>
    variant === 'home' ? link.route !== '/' : link.route !== currentRoute,
  );

  if (variant === 'home') {
    return (
      <footer
        dir="ltr"
        className="cv-auto-section w-full bg-dark-surface-container-low/90 backdrop-blur-sm text-dark-on-surface border-t border-dark-outline-variant px-page-margin md:px-6 lg:px-8 pt-section pb-gutter-xl"
      >
        <div className="max-w-md md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto w-full flex flex-col gap-gutter-xl">
        <div className="flex flex-col items-center text-center gap-gutter-xs">
          <span
            style={{ fontFamily: "'Cinzel', serif" }}
            className="text-headline-lg-mobile tracking-widest text-dark-on-surface"
          >
            NOVERA
          </span>
          <p className="text-label-sm text-dark-on-surface-variant">THE MODERN MAN.</p>
        </div>

        <hr className="border-0 border-t border-dark-outline-variant" />

        <div className="flex flex-col md:grid md:grid-cols-3 gap-gutter-lg md:gap-8 text-right items-end md:items-start md:text-center">
          <div className="flex flex-col gap-gutter-xs items-end md:items-center">
            <h2 className="text-label-lg text-dark-on-surface">SHOP</h2>
            <nav
              aria-label="Shop links"
              className="flex flex-wrap justify-end md:justify-center items-center gap-x-gutter-sm gap-y-gutter-xs text-body-sm text-dark-on-surface-variant"
            >
              {shopLinks.map((link, idx) => (
                <span key={link.route} className="inline-flex items-center gap-gutter-sm">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onNavigate(link.route)}
                    className="hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-gutter-xs items-end md:items-center">
            <h2 className="text-label-lg text-dark-on-surface">CUSTOMER CARE</h2>
            <nav
              aria-label="Customer care links"
              className="flex flex-wrap justify-end md:justify-center items-center gap-x-gutter-sm gap-y-gutter-xs text-body-sm text-dark-on-surface-variant"
            >
              {(
                [
                  { label: 'Contact Us', key: 'contact' },
                  { label: 'Shipping', key: 'shipping' },
                  { label: 'Returns', key: 'returns' },
                  { label: 'FAQ', key: 'faq' },
                ] as { label: string; key: Exclude<InfoModalKey, null> }[]
              ).map((item, idx) => (
                <span key={item.key} className="inline-flex items-center gap-gutter-sm">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onOpenInfo(item.key)}
                    className="hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-gutter-xs items-end md:items-center">
            <h2 className="text-label-lg text-dark-on-surface">FOLLOW US</h2>
            <nav
              aria-label="Social media links"
              className="flex flex-wrap justify-end md:justify-center items-center gap-x-gutter-sm gap-y-gutter-xs text-body-sm text-dark-on-surface-variant"
            >
              {['Instagram', 'Facebook', 'TikTok'].map((network, idx) => (
                <span key={network} className="inline-flex items-center gap-gutter-sm">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onOpenInfo('contact')}
                    className="hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {network}
                  </button>
                </span>
              ))}
            </nav>
          </div>
        </div>

        <hr className="border-0 border-t border-dark-outline-variant" />

        <p className="text-body-sm text-dark-on-surface-variant text-center">
          © 2026 NOVERA. ALL RIGHTS RESERVED.
        </p>
        </div>
      </footer>
    );
  }

  return (
    <footer
      dir="ltr"
      className="cv-auto-section bg-dark-surface-container-low/90 backdrop-blur-sm text-dark-on-surface border-t border-dark-outline-variant px-page-margin md:px-6 lg:px-8 pt-section pb-gutter-xl flex flex-col gap-gutter-lg text-center"
    >
      <div className="flex flex-col items-center gap-gutter-xs">
        <span
          style={{ fontFamily: "'Cinzel', serif" }}
          className="text-headline-lg-mobile tracking-widest text-dark-on-surface"
        >
          NOVERA
        </span>
        <p className="text-label-sm text-dark-on-surface-variant">THE MODERN MAN.</p>
      </div>
      <hr className="border-0 border-t border-dark-outline-variant" />
      <nav
        aria-label="Shop links"
        className="flex flex-wrap justify-center items-center gap-x-gutter-sm gap-y-gutter-xs text-body-sm text-dark-on-surface-variant"
      >
        {shopLinks.map((link, idx) => (
          <span key={link.route} className="inline-flex items-center gap-gutter-sm">
            {idx > 0 && <span aria-hidden="true">·</span>}
            <button
              type="button"
              onClick={() => onNavigate(link.route)}
              className="hover:text-dark-on-surface transition-colors cursor-pointer"
            >
              {link.label}
            </button>
          </span>
        ))}
      </nav>
      <p className="text-body-sm text-dark-on-surface-variant">
        © 2026 NOVERA. ALL RIGHTS RESERVED.
      </p>
    </footer>
  );
}

interface InfoModalProps {
  infoKey: InfoModalKey;
  onClose: () => void;
}

export function InfoModal({ infoKey, onClose }: InfoModalProps) {
  const [shippingFees, setShippingFees] = useState<ShippingFees>(() =>
    getLocalShippingFees(),
  );

  useEffect(() => {
    const sync = () => setShippingFees(getLocalShippingFees());
    sync();
    return subscribeLocalStore(sync);
  }, []);

  useEffect(() => {
    if (!infoKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoKey, onClose]);

  if (!infoKey) return null;
  const baseContent = INFO_CONTENT[infoKey];
  const points =
    infoKey === 'shipping'
      ? [
          `التوصيل إلى المكتب (Bureau): ${shippingFees.desk} DA`,
          `التوصيل إلى المنزل (Domicile): ${shippingFees.home} DA`,
          ...baseContent.points,
        ]
      : baseContent.points;
  const content = { ...baseContent, points };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-2xl animate-enter">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 dir="ltr" className="text-label-lg text-dark-on-surface text-right">
              {content.title}
            </h2>
            <p className="text-body-sm text-dark-on-surface-variant">{content.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-low cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="flex flex-col gap-gutter-sm border-t border-dark-outline-variant pt-gutter-md">
          {content.points.map((point, idx) => (
            <li key={idx} className="text-body-sm text-dark-on-surface leading-relaxed">
              {point}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-dark-primary text-dark-on-primary py-gutter-md text-label-lg hover:bg-hover-neutral transition-colors cursor-pointer"
        >
          حسناً
        </button>
      </div>
    </div>
  );
}
