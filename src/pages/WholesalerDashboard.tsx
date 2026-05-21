import React, { useEffect, useState, useRef } from 'react';
import {
  Plus, Home, Bell, LogOut, ChevronRight, Upload, X, AlertCircle,
  Building2, MapPin, DollarSign, TrendingUp, FileText, Image, BarChart3,
  CheckCircle, Clock, Trash2, ArrowLeft, Camera, Lock, Unlock, PenLine,
  Phone, Mail, User, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  supabase, formatCurrency, US_STATES, PROPERTY_TYPES, CONDITIONS,
  type Deal, type DealPhoto, type DealComp, type Notification, type Profile,
  type WholesalerAgreement, FEE_AGREEMENT_TEMPLATE,
  type DealStatus, DEAL_STATUS_LABELS, DEAL_STATUS_COLORS,
} from '../lib/supabase';

interface CompField {
  address: string;
  sale_price: string;
  sqft: string;
  sold_date: string;
  notes: string;
}

const emptyComp = (): CompField => ({ address: '', sale_price: '', sqft: '', sold_date: '', notes: '' });

interface PhotoUpload {
  file: File;
  preview: string;
  caption: string;
}

type View = 'dashboard' | 'submit' | 'deal_detail';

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

interface MatchWithBuyer {
  id: string;
  buyer_id: string;
  status: string;
  buyer_notified_at: string | null;
  created_at: string;
  buyer: Profile | null;
}

