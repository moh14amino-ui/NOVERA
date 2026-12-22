import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import {
  OperationType,
  auth,
  authPersistenceReady,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '../../firebase';

const OWNER_EMAIL = 'moh14amino@gmail.com';

interface SellerAuthGateProps {
  children: (ctx: { user: User; onSignOut: () => Promise<void> }) => ReactNode;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function SellerAuthGate({ children }: SellerAuthGateProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void testFirestoreConnection();

    let cancelled = false;
    let unsubscribe = () => {};

    authPersistenceReady.then(() => {
      if (cancelled) return;
      unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
        if (cancelled) return;
        setUser(nextUser);
        setError('');

        if (!nextUser) {
          setAuthorized(false);
          setAuthReady(true);
          return;
        }

        const isOwner =
          Boolean(nextUser.emailVerified) &&
          nextUser.email?.toLowerCase() === OWNER_EMAIL;

        if (isOwner) {
          setAuthorized(true);
          setAuthReady(true);
          return;
        }

        setAuthorized(null);
        const adminPath = `admins/${nextUser.uid}`;
        try {
          const snap = await getDoc(doc(db, 'admins', nextUser.uid));
          if (!cancelled) {
            setAuthorized(Boolean(nextUser.emailVerified) && snap.exists());
            setAuthReady(true);
          }
        } catch (err) {
          if (!cancelled) {
            try {
              handleFirestoreError(err, OperationType.GET, adminPath);
            } catch {
              setAuthorized(false);
              setAuthReady(true);
            }
          }
        }
      });
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const handleGoogleLogin = async () => {
    setError('');
    setSigningIn(true);
    try {
      await authPersistenceReady;
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('تم إلغاء نافذة تسجيل الدخول.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('هذا النطاق غير مضاف في قائمة النطاقات المصرح بها داخل إعدادات Firebase Auth.');
      } else if (code === 'auth/popup-blocked') {
        setError('المتصفح منع نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.');
      } else {
        setError('تعذر تسجيل الدخول بحساب Google. حاول مجدداً.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady || (user && authorized === null)) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-[#1C1C18] font-seller-sans flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#1C1C18]" />
          <p className="text-xs text-[#6B6A64]">جارٍ التحقق من الجلسة...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-[#1C1C18] font-seller-sans flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_10px_30px_-8px_rgba(28,28,24,0.1)] p-6 sm:p-7 flex flex-col items-center text-center gap-5">
          <div className="flex flex-col items-center gap-1.5">
            <span
              dir="ltr"
              style={{ fontFamily: "'Cinzel', serif", letterSpacing: '0.22em' }}
              className="text-xl font-bold text-[#1C1C18]"
            >
              NOVERA
            </span>
            <h1 className="font-seller-serif text-xl font-medium text-[#1C1C18]">
              لوحة البائع
            </h1>
            <p className="text-xs text-[#6B6A64]">
              سجّل الدخول بحساب Google المصرح به للمتابعة
            </p>
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#1C1C18] text-white px-5 py-3 text-sm font-medium hover:bg-[#33332E] transition-colors cursor-pointer disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <GoogleMark />
            )}
            <span>{signingIn ? 'جارٍ تسجيل الدخول...' : 'الدخول بحساب Google'}</span>
          </button>

          {error && (
            <p
              role="alert"
              className="w-full rounded-xl bg-[#FEE2E2] border border-[#DC2626]/30 px-3 py-2 text-xs text-[#B91C1C]"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-[#1C1C18] font-seller-sans flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_10px_30px_-8px_rgba(28,28,24,0.1)] p-6 sm:p-7 flex flex-col items-center text-center gap-4">
          <div className="w-11 h-11 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-seller-serif text-lg font-medium text-[#1C1C18]">
              حساب غير مصرح له
            </h1>
            <p dir="ltr" className="text-xs text-[#6B6A64] truncate">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1C1C18] text-white px-5 py-2.5 text-xs font-medium hover:bg-[#33332E] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج والتبديل بحساب آخر</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children({ user, onSignOut: handleSignOut })}</>;
}
