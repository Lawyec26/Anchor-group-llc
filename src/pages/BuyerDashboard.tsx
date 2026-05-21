import React, { useState, useEffect } from 'react';
import {
  Settings, Home, Bell, Star, ChevronRight, X, Check, ThumbsDown, MapPin,
  LogOut, User, Building2, Phone, Mail, ArrowLeft, AlertCircle, BarChart3,
  DollarSign, TrendingUp, FileText, Camera
} from 'lucide-react';
import {
  supabase, type Deal, type BuyerCriteria, type DealMatch, type Notification, type Profile,
  formatCurrency, US_STATES, PROPERTY_TYPES, CONDITIONS
} from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

type View = 'dashboard' | 'criteria' | 'profile' | 'deal_detail';

const inputClass =
  'w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-navy-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500/60 transition-colors';
const labelClass = 'block text-navy-400 text-xs font-medium mb-1.5';

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
      <h3 className="text-white font-semibold text-sm flex items-center gap-2 mb-5">
        {icon}
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export default function BuyerDashboard({ onSignOut }: { onSignOut: () => void }) {
  const { profile, refreshProfile } = useAuth();
  const [view, setView] = useState<View>('dashboard');
  const [matches, setMatches] = useState<DealMatch[]>([]);
  const [criteria, setCriteria] = useState<BuyerCriteria | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<DealMatch | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [saving, setSaving] = useState(false);
  const [criteriaError, setCriteriaError] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  const [cf, setCf] = useState({
    markets: [] as string[],
    property_types: [] as string[],
    conditions: [] as string[],
    min_price: '',
    max_price: '',
    max_arv_percentage: '70',
    notes: '',
  });

  const [pf, setPf] = useState({
    first_name: '',
    last_name: '',
    company_name: '',
    phone: '',
    email: '',
  });

  useEffect(() => {
    if (profile) {
      loadAll();
      setPf({
        first_name: profile.first_name ?? '',
        last_name: profile.last_name ?? '',
        company_name: profile.company_name ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
      });
    }
  }, [profile]);

  const loadAll = async () => {
    await Promise.all([loadMatches(), loadCriteria(), loadNotifications()]);
  };

  const loadMatches = async () => {
    const { data } = await supabase
      .from('deal_matches')
      .select('*, deal:deals(*, photos:deal_photos(*))')
      .eq('buyer_id', profile!.id)
      .order('created_at', { ascending: false });
    if (data) setMatches(data);
  };

  const loadCriteria = async () => {
    const { data } = await supabase
      .from('buyer_criteria')
      .select('*')
      .eq('buyer_id', profile!.id)
      .eq('is_active', true)
      .maybeSingle();
    if (data) {
      setCriteria(data);
      setCf({
        markets: data.markets ?? [],
        property_types: data.property_types ?? [],
        conditions: data.conditions ?? [],
        min_price: data.min_price?.toString() ?? '',
        max_price: data.max_price?.toString() ?? '',
        max_arv_percentage: data.max_arv_percentage?.toString() ?? '70',
        notes: data.notes ?? '',
      });
    }
  };

  const loadNotifications = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile!.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setNotifications(data);
  };

  const saveCriteria = async (e: React.FormEvent) => {
    e.preventDefault();
    setCriteriaError('');
    setSaving(true);
    try {
      const payload = {
        buyer_id: profile!.id,
        markets: cf.markets,
        property_types: cf.property_types,
        conditions: cf.conditions,
        min_price: parseInt(cf.min_price) || 0,
        max_price: parseInt(cf.max_price) || 0,
        min_beds: 0,
        max_beds: 0,
        min_baths: 0,
        max_baths: 0,
        max_arv_percentage: parseInt(cf.max_arv_percentage) || 70,
        notes: cf.notes,
        is_active: true,
      };
      const { error } = criteria
        ? await supabase.from('buyer_criteria').update(payload).eq('id', criteria.id)
        : await supabase.from('buyer_criteria').insert(payload);
      if (error) { setCriteriaError(error.message); return; }
      await loadCriteria();
      setView('dashboard');
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (!pf.first_name.trim()) { setProfileError('First name is required.'); return; }
    if (!pf.last_name.trim()) { setProfileError('Last name is required.'); return; }
    setProfileSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({
        first_name: pf.first_name.trim(),
        last_name: pf.last_name.trim(),
        company_name: pf.company_name.trim(),
        phone: pf.phone.trim(),
        updated_at: new Date().toISOString(),
      }).eq('id', profile!.id);
      if (error) { setProfileError(error.message); return; }
      await refreshProfile();
      setView('dashboard');
    } finally {
      setProfileSaving(false);
    }
  };

  const updateMatchStatus = async (matchId: string, status: string) => {
    await supabase.from('deal_matches').update({ status, updated_at: new Date().toISOString() }).eq('id', matchId);
    setSelectedMatch(null);
    setView('dashboard');
    loadMatches();
  };

  const markNotifRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
  };

  const toggle = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((v) => v !== item) : [...arr, item];

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const interested = matches.filter((m) => m.status === 'interested').length;
  const newCount = matches.filter((m) => m.status === 'pending' || m.status === 'notified').length;

  // ── Navbar ──────────────────────────────────────────────────────────────────
  const Navbar = () => (
    <nav className="bg-navy-950 border-b border-navy-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center">
            <Building2 size={18} className="text-navy-950" />
          </div>
          <span className="font-bold text-white tracking-tight">Anchor Property Group</span>
          <span className="hidden sm:block text-navy-400 text-sm ml-1">· Cash Buyer Portal</span>
        </div>
        <div className="flex items-center gap-2">
          {view !== 'dashboard' && (
            <button
              onClick={() => setView('dashboard')}
              className="flex items-center gap-1.5 text-navy-300 hover:text-white text-sm transition-colors px-3 py-1.5 rounded-lg hover:bg-navy-800"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          )}
          <div className="relative">
            <button
              onClick={() => setShowNotifications((p) => !p)}
              className="relative p-2 text-navy-300 hover:text-white transition-colors rounded-lg hover:bg-navy-800"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-gold-500 text-navy-950 text-xs font-bold rounded-full flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm bg-navy-900 border border-navy-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-700 flex items-center justify-between">
                  <span className="font-semibold text-white text-sm">Notifications</span>
                  <button onClick={() => setShowNotifications(false)} className="text-navy-400 hover:text-white"><X size={16} /></button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-navy-400 text-sm text-center py-6">No notifications yet</p>
                  ) : notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => markNotifRead(n.id)}
                      className={`w-full text-left px-4 py-3 border-b border-navy-800 hover:bg-navy-800 transition-colors ${!n.is_read ? 'bg-navy-800/50' : ''}`}
                    >
                      <div className="flex items-start gap-2">
                        {!n.is_read && <div className="w-2 h-2 bg-gold-500 rounded-full mt-1.5 flex-shrink-0" />}
                        <div className={!n.is_read ? '' : 'pl-4'}>
                          <p className="text-white text-sm font-medium">{n.title}</p>
                          <p className="text-navy-400 text-xs mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setView('profile')}
            className="w-8 h-8 bg-gold-500 rounded-full flex items-center justify-center text-navy-950 font-bold text-sm hover:bg-gold-400 transition-colors"
            title="Edit Profile"
          >
            {profile?.first_name?.[0] ?? 'B'}
          </button>
          <button
            onClick={onSignOut}
            className="p-2 text-navy-400 hover:text-white transition-colors rounded-lg hover:bg-navy-800"
            title="Sign Out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </nav>
  );

  // ── Profile Edit View ────────────────────────────────────────────────────────
  if (view === 'profile') {
    return (
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">My Profile</h1>
            <p className="text-navy-400 mt-1">Update your contact information</p>
          </div>
          <form onSubmit={saveProfile} className="space-y-6">
            {profileError && (
              <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-300 text-sm">{profileError}</p>
              </div>
            )}
            <Section title="Personal Information" icon={<User size={16} className="text-gold-400" />}>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="First Name *">
                  <input type="text" value={pf.first_name} onChange={(e) => setPf({ ...pf, first_name: e.target.value })} placeholder="John" className={inputClass} />
                </FormField>
                <FormField label="Last Name *">
                  <input type="text" value={pf.last_name} onChange={(e) => setPf({ ...pf, last_name: e.target.value })} placeholder="Smith" className={inputClass} />
                </FormField>
              </div>
              <FormField label="Company Name">
                <div className="relative">
                  <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-500" />
                  <input type="text" value={pf.company_name} onChange={(e) => setPf({ ...pf, company_name: e.target.value })} placeholder="Smith Capital Investments" className={`${inputClass} pl-8`} />
                </div>
              </FormField>
              <FormField label="Phone">
                <div className="relative">
                  <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-500" />
                  <input type="tel" value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value })} placeholder="(555) 000-0000" className={`${inputClass} pl-8`} />
                </div>
              </FormField>
              <FormField label="Email">
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-500" />
                  <input type="email" value={pf.email} disabled className={`${inputClass} pl-8 opacity-50 cursor-not-allowed`} />
                </div>
                <p className="text-navy-500 text-xs mt-1">Email cannot be changed here</p>
              </FormField>
            </Section>
            <div className="flex gap-3 pb-8">
              <button type="button" onClick={() => setView('dashboard')} className="flex-1 sm:flex-none sm:px-8 py-3 border border-navy-700 text-navy-300 hover:text-white hover:border-navy-600 rounded-xl transition-colors font-medium">
                Cancel
              </button>
              <button type="submit" disabled={profileSaving} className="flex-1 flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-60 text-navy-950 font-semibold py-3 px-8 rounded-xl transition-colors">
                {profileSaving ? (
                  <><div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />Saving...</>
                ) : (
                  <><Check size={18} />Save Profile</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ── Buy Criteria View ────────────────────────────────────────────────────────
  if (view === 'criteria') {
    return (
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">Buy Criteria</h1>
            <p className="text-navy-400 mt-1">Tell us what you're looking for and we'll match deals automatically</p>
          </div>
          <form onSubmit={saveCriteria} className="space-y-6">
            {criteriaError && (
              <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-300 text-sm">{criteriaError}</p>
              </div>
            )}

            <Section title="Target Markets" icon={<MapPin size={16} className="text-gold-400" />}>
              <p className="text-navy-400 text-xs -mt-2">Select the states you buy in. Leave empty for nationwide.</p>
              <div className="flex flex-wrap gap-2">
                {US_STATES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCf({ ...cf, markets: toggle(cf.markets, s) })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      cf.markets.includes(s)
                        ? 'border-gold-500 bg-gold-500/10 text-gold-400'
                        : 'border-navy-700 text-navy-400 hover:border-navy-600 hover:text-navy-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Property Types" icon={<Building2 size={16} className="text-gold-400" />}>
              <p className="text-navy-400 text-xs -mt-2">Select all types you purchase. Leave empty for all types.</p>
              <div className="flex flex-wrap gap-2">
                {PROPERTY_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setCf({ ...cf, property_types: toggle(cf.property_types, t.value) })}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
                      cf.property_types.includes(t.value)
                        ? 'border-gold-500 bg-gold-500/10 text-gold-400'
                        : 'border-navy-700 text-navy-400 hover:border-navy-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Property Conditions" icon={<FileText size={16} className="text-gold-400" />}>
              <p className="text-navy-400 text-xs -mt-2">What conditions are you comfortable purchasing?</p>
              <div className="flex flex-wrap gap-2">
                {CONDITIONS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCf({ ...cf, conditions: toggle(cf.conditions, c.value) })}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
                      cf.conditions.includes(c.value)
                        ? 'border-gold-500 bg-gold-500/10 text-gold-400'
                        : 'border-navy-700 text-navy-400 hover:border-navy-600'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Price Range" icon={<DollarSign size={16} className="text-gold-400" />}>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Minimum Price">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                    <input type="number" min="0" value={cf.min_price} onChange={(e) => setCf({ ...cf, min_price: e.target.value })} placeholder="50000" className={`${inputClass} pl-7`} />
                  </div>
                </FormField>
                <FormField label="Maximum Price">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                    <input type="number" min="0" value={cf.max_price} onChange={(e) => setCf({ ...cf, max_price: e.target.value })} placeholder="500000" className={`${inputClass} pl-7`} />
                  </div>
                </FormField>
              </div>
              <FormField label="Maximum ARV % (deal must be at or below this % of ARV)">
                <div className="relative">
                  <input type="number" min="1" max="100" value={cf.max_arv_percentage} onChange={(e) => setCf({ ...cf, max_arv_percentage: e.target.value })} placeholder="70" className={`${inputClass} pr-8`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">%</span>
                </div>
                <p className="text-navy-500 text-xs mt-1">Standard is 70% — deals at 70% ARV or less qualify</p>
              </FormField>
              <FormField label="Additional Notes">
                <textarea
                  rows={3}
                  value={cf.notes}
                  onChange={(e) => setCf({ ...cf, notes: e.target.value })}
                  placeholder="Any specific requirements, areas, or preferences..."
                  className={`${inputClass} resize-none`}
                />
              </FormField>
            </Section>

            <div className="flex gap-3 pb-8">
              <button type="button" onClick={() => setView('dashboard')} className="flex-1 sm:flex-none sm:px-8 py-3 border border-navy-700 text-navy-300 hover:text-white hover:border-navy-600 rounded-xl transition-colors font-medium">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-60 text-navy-950 font-semibold py-3 px-8 rounded-xl transition-colors">
                {saving ? (
                  <><div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />Saving...</>
                ) : (
                  <><Check size={18} />Save Criteria</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ── Dashboard View ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-navy-950">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Welcome back, {profile?.first_name}</h1>
            <p className="text-navy-400 mt-1">
              {profile?.company_name && <span className="text-navy-300">{profile.company_name} · </span>}
              Cash Buyer
            </p>
          </div>
          <button
            onClick={() => setView('criteria')}
            className="flex items-center gap-2 bg-navy-800 hover:bg-navy-700 border border-navy-700 hover:border-gold-500/40 text-white font-medium px-5 py-2.5 rounded-lg transition-all"
          >
            <Settings size={16} className="text-gold-400" />
            Buy Criteria
          </button>
        </div>

        {/* No criteria banner */}
        {!criteria && (
          <div className="bg-gold-500/10 border border-gold-500/30 rounded-xl p-5 mb-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-10 h-10 bg-gold-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <Settings size={20} className="text-gold-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">Set your buy criteria</p>
              <p className="text-navy-400 text-sm mt-0.5">Tell us your markets, price range, and property types to get automatically matched to deals.</p>
            </div>
            <button
              onClick={() => setView('criteria')}
              className="flex-shrink-0 bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Set Criteria
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Matches', value: matches.length, icon: Home, color: 'text-blue-400' },
            { label: 'New Matches', value: newCount, icon: Bell, color: 'text-gold-400' },
            { label: 'Interested', value: interested, icon: Star, color: 'text-green-400' },
            { label: 'Unread Alerts', value: unreadCount, icon: Bell, color: 'text-red-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-navy-900 border border-navy-800 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className={`${color} p-2 bg-navy-800 rounded-lg`}><Icon size={18} /></div>
                <div>
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-navy-400 text-xs">{label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Matched Deals */}
          <div className="lg:col-span-2 bg-navy-900 border border-navy-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-navy-800">
              <h2 className="font-semibold text-white">Matched Deals</h2>
              <span className="text-navy-400 text-sm">{matches.length} total</span>
            </div>
            {matches.length === 0 ? (
              <div className="text-center py-16 px-4">
                <Home size={40} className="text-navy-600 mx-auto mb-3" />
                <p className="text-navy-400 font-medium">No matches yet</p>
                <p className="text-navy-600 text-sm mt-1">
                  {criteria ? 'Deals matching your criteria will appear here' : 'Set your buy criteria to get matched'}
                </p>
                {!criteria && (
                  <button onClick={() => setView('criteria')} className="mt-4 text-gold-400 hover:text-gold-300 text-sm font-medium transition-colors">
                    Set criteria now →
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-navy-800">
                {matches.map((match) => {
                  const deal = match.deal as Deal;
                  if (!deal) return null;
                  const isNew = match.status === 'pending' || match.status === 'notified';
                  return (
                    <button
                      key={match.id}
                      onClick={() => { setSelectedMatch(match); setView('deal_detail'); }}
                      className="w-full flex items-center justify-between px-6 py-4 hover:bg-navy-800/50 transition-colors text-left group"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="relative w-10 h-10 bg-navy-800 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-navy-700 transition-colors">
                          <Home size={18} className="text-navy-400" />
                          {isNew && <div className="absolute -top-1 -right-1 w-3 h-3 bg-gold-500 rounded-full border-2 border-navy-900" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{deal.title}</p>
                          <p className="text-navy-400 text-sm flex items-center gap-1 mt-0.5">
                            <MapPin size={12} />
                            {deal.city}, {deal.state}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                        <div className="text-right hidden sm:block">
                          <p className="text-white font-semibold text-sm">{formatCurrency(deal.asking_price)}</p>
                          <p className="text-navy-500 text-xs">ARV {formatCurrency(deal.arv)}</p>
                        </div>
                        {match.status === 'interested' && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400">Interested</span>
                        )}
                        {match.status === 'passed' && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-500/20 border border-gray-500/30 text-gray-400">Passed</span>
                        )}
                        <ChevronRight size={16} className="text-navy-600 group-hover:text-navy-400 transition-colors" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Profile card */}
            <div className="bg-navy-900 border border-navy-800 rounded-xl overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-gold-500 to-gold-400" />
              <div className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gold-500 rounded-full flex items-center justify-center text-navy-950 font-bold text-sm flex-shrink-0">
                    {profile?.first_name?.[0]}{profile?.last_name?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{profile?.first_name} {profile?.last_name}</p>
                    {profile?.company_name && <p className="text-navy-400 text-xs truncate">{profile.company_name}</p>}
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  {profile?.email && (
                    <div className="flex items-center gap-2 text-navy-400">
                      <Mail size={12} className="flex-shrink-0" />
                      <span className="truncate">{profile.email}</span>
                    </div>
                  )}
                  {profile?.phone && (
                    <div className="flex items-center gap-2 text-navy-400">
                      <Phone size={12} className="flex-shrink-0" />
                      <span>{profile.phone}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setView('profile')}
                  className="mt-4 w-full text-center text-gold-400 hover:text-gold-300 text-xs font-medium transition-colors"
                >
                  Edit profile →
                </button>
              </div>
            </div>

            {/* Criteria summary */}
            {criteria && (
              <div className="bg-navy-900 border border-navy-800 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-navy-800">
                  <h2 className="font-semibold text-white text-sm">My Criteria</h2>
                  <button onClick={() => setView('criteria')} className="text-gold-400 text-xs font-medium hover:text-gold-300 transition-colors">Edit</button>
                </div>
                <div className="p-5 space-y-2.5">
                  {[
                    ['Markets', criteria.markets.length > 0 ? criteria.markets.join(', ') : 'Any state'],
                    ['Types', criteria.property_types.length > 0 ? criteria.property_types.map((t) => PROPERTY_TYPES.find((p) => p.value === t)?.label ?? t).join(', ') : 'Any'],
                    ['Price', (criteria.min_price || criteria.max_price) ? `${formatCurrency(criteria.min_price)} – ${formatCurrency(criteria.max_price)}` : 'Any'],
                    ['Condition', criteria.conditions.length > 0 ? criteria.conditions.map((c) => CONDITIONS.find((x) => x.value === c)?.label ?? c).join(', ') : 'Any'],
                    ['Max ARV %', `${criteria.max_arv_percentage}%`],
                  ].map(([label, value]) => (
                    <div key={label as string} className="flex items-start justify-between gap-2">
                      <span className="text-navy-500 text-xs flex-shrink-0">{label}</span>
                      <span className="text-navy-300 text-xs font-medium text-right">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Deal Detail Modal */}
      {view === 'deal_detail' && selectedMatch?.deal && (() => {
        const deal = selectedMatch.deal as Deal;
        const photos = (deal as any).photos as { id: string; url: string; caption: string }[] | undefined;
        return (
          <div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
            onClick={() => { setSelectedMatch(null); setView('dashboard'); }}
          >
            <div
              className="bg-navy-900 border border-navy-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1.5 bg-gradient-to-r from-gold-500 to-gold-400 rounded-t-2xl" />
              <div className="flex items-center justify-between px-6 py-4 border-b border-navy-800">
                <h2 className="font-bold text-white">{deal.title}</h2>
                <button
                  onClick={() => { setSelectedMatch(null); setView('dashboard'); }}
                  className="text-navy-400 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6">
                {/* Photos */}
                {photos && photos.length > 0 && (
                  <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
                    {photos.map((p) => (
                      <img
                        key={p.id}
                        src={p.url}
                        alt={p.caption || ''}
                        className="w-48 h-32 object-cover rounded-xl flex-shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ))}
                  </div>
                )}

                {/* Key Financials */}
                <div className="bg-navy-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
                  <div className="flex sm:flex-col sm:text-center items-center justify-between sm:justify-center gap-2">
                    <p className="text-navy-400 text-xs">Asking Price</p>
                    <p className="text-white font-bold">{formatCurrency(deal.asking_price)}</p>
                  </div>
                  <div className="flex sm:flex-col sm:text-center items-center justify-between sm:justify-center gap-2 sm:border-x sm:border-navy-700">
                    <p className="text-navy-400 text-xs">ARV</p>
                    <p className="text-green-400 font-bold">{formatCurrency(deal.arv)}</p>
                  </div>
                  <div className="flex sm:flex-col sm:text-center items-center justify-between sm:justify-center gap-2">
                    <p className="text-navy-400 text-xs">Assignment Fee</p>
                    <p className="text-gold-400 font-bold">{formatCurrency(deal.assignment_fee)}</p>
                  </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[
                    ['Address', `${deal.address}, ${deal.city}, ${deal.state} ${deal.zip}`],
                    ['Property', `${PROPERTY_TYPES.find((t) => t.value === deal.property_type)?.label} · ${CONDITIONS.find((c) => c.value === deal.condition)?.label}`],
                    deal.bedrooms ? ['Beds / Baths', `${deal.bedrooms} bd / ${deal.bathrooms} ba`] : null,
                    deal.square_feet ? ['Sq Ft', deal.square_feet.toLocaleString()] : null,
                    deal.repair_estimate ? ['Repair Est.', formatCurrency(deal.repair_estimate)] : null,
                    deal.arv > 0 ? ['Price / ARV', `${Math.round((deal.asking_price / deal.arv) * 100)}%`] : null,
                  ].filter(Boolean).map((item) => {
                    const [label, value] = item as [string, string];
                    return (
                      <div key={label} className="bg-navy-800 rounded-lg p-3">
                        <p className="text-navy-400 text-xs mb-0.5">{label}</p>
                        <p className="text-white text-sm font-medium">{value}</p>
                      </div>
                    );
                  })}
                </div>

                {deal.description && (
                  <div className="mb-4">
                    <p className="text-navy-400 text-xs font-medium mb-2 uppercase tracking-wide">Description</p>
                    <p className="text-navy-300 text-sm leading-relaxed">{deal.description}</p>
                  </div>
                )}

                {/* Actions */}
                {selectedMatch.status !== 'interested' && selectedMatch.status !== 'passed' && (
                  <div className="flex gap-3 pt-4 border-t border-navy-800">
                    <button
                      onClick={() => updateMatchStatus(selectedMatch.id, 'passed')}
                      className="flex-1 flex items-center justify-center gap-2 border border-navy-700 text-navy-300 py-3 rounded-xl font-medium text-sm hover:bg-navy-800 hover:text-white transition-colors"
                    >
                      <ThumbsDown size={16} /> Pass
                    </button>
                    <button
                      onClick={() => updateMatchStatus(selectedMatch.id, 'interested')}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-semibold text-sm transition-colors"
                    >
                      <Check size={16} /> I'm Interested
                    </button>
                  </div>
                )}
                {selectedMatch.status === 'interested' && (
                  <div className="flex items-center gap-2 mt-4 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4">
                    <Check size={16} className="flex-shrink-0" />
                    <span className="text-sm font-medium">You expressed interest — the wholesaler has been notified.</span>
                  </div>
                )}
                {selectedMatch.status === 'passed' && (
                  <div className="flex items-center gap-2 mt-4 bg-navy-800 text-navy-400 rounded-xl p-4">
                    <ThumbsDown size={16} className="flex-shrink-0" />
                    <span className="text-sm">You passed on this deal.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}