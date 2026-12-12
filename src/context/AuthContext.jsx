import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);

/** Loads the profile row that holds the user's name, role and department. */
async function loadProfile(userId) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  return data;
}

/** Keeps the signed-in user and their profile available to the whole app. */
export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase calls made directly inside this callback can deadlock, so defer them.
      setTimeout(async () => {
        setProfile(session ? await loadProfile(session.user.id) : null);
        setLoading(false);
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  /** Signs in with email and password and throws on failure. */
  async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  /** Signs the user out. */
  function signOut() {
    return supabase.auth.signOut();
  }

  return <AuthContext.Provider value={{ profile, loading, signIn, signOut }}>{children}</AuthContext.Provider>;
}

/** Returns the current profile and the sign-in helpers. */
export function useAuth() {
  return useContext(AuthContext);
}
