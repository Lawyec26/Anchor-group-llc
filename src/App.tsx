import { useState, useEffect } from 'react';
import { Anchor, LogOut, Bell, Shield } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import WholesalerDashboard from './pages/WholesalerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { supabase, type Notification } from './lib/supabase';

type Page = 'landing' | 'login' | 'signup_wholesaler' | 'signup_buyer' | 'app';

function AppShell() {
  const { user, profile, loading, signOut } = useAuth();
  const [page, setPage] = useState<Page>('landing');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotif, setShowNotif] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (user && profile) {
        setPage('app');
        loadNotifications();
      } else if (!user) {
        setPage('landing');
      }
    }
  }, [user, profile, loading]);

  const loadNotifications = async () => {
    if (!user) return;
    const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).eq('is_read', false).order('created_at', { ascending: false }).limit(5);
    if (data) setNotifications(data);
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    setNotifications([]);
    setShowNotif(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-gradient flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 bg-gold-400 rounded-2xl flex items-center justify-center animate-pulse shadow-xl shadow-gold-400/30">
            <Anchor className="w-7 h-7 text-navy-950" />
          </div>
          <div className="text-slate-400 text-sm font-medium">Loading Anchor...</div>
        </div>
      </div>
    );
  }

  // User authenticated but profile missing — show recovery screen
  if (user && !profile && page === 'app') {
    return (
      <div className="min-h-screen bg-navy-gradient flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 bg-rose-500/20 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Anchor className="w-7 h-7 text-rose-400" />
          </div>
          <h2 className="text-white font-black text-xl mb-2">Profile Not Found</h2>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            Your account exists but your profile could not be loaded. This may be a permissions issue.
          </p>
          <button
            onClick={signOut}
            className="px-6 py-3 bg-gold-400 text-navy-950 font-black rounded-xl text-sm hover:bg-gold-300 transition-colors"
          >
            Sign Out & Try Again
          </button>
        </div>
      </div>
    );
  }

  // Auth pages
  if (page === 'login') return <Auth onBack={() => setPage('landing')} defaultMode="login" />;
  if (page === 'signup_wholesaler') return <Auth onBack={() => setPage('landing')} defaultMode="register" defaultRole="wholesaler" />;
  if (page === 'signup_buyer') return <Auth onBack={() => setPage('landing')} defaultMode="register" defaultRole="buyer" />;

  // Landing
  if (!user || page === 'landing') {
    return (
      <Landing
        onLogin={() => setPage('login')}
        onSignUpWholesaler={() => setPage('signup_wholesaler')}
        onSignUpBuyer={() => setPage('signup_buyer')}
      />
    );
  }

  // App shell — wholesaler and buyer have their own navbars; admin uses shared nav
  if (profile?.role === 'wholesaler') {
    return <WholesalerDashboard onSignOut={signOut} />;
  }
  if (profile?.role === 'buyer') {
    return <BuyerDashboard onSignOut={signOut} />;
  }

  // Admin shell with nav
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-navy-950 sticky top-0 z-40 shadow-xl shadow-black/20">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gold-400 rounded-lg flex items-center justify-center flex-shrink-0">
              <Anchor className="w-4 h-4 text-navy-950" />
            </div>
            <span className="font-bold text-white hidden sm:block tracking-tight">Anchor Property Group</span>
            <span className="text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 bg-rose-500/20 text-rose-300">
              <Shield className="w-3 h-3" />
              Admin
            </span>
          </div>
          <div className="flex items-center gap-1">
            <div className="relative">
              <button onClick={() => { setShowNotif(!showNotif); loadNotifications(); }} className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors">
                <Bell className="w-5 h-5 text-slate-300" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-gold-400 text-navy-950 text-[10px] font-black rounded-full flex items-center justify-center leading-none">
                    {notifications.length}
                  </span>
                )}
              </button>
              {showNotif && (
                <div className="absolute right-0 top-11 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50">
                  <div className="h-1 bg-gradient-to-r from-gold-400 to-gold-300 rounded-t-2xl" />
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="font-black text-navy-950 text-sm">Notifications</span>
                    {notifications.length > 0 && <button onClick={markAllRead} className="text-gold-600 text-xs font-bold hover:underline">Mark all read</button>}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-sm font-medium">All caught up!</div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                      {notifications.map((n) => (
                        <div key={n.id} className="px-4 py-3">
                          <div className="text-sm font-bold text-navy-950">{n.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 pl-2 border-l border-white/10 ml-1">
              <div className="w-8 h-8 bg-gold-400 rounded-full flex items-center justify-center text-navy-950 font-black text-sm">
                {profile?.first_name?.[0]}{profile?.last_name?.[0]}
              </div>
              <span className="hidden sm:block text-sm font-semibold text-white">
                {profile?.first_name} {profile?.last_name}
              </span>
              <button onClick={signOut} title="Sign out" className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors ml-1">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main onClick={() => showNotif && setShowNotif(false)}>
        <AdminDashboard />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