export default function WholesalerDashboard({ onSignOut }: { onSignOut: () => void }) {
  const { profile } = useAuth();
  const [view, setView] = useState<View>('dashboard');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [dealPhotos, setDealPhotos] = useState<DealPhoto[]>([]);
  const [dealComps, setDealComps] = useState<DealComp[]>([]);
  const [dealMatches, setDealMatches] = useState<MatchWithBuyer[]>([]);
  const [dealAgreement, setDealAgreement] = useState<WholesalerAgreement | null>(null);
  const [matchCounts, setMatchCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Agreement signing state
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [signName, setSignName] = useState('');
  const [signChecked, setSignChecked] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState('');

  const [form, setForm] = useState({
    title: '', address: '', city: '', state: '', zip: '',
    property_type: 'single_family', condition: 'fair',
    bedrooms: '', bathrooms: '', square_feet: '', year_built: '',
    asking_price: '', arv: '', assignment_fee: '', repair_estimate: '', description: '',
  });
  const [comps, setComps] = useState<CompField[]>([emptyComp(), emptyComp()]);
  const [photoUploads, setPhotoUploads] = useState<PhotoUpload[]>([]);

  useEffect(() => {
    if (profile) loadData();
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;
    setLoading(true);
    const [dealsRes, notifsRes] = await Promise.all([
      supabase.from('deals').select('*').eq('wholesaler_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20),
    ]);
    const fetchedDeals = dealsRes.data ?? [];
    setDeals(fetchedDeals);
    setNotifications(notifsRes.data ?? []);

    if (fetchedDeals.length > 0) {
      const { data: matches } = await supabase
        .from('deal_matches')
        .select('deal_id')
        .in('deal_id', fetchedDeals.map((d) => d.id));
      const counts: Record<string, number> = {};
      for (const m of matches ?? []) counts[m.deal_id] = (counts[m.deal_id] ?? 0) + 1;
      setMatchCounts(counts);
    }
    setLoading(false);
  };

  const openDeal = async (deal: Deal) => {
    setSelectedDeal(deal);
    setDealMatches([]);
    setDealAgreement(null);
    const [photosRes, compsRes, matchesRes, agreementRes] = await Promise.all([
      supabase.from('deal_photos').select('*').eq('deal_id', deal.id).order('sort_order'),
      supabase.from('deal_comps').select('*').eq('deal_id', deal.id).order('sort_order'),
      supabase.from('deal_matches')
        .select('id, buyer_id, status, buyer_notified_at, created_at, buyer:profiles!deal_matches_buyer_id_fkey(id, first_name, last_name, company_name, phone, email, role, bio, avatar_url, created_at, updated_at)')
        .eq('deal_id', deal.id)
        .order('created_at', { ascending: false }),
      supabase.from('wholesaler_agreements')
        .select('*')
        .eq('wholesaler_id', profile!.id)
        .eq('deal_id', deal.id)
        .maybeSingle(),
    ]);
    setDealPhotos(photosRes.data ?? []);
    setDealComps(compsRes.data ?? []);
    setDealMatches((matchesRes.data ?? []) as MatchWithBuyer[]);
    setDealAgreement(agreementRes.data ?? null);
    setView('deal_detail');
  };

  const signAgreement = async () => {
    if (!selectedDeal || !profile) return;
    if (!signName.trim()) { setSignError('Please type your full legal name to sign.'); return; }
    if (!signChecked) { setSignError('You must confirm you have read and agree to the terms.'); return; }
    setSigning(true);
    setSignError('');
    try {
      const agreementText = FEE_AGREEMENT_TEMPLATE(
        `${profile.first_name} ${profile.last_name}`,
        selectedDeal.title,
        `${selectedDeal.address}, ${selectedDeal.city}, ${selectedDeal.state} ${selectedDeal.zip}`,
        selectedDeal.assignment_fee
      );
      const { data, error } = await supabase.from('wholesaler_agreements').insert({
        wholesaler_id: profile.id,
        deal_id: selectedDeal.id,
        agreement_text: agreementText,
        full_name_signed: signName.trim(),
        signed_at: new Date().toISOString(),
      }).select().single();
      if (error) { setSignError(error.message); return; }
      setDealAgreement(data as WholesalerAgreement);
      setShowAgreementModal(false);
      setSignName('');
      setSignChecked(false);
    } finally {
      setSigning(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const newUploads: PhotoUpload[] = files.map((file) => ({
      file, preview: URL.createObjectURL(file), caption: '',
    }));
    setPhotoUploads((prev) => [...prev, ...newUploads]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (idx: number) => {
    setPhotoUploads((prev) => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const addComp = () => setComps((prev) => [...prev, emptyComp()]);

  const removeComp = (idx: number) => {
    if (comps.length <= 2) return;
    setComps((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateComp = (idx: number, field: keyof CompField, value: string) => {
    setComps((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  const validateForm = (): string | null => {
    if (!form.title.trim()) return 'Deal title is required.';
    if (!form.address.trim()) return 'Street address is required.';
    if (!form.city.trim()) return 'City is required.';
    if (!form.state) return 'State is required.';
    if (!form.asking_price || isNaN(Number(form.asking_price))) return 'Valid asking price is required.';
    if (!form.arv || isNaN(Number(form.arv))) return 'Valid ARV is required.';
    if (!form.assignment_fee || isNaN(Number(form.assignment_fee))) return 'Valid assignment fee is required.';
    const filledComps = comps.filter((c) => c.address.trim() && c.sale_price.trim());
    if (filledComps.length < 2) return 'At least 2 comparable sales are required. Fill in address and sale price for each.';
    return null;
  };

  const uploadPhotosForDeal = async (dealId: string) => {
    for (let i = 0; i < photoUploads.length; i++) {
      const upload = photoUploads[i];
      const ext = upload.file.name.split('.').pop() ?? 'jpg';
      const path = `${profile!.id}/${dealId}/${Date.now()}-${i}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('deal-photos')
        .upload(path, upload.file, { cacheControl: '3600', upsert: false });
      if (uploadErr) continue;
      const { data: urlData } = supabase.storage.from('deal-photos').getPublicUrl(path);
      await supabase.from('deal_photos').insert({
        deal_id: dealId, url: urlData.publicUrl, storage_path: path,
        caption: upload.caption, sort_order: i,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm();
    if (err) { setFormError(err); return; }
    setFormError('');
    setSubmitting(true);
    try {
      const { data: deal, error: dealErr } = await supabase
        .from('deals')
        .insert({
          wholesaler_id: profile!.id,
          title: form.title.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state,
          zip: form.zip.trim(),
          property_type: form.property_type,
          condition: form.condition,
          bedrooms: form.bedrooms ? Number(form.bedrooms) : null,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : null,
          square_feet: form.square_feet ? Number(form.square_feet) : null,
          year_built: form.year_built ? Number(form.year_built) : null,
          asking_price: Number(form.asking_price),
          arv: Number(form.arv),
          assignment_fee: Number(form.assignment_fee),
          repair_estimate: form.repair_estimate ? Number(form.repair_estimate) : null,
          description: form.description.trim(),
          status: 'submitted',
        })
        .select()
        .single();
      if (dealErr || !deal) throw new Error(dealErr?.message ?? 'Failed to create deal');

      const compInserts = comps
        .filter((c) => c.address.trim() && c.sale_price.trim())
        .map((c, i) => ({
          deal_id: deal.id,
          address: c.address.trim(),
          sale_price: Number(c.sale_price),
          sqft: c.sqft ? Number(c.sqft) : null,
          sold_date: c.sold_date || null,
          notes: c.notes.trim(),
          sort_order: i,
        }));
      if (compInserts.length > 0) await supabase.from('deal_comps').insert(compInserts);
      if (photoUploads.length > 0) await uploadPhotosForDeal(deal.id);

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      fetch(`${supabaseUrl}/functions/v1/match-deals`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${supabaseKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ deal_id: deal.id }),
      }).catch(() => {});

      resetForm();
      await loadData();
      setView('dashboard');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm({
      title: '', address: '', city: '', state: '', zip: '',
      property_type: 'single_family', condition: 'fair',
      bedrooms: '', bathrooms: '', square_feet: '', year_built: '',
      asking_price: '', arv: '', assignment_fee: '', repair_estimate: '', description: '',
    });
    setComps([emptyComp(), emptyComp()]);
    setPhotoUploads([]);
    setFormError('');
  };

  const markNotifRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalMatches = Object.values(matchCounts).reduce((a, b) => a + b, 0);

  const Navbar = () => (
    <nav className="bg-navy-950 border-b border-navy-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center">
            <Building2 size={18} className="text-navy-950" />
          </div>
          <span className="font-bold text-white tracking-tight">Anchor Property Group</span>
          <span className="hidden sm:block text-navy-400 text-sm ml-1">· Wholesaler Portal</span>
        </div>
        <div className="flex items-center gap-2">
          {view !== 'dashboard' && (
            <button
              onClick={() => { setView('dashboard'); setSelectedDeal(null); }}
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
          <div className="w-8 h-8 bg-gold-500 rounded-full flex items-center justify-center text-navy-950 font-bold text-sm">
            {profile?.first_name?.[0] ?? 'W'}
          </div>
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

  // ── Dashboard View ──────────────────────────────────────────────────────────
  if (view === 'dashboard') {
    return (
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-white">Welcome back, {profile?.first_name}</h1>
              <p className="text-navy-400 mt-1">Manage your deals and track buyer interest</p>
            </div>
            <button
              onClick={() => { resetForm(); setView('submit'); }}
              className="flex items-center gap-2 bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold px-5 py-2.5 rounded-lg transition-colors"
            >
              <Plus size={18} />
              Submit New Deal
            </button>
          </div>

          {!loading && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Total Deals', value: deals.length, icon: Home, color: 'text-blue-400' },
                { label: 'Submitted', value: deals.filter((d) => d.status === 'submitted').length, icon: Clock, color: 'text-blue-400' },
                { label: 'Matched', value: deals.filter((d) => d.status === 'matched').length, icon: CheckCircle, color: 'text-gold-400' },
                { label: 'Total Matches', value: totalMatches, icon: BarChart3, color: 'text-green-400' },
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
          )}

          <div className="bg-navy-900 border border-navy-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-navy-800">
              <h2 className="font-semibold text-white">Your Deals</h2>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : deals.length === 0 ? (
              <div className="text-center py-16 px-4">
                <Home size={40} className="text-navy-600 mx-auto mb-3" />
                <p className="text-navy-400">No deals submitted yet.</p>
                <button
                  onClick={() => { resetForm(); setView('submit'); }}
                  className="mt-4 text-gold-400 hover:text-gold-300 text-sm font-medium transition-colors"
                >
                  Submit your first deal →
                </button>
              </div>
            ) : (
              <div className="divide-y divide-navy-800">
                {deals.map((deal) => {
                  const status = (deal.status as DealStatus) ?? 'submitted';
                  const badgeClass = DEAL_STATUS_COLORS[status] ?? 'bg-gray-500/20 text-gray-400 border-gray-500/30';
                  const label = DEAL_STATUS_LABELS[status] ?? deal.status;
                  const matches = matchCounts[deal.id] ?? 0;
                  return (
                    <button
                      key={deal.id}
                      onClick={() => openDeal(deal)}
                      className="w-full flex items-center justify-between px-6 py-4 hover:bg-navy-800/50 transition-colors text-left group"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-10 h-10 bg-navy-800 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-navy-700 transition-colors">
                          <Home size={18} className="text-navy-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{deal.title}</p>
                          <p className="text-navy-400 text-sm flex items-center gap-1 mt-0.5">
                            <MapPin size={12} />
                            {deal.city}, {deal.state} · {formatCurrency(deal.asking_price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                        {matches > 0 && (
                          <span className="text-xs font-medium text-gold-400 bg-gold-500/10 border border-gold-500/20 px-2 py-0.5 rounded-full">
                            {matches} {matches === 1 ? 'match' : 'matches'}
                          </span>
                        )}
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badgeClass}`}>{label}</span>
                        <ChevronRight size={16} className="text-navy-600 group-hover:text-navy-400 transition-colors" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Deal Detail View ────────────────────────────────────────────────────────
  if (view === 'deal_detail' && selectedDeal) {
    const status = (selectedDeal.status as DealStatus) ?? 'submitted';
    const badgeClass = DEAL_STATUS_COLORS[status] ?? 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    const label = DEAL_STATUS_LABELS[status] ?? selectedDeal.status;
    const matches = matchCounts[selectedDeal.id] ?? 0;

    return (
      <>
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-navy-900 border border-navy-800 rounded-2xl overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-gold-500 to-gold-400" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedDeal.title}</h2>
                  <p className="text-navy-400 text-sm mt-1 flex items-center gap-1">
                    <MapPin size={13} />
                    {selectedDeal.address}, {selectedDeal.city}, {selectedDeal.state} {selectedDeal.zip}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-sm font-medium px-3 py-1 rounded-full border ${badgeClass}`}>{label}</span>
                  {matches > 0 && (
                    <span className="text-sm font-medium px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/20 text-gold-400">
                      {matches} {matches === 1 ? 'buyer' : 'buyers'} matched
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Asking Price', value: formatCurrency(selectedDeal.asking_price), icon: DollarSign },
                  { label: 'ARV', value: formatCurrency(selectedDeal.arv), icon: TrendingUp },
                  { label: 'Assignment Fee', value: formatCurrency(selectedDeal.assignment_fee), icon: FileText },
                  { label: 'ARV %', value: selectedDeal.arv > 0 ? `${Math.round((selectedDeal.asking_price / selectedDeal.arv) * 100)}%` : '—', icon: BarChart3 },
                ].map(({ label: l, value, icon: Icon }) => (
                  <div key={l} className="bg-navy-800 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon size={14} className="text-gold-400" />
                      <span className="text-navy-400 text-xs">{l}</span>
                    </div>
                    <p className="text-white font-semibold">{value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-sm">
                {[
                  { label: 'Type', value: PROPERTY_TYPES.find((p) => p.value === selectedDeal.property_type)?.label },
                  { label: 'Condition', value: CONDITIONS.find((c) => c.value === selectedDeal.condition)?.label },
                  { label: 'Bedrooms', value: selectedDeal.bedrooms ? `${selectedDeal.bedrooms} bed` : null },
                  { label: 'Bathrooms', value: selectedDeal.bathrooms ? `${selectedDeal.bathrooms} bath` : null },
                  { label: 'Sq Ft', value: selectedDeal.square_feet ? `${selectedDeal.square_feet.toLocaleString()} sf` : null },
                  { label: 'Year Built', value: selectedDeal.year_built ?? null },
                  { label: 'Repair Est.', value: selectedDeal.repair_estimate ? formatCurrency(selectedDeal.repair_estimate) : null },
                ].filter((item) => item.value).map(({ label: l, value }) => (
                  <div key={l} className="bg-navy-800 rounded-lg p-3">
                    <p className="text-navy-400 text-xs mb-0.5">{l}</p>
                    <p className="text-white font-medium text-sm">{value}</p>
                  </div>
                ))}
              </div>

              {selectedDeal.description && (
                <div className="mb-6">
                  <h3 className="text-white font-semibold mb-2 text-sm">Description</h3>
                  <p className="text-navy-300 text-sm leading-relaxed bg-navy-800 rounded-xl p-4">{selectedDeal.description}</p>
                </div>
              )}

              {dealPhotos.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-white font-semibold mb-3 text-sm flex items-center gap-2">
                    <Camera size={15} className="text-gold-400" />
                    Photos ({dealPhotos.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {dealPhotos.map((photo) => (
                      <div key={photo.id} className="rounded-xl overflow-hidden bg-navy-800 aspect-video">
                        <img src={photo.url} alt={photo.caption || 'Property photo'} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dealComps.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-white font-semibold mb-3 text-sm flex items-center gap-2">
                    <BarChart3 size={15} className="text-gold-400" />
                    Comparable Sales ({dealComps.length})
                  </h3>
                  <div className="space-y-3">
                    {dealComps.map((comp, i) => (
                      <div key={comp.id} className="bg-navy-800 rounded-xl p-4 border border-navy-700">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-white font-medium text-sm">Comp #{i + 1}</p>
                            <p className="text-navy-300 text-sm mt-0.5">{comp.address}</p>
                            {comp.notes && <p className="text-navy-400 text-xs mt-1">{comp.notes}</p>}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-gold-400 font-semibold">{formatCurrency(comp.sale_price)}</p>
                            {comp.sqft && <p className="text-navy-400 text-xs">{comp.sqft.toLocaleString()} sf</p>}
                            {comp.sold_date && <p className="text-navy-500 text-xs">{comp.sold_date}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Matched Buyers Section ── */}
              <div className="border-t border-navy-700 pt-6 mt-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                    {dealAgreement ? (
                      <Unlock size={15} className="text-green-400" />
                    ) : (
                      <Lock size={15} className="text-gold-400" />
                    )}
                    Matched Buyers ({dealMatches.length})
                  </h3>
                  {dealAgreement && (
                    <div className="flex items-center gap-1.5 text-green-400 text-xs">
                      <ShieldCheck size={13} />
                      <span>Agreement signed {new Date(dealAgreement.signed_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                {dealMatches.length === 0 ? (
                  <div className="bg-navy-800 rounded-xl p-6 text-center">
                    <p className="text-navy-400 text-sm">No buyers matched to this deal yet.</p>
                    <p className="text-navy-600 text-xs mt-1">Buyers will be automatically matched when they set criteria that fits this property.</p>
                  </div>
                ) : !dealAgreement ? (
                  /* LOCKED STATE */
                  <div className="bg-navy-800 border border-navy-700 rounded-xl overflow-hidden">
                    <div className="p-6 text-center">
                      <div className="w-14 h-14 bg-gold-500/10 border border-gold-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock size={24} className="text-gold-400" />
                      </div>
                      <p className="text-white font-semibold mb-1">
                        {dealMatches.length} {dealMatches.length === 1 ? 'buyer' : 'buyers'} matched this deal
                      </p>
                      <p className="text-navy-400 text-sm mb-5 max-w-sm mx-auto leading-relaxed">
                        To view buyer contact information, you must first sign Anchor Property Group's fee agreement. The agreement confirms you will pay 15% of your assignment fee upon closing.
                      </p>
                      <div className="bg-navy-900 border border-navy-700 rounded-xl p-4 mb-5 text-left space-y-2">
                        <div className="flex items-center gap-2 text-navy-300 text-sm">
                          <CheckCircle size={14} className="text-gold-400 flex-shrink-0" />
                          <span>15% of assignment fee ({formatCurrency(Math.round(selectedDeal.assignment_fee * 0.15))}) due at closing</span>
                        </div>
                        <div className="flex items-center gap-2 text-navy-300 text-sm">
                          <CheckCircle size={14} className="text-gold-400 flex-shrink-0" />
                          <span>Instant access to all matched buyer contact details</span>
                        </div>
                        <div className="flex items-center gap-2 text-navy-300 text-sm">
                          <CheckCircle size={14} className="text-gold-400 flex-shrink-0" />
                          <span>Signed agreement stored securely in your account</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setSignName(''); setSignChecked(false); setSignError(''); setShowAgreementModal(true); }}
                        className="flex items-center gap-2 bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold px-6 py-3 rounded-xl transition-colors mx-auto"
                      >
                        <PenLine size={17} />
                        Sign Agreement & View Buyers
                      </button>
                    </div>
                    {/* Blurred preview */}
                    <div className="border-t border-navy-700 divide-y divide-navy-700 relative overflow-hidden">
                      <div className="absolute inset-0 backdrop-blur-sm bg-navy-900/60 z-10 flex items-center justify-center">
                        <div className="flex items-center gap-2 text-navy-400 text-sm">
                          <Lock size={14} />
                          <span>Sign agreement to unlock</span>
                        </div>
                      </div>
                      {dealMatches.slice(0, 3).map((m) => (
                        <div key={m.id} className="px-6 py-4 flex items-center gap-4">
                          <div className="w-9 h-9 bg-navy-700 rounded-full" />
                          <div className="flex-1">
                            <div className="h-3 bg-navy-700 rounded w-32 mb-2" />
                            <div className="h-2.5 bg-navy-800 rounded w-48" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* UNLOCKED STATE */
                  <div className="space-y-3">
                    {dealMatches.map((m) => {
                      const buyer = m.buyer;
                      if (!buyer) return null;
                      return (
                        <div key={m.id} className="bg-navy-800 border border-navy-700 rounded-xl p-4">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-gold-500/20 border border-gold-500/30 rounded-full flex items-center justify-center flex-shrink-0 text-gold-400 font-bold text-sm">
                              {buyer.first_name?.[0]}{buyer.last_name?.[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <p className="text-white font-semibold text-sm">{buyer.first_name} {buyer.last_name}</p>
                                {m.status === 'interested' && (
                                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400">Interested</span>
                                )}
                                {m.status === 'passed' && (
                                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-500/20 border border-gray-500/30 text-gray-400">Passed</span>
                                )}
                              </div>
                              {buyer.company_name && (
                                <p className="text-navy-400 text-xs flex items-center gap-1 mb-2">
                                  <Building2 size={11} />
                                  {buyer.company_name}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-3">
                                {buyer.email && (
                                  <a href={`mailto:${buyer.email}`} className="flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-xs font-medium transition-colors">
                                    <Mail size={12} />
                                    {buyer.email}
                                  </a>
                                )}
                                {buyer.phone && (
                                  <a href={`tel:${buyer.phone}`} className="flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-xs font-medium transition-colors">
                                    <Phone size={12} />
                                    {buyer.phone}
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Agreement Signing Modal ── */}
      {showAgreementModal && selectedDeal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowAgreementModal(false); }}
        >
          <div className="bg-navy-900 border border-navy-700 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal header */}
            <div className="h-1.5 bg-gradient-to-r from-gold-500 to-gold-400 rounded-t-2xl flex-shrink-0" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-navy-800 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gold-500/10 rounded-lg flex items-center justify-center">
                  <PenLine size={16} className="text-gold-400" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-sm">Fee Agreement</h2>
                  <p className="text-navy-400 text-xs">Anchor Property Group · Electronic Signature</p>
                </div>
              </div>
              <button onClick={() => setShowAgreementModal(false)} className="text-navy-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Agreement text */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="bg-navy-800 border border-navy-700 rounded-xl p-5 mb-5">
                <pre className="text-navy-300 text-xs leading-relaxed whitespace-pre-wrap font-mono">
                  {FEE_AGREEMENT_TEMPLATE(
                    `${profile?.first_name} ${profile?.last_name}`,
                    selectedDeal.title,
                    `${selectedDeal.address}, ${selectedDeal.city}, ${selectedDeal.state} ${selectedDeal.zip}`,
                    selectedDeal.assignment_fee
                  )}
                </pre>
              </div>

              {/* Summary box */}
              <div className="bg-gold-500/5 border border-gold-500/20 rounded-xl p-4 mb-5">
                <p className="text-gold-400 text-xs font-semibold uppercase tracking-wide mb-3">Fee Summary</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-navy-800 rounded-lg p-3">
                    <p className="text-navy-400 text-xs mb-0.5">Assignment Fee</p>
                    <p className="text-white font-bold">{formatCurrency(selectedDeal.assignment_fee)}</p>
                  </div>
                  <div className="bg-navy-800 rounded-lg p-3">
                    <p className="text-navy-400 text-xs mb-0.5">Anchor Fee (15%)</p>
                    <p className="text-gold-400 font-bold">{formatCurrency(Math.round(selectedDeal.assignment_fee * 0.15))}</p>
                  </div>
                  <div className="bg-navy-800 rounded-lg p-3 col-span-2">
                    <p className="text-navy-400 text-xs mb-0.5">Your Net Assignment Fee</p>
                    <p className="text-green-400 font-bold">{formatCurrency(selectedDeal.assignment_fee - Math.round(selectedDeal.assignment_fee * 0.15))}</p>
                  </div>
                </div>
              </div>

              {/* Checkbox */}
              <label className="flex items-start gap-3 cursor-pointer mb-5 group">
                <div
                  onClick={() => setSignChecked((v) => !v)}
                  className={`w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                    signChecked ? 'bg-gold-500 border-gold-500' : 'border-navy-600 group-hover:border-navy-500'
                  }`}
                >
                  {signChecked && <CheckCircle size={12} className="text-navy-950" />}
                </div>
                <span className="text-navy-300 text-sm leading-relaxed">
                  I have read and understand this agreement. I agree to pay Anchor Property Group 15% of my assignment fee ({formatCurrency(Math.round(selectedDeal.assignment_fee * 0.15))}) upon closing of this transaction.
                </span>
              </label>

              {/* Signature field */}
              <div className="mb-4">
                <label className="block text-navy-400 text-xs font-medium mb-1.5">
                  Type your full legal name to sign electronically *
                </label>
                <input
                  type="text"
                  value={signName}
                  onChange={(e) => setSignName(e.target.value)}
                  placeholder={`${profile?.first_name} ${profile?.last_name}`}
                  className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-navy-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500/60 transition-colors font-serif italic"
                />
                <p className="text-navy-500 text-xs mt-1">Your typed name serves as your legal electronic signature</p>
              </div>

              {signError && (
                <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4">
                  <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-red-300 text-xs">{signError}</p>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="px-6 py-4 border-t border-navy-800 flex gap-3 flex-shrink-0">
              <button
                onClick={() => setShowAgreementModal(false)}
                className="flex-1 sm:flex-none sm:px-6 py-2.5 border border-navy-700 text-navy-300 hover:text-white hover:border-navy-600 rounded-xl transition-colors font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={signAgreement}
                disabled={signing || !signName.trim() || !signChecked}
                className="flex-1 flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-50 disabled:cursor-not-allowed text-navy-950 font-semibold py-2.5 px-6 rounded-xl transition-colors text-sm"
              >
                {signing ? (
                  <><div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />Signing...</>
                ) : (
                  <><PenLine size={16} />Sign & Unlock Buyer Contacts</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </>
    );
  }

  // ── Submit Deal Form ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-navy-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Submit a Deal</h1>
          <p className="text-navy-400 mt-1">Fill in the property details to find matched cash buyers</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {formError && (
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-300 text-sm">{formError}</p>
            </div>
          )}

          <Section title="Deal Overview" icon={<FileText size={16} className="text-gold-400" />}>
            <FormField label="Deal Title *">
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. 3BR Ranch on Elm St — Great Fix & Flip"
                className={inputClass}
              />
            </FormField>
          </Section>

          <Section title="Property Location" icon={<MapPin size={16} className="text-gold-400" />}>
            <FormField label="Street Address *">
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="123 Main Street"
                className={inputClass}
              />
            </FormField>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <FormField label="City *">
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Houston"
                    className={inputClass}
                  />
                </FormField>
              </div>
              <FormField label="State *">
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className={inputClass}
                >
                  <option value="">Select</option>
                  {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </FormField>
              <FormField label="ZIP">
                <input
                  type="text"
                  value={form.zip}
                  onChange={(e) => setForm({ ...form, zip: e.target.value })}
                  placeholder="77002"
                  maxLength={10}
                  className={inputClass}
                />
              </FormField>
            </div>
          </Section>

          <Section title="Property Details" icon={<Building2 size={16} className="text-gold-400" />}>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Property Type">
                <select
                  value={form.property_type}
                  onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                  className={inputClass}
                >
                  {PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </FormField>
              <FormField label="Condition">
                <select
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className={inputClass}
                >
                  {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </FormField>
              <FormField label="Bedrooms">
                <input type="number" min="0" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} placeholder="3" className={inputClass} />
              </FormField>
              <FormField label="Bathrooms">
                <input type="number" min="0" step="0.5" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} placeholder="2" className={inputClass} />
              </FormField>
              <FormField label="Square Feet">
                <input type="number" min="0" value={form.square_feet} onChange={(e) => setForm({ ...form, square_feet: e.target.value })} placeholder="1400" className={inputClass} />
              </FormField>
              <FormField label="Year Built">
                <input type="number" min="1800" max={new Date().getFullYear()} value={form.year_built} onChange={(e) => setForm({ ...form, year_built: e.target.value })} placeholder="1985" className={inputClass} />
              </FormField>
            </div>
          </Section>

          <Section title="Financials" icon={<DollarSign size={16} className="text-gold-400" />}>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Asking Price *">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                  <input type="number" min="0" value={form.asking_price} onChange={(e) => setForm({ ...form, asking_price: e.target.value })} placeholder="85000" className={`${inputClass} pl-7`} />
                </div>
              </FormField>
              <FormField label="ARV (After Repair Value) *">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                  <input type="number" min="0" value={form.arv} onChange={(e) => setForm({ ...form, arv: e.target.value })} placeholder="150000" className={`${inputClass} pl-7`} />
                </div>
              </FormField>
              <FormField label="Assignment Fee *">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                  <input type="number" min="0" value={form.assignment_fee} onChange={(e) => setForm({ ...form, assignment_fee: e.target.value })} placeholder="10000" className={`${inputClass} pl-7`} />
                </div>
              </FormField>
              <FormField label="Estimated Repairs">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                  <input type="number" min="0" value={form.repair_estimate} onChange={(e) => setForm({ ...form, repair_estimate: e.target.value })} placeholder="25000" className={`${inputClass} pl-7`} />
                </div>
              </FormField>
            </div>
            {form.asking_price && form.arv && Number(form.arv) > 0 && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <span className="text-navy-400">ARV %:</span>
                <span className={`font-semibold ${Math.round((Number(form.asking_price) / Number(form.arv)) * 100) <= 70 ? 'text-green-400' : 'text-yellow-400'}`}>
                  {Math.round((Number(form.asking_price) / Number(form.arv)) * 100)}%
                </span>
                {Math.round((Number(form.asking_price) / Number(form.arv)) * 100) <= 70 && (
                  <span className="text-green-400 text-xs">Great deal!</span>
                )}
              </div>
            )}
          </Section>

          <Section title="Description" icon={<FileText size={16} className="text-gold-400" />}>
            <FormField label="Property Description">
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the property, its potential, neighborhood, any known issues, access instructions..."
                rows={4}
                className={`${inputClass} resize-none`}
              />
            </FormField>
          </Section>

          <Section title="Comparable Sales" icon={<BarChart3 size={16} className="text-gold-400" />}>
            <p className="text-navy-400 text-sm -mt-2 mb-2">Minimum 2 comparable sales required to support your ARV.</p>
            <div className="space-y-4">
              {comps.map((comp, idx) => (
                <div key={idx} className="bg-navy-800 border border-navy-700 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-white text-sm font-semibold">Comp #{idx + 1}</span>
                    {idx >= 2 && (
                      <button type="button" onClick={() => removeComp(idx)} className="text-navy-400 hover:text-red-400 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Address {idx < 2 ? '*' : ''}</label>
                      <input
                        type="text"
                        value={comp.address}
                        onChange={(e) => updateComp(idx, 'address', e.target.value)}
                        placeholder="456 Oak Ave, Houston, TX 77003"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Sale Price {idx < 2 ? '*' : ''}</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 text-sm">$</span>
                        <input type="number" min="0" value={comp.sale_price} onChange={(e) => updateComp(idx, 'sale_price', e.target.value)} placeholder="145000" className={`${inputClass} pl-7`} />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Square Feet</label>
                      <input type="number" min="0" value={comp.sqft} onChange={(e) => updateComp(idx, 'sqft', e.target.value)} placeholder="1350" className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Sold Date</label>
                      <input type="date" value={comp.sold_date} onChange={(e) => updateComp(idx, 'sold_date', e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Notes</label>
                      <input type="text" value={comp.notes} onChange={(e) => updateComp(idx, 'notes', e.target.value)} placeholder="Similar condition, 3/2" className={inputClass} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addComp}
              className="mt-3 flex items-center gap-2 text-gold-400 hover:text-gold-300 text-sm font-medium transition-colors"
            >
              <Plus size={16} />
              Add Another Comp
            </button>
          </Section>

          <Section title="Property Photos" icon={<Image size={16} className="text-gold-400" />}>
            <p className="text-navy-400 text-sm -mt-2 mb-2">Upload photos to attract more buyer interest.</p>
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileSelect} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-navy-700 hover:border-gold-500/50 rounded-xl p-8 flex flex-col items-center gap-3 transition-colors group"
            >
              <div className="w-12 h-12 bg-navy-800 group-hover:bg-navy-700 rounded-xl flex items-center justify-center transition-colors">
                <Upload size={22} className="text-navy-400 group-hover:text-gold-400 transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-white text-sm font-medium">Click to upload photos</p>
                <p className="text-navy-500 text-xs mt-1">PNG, JPG, HEIC up to 10MB each</p>
              </div>
            </button>
            {photoUploads.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photoUploads.map((upload, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden bg-navy-800 border border-navy-700">
                    <img src={upload.preview} alt={`Photo ${idx + 1}`} className="w-full aspect-video object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="absolute top-2 right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} className="text-white" />
                    </button>
                    <input
                      type="text"
                      value={upload.caption}
                      onChange={(e) => {
                        const caption = e.target.value;
                        setPhotoUploads((prev) => prev.map((p, i) => (i === idx ? { ...p, caption } : p)));
                      }}
                      placeholder="Caption (optional)"
                      className="w-full bg-navy-900 text-white text-xs px-2 py-1.5 border-0 border-t border-navy-700 focus:outline-none placeholder-navy-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </Section>

          <div className="flex gap-3 pb-8">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className="flex-1 sm:flex-none sm:px-8 py-3 border border-navy-700 text-navy-300 hover:text-white hover:border-navy-600 rounded-xl transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-60 disabled:cursor-not-allowed text-navy-950 font-semibold py-3 px-8 rounded-xl transition-colors"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle size={18} />
                  Submit Deal
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
