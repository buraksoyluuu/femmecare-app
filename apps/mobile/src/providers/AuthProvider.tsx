import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { ensureSession } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

type AuthState = {
  session: Session | null;
  loading: boolean;
  error: Error | null;
};

const AuthContext = createContext<AuthState>({ session: null, loading: true, error: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true, error: null });
  const qc = useQueryClient();
  const lastUser = useRef<string | null>(null);

  // Kullanıcı değişince (çıkış, başka hesaba giriş) önceki kullanıcının önbelleği gösterilmez.
  const uid = state.session?.user.id ?? null;
  useEffect(() => {
    if (!uid) return;
    if (lastUser.current && lastUser.current !== uid) qc.clear();
    lastUser.current = uid;
  }, [uid, qc]);

  useEffect(() => {
    let mounted = true;

    ensureSession()
      .then((session) => mounted && setState({ session, loading: false, error: null }))
      .catch((error: Error) => mounted && setState({ session: null, loading: false, error }));

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      setState((prev) => ({ ...prev, session }));
      // Oturum düştüyse (hesap silme, süresi dolma) uygulama hesapsız devam eder; açılış ekranı beklemede kalmaz.
      if (event === 'SIGNED_OUT' && !session)
        ensureSession()
          .then((s) => mounted && setState({ session: s, loading: false, error: null }))
          .catch((error: Error) => mounted && setState({ session: null, loading: false, error }));
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
