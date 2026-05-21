import React, { useState, useEffect } from 'react';
import {
  BarChart3, Users, Home, Activity, X, Search, Filter, DollarSign,
  FileText, TrendingUp, CheckCircle, Clock, Shield, RefreshCw,
  Mail, Phone, Building2, ChevronDown, AlertCircle, PenLine, MessageSquare
} from 'lucide-react';
import {
  supabase, type Deal, type Profile, type DealMatch, type WholesalerAgreement,
  formatCurrency, PROPERTY_TYPES, CONDITIONS
} from '../lib/supabase';

type Tab = 'overview' | 'deals' | 'wholesalers' | 'buyers' | 'matches' | 'agreements' | 'revenue' | 'messages';

const STATUS_COLORS: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-700',
  matched: 'bg-amber-100 text-amber-700',
  under_contract: 'bg-green-100 text-green-700',
  closed: 'bg-slate-100 text-slate-600',
};
const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  matched: 'Matched',
  under_contract: 'Under Contract',
  closed: 'Closed',
};
const MATCH_COLORS: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-600',
  notified: 'bg-amber-100 text-amber-700',
  viewed: 'bg-blue-100 text-blue-700',
  interested: 'bg-emerald-100 text-emerald-700',
  passed: 'bg-red-100 text-red-500',
};

interface AgreementWithDetails extends WholesalerAgreement {
  wholesaler?: Profile;
  deal?: Deal;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [wholesalers, setWholesalers] = useState<Profile[]>([]);
  const [buyers, setBuyers] = useState<(Profile & { criteria?: any[] })[]>([]);
  const [matches, setMatches] = useState<DealMatch[]>([]);
  const [agreements, setAgreements] = useState<AgreementWithDetails[]>([]);
  const [contactMessages, setContactMessages] = useState<Array<{
    id: string; name: string; email: string; subject: string; message: string; is_read: boolean; created_at: string;
  }>>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [selectedAgreement, setSelectedAgreement] = useState<AgreementWithDetails | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<{ id: string; name: string; email: string; subject: string; message: string; is_read: boolean; created_at: string } | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [d, w, b, m, a, cm] = await Promise.all([
      supabase.from('deals')
        .select('*, photos:deal_photos(*), wholesaler:profiles!deals_wholesaler_id_fkey(*)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('role', 'wholesaler').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*, criteria:buyer_criteria(*)').eq('role', 'buyer').order('created_at', { ascending: false }),
      supabase.from('deal_matches')
        .select('*, deal:deals(*), buyer:profiles!deal_matches_buyer_id_fkey(*)')
        .order('created_at', { ascending: false })
        .limit(500),
      supabase.from('wholesaler_agreements')
        .select('*, wholesaler:profiles!wholesaler_agreements_wholesaler_id_fkey(*), deal:deals(*)')
        .order('signed_at', { ascending: false }),
      supabase.from('contact_messages')
        .select('id, name, email, subject, message, is_read, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);
    if (d.data) setDeals(d.data);
    if (w.data) setWholesalers(w.data);
    if (b.data) setBuyers(b.data);
    if (m.data) setMatches(m.data);
    if (a.data) setAgreements(a.data as AgreementWithDetails[]);
    if (cm.data) setContactMessages(cm.data as any);
    setLoading(false);
  };

  const refresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const updateDealStatus = async (dealId: string, status: string) => {
    await supabase.from('deals').update({ status, updated_at: new Date().toISOString() }).eq('id', dealId);
    setDeals((prev) => prev.map((d) => d.id === dealId ? { ...d, status } : d));
    if (selectedDeal?.id === dealId) setSelectedDeal((d) => d ? { ...d, status } : d);
  };

  const filtered = deals.filter((d) => {
    const s = search.toLowerCase();
    return (
      (!s || d.title.toLowerCase().includes(s) || d.city.toLowerCase().includes(s) || d.state.toLowerCase().includes(s)) &&
      (statusFilter === 'all' || d.status === statusFilter)
    );
  });

  // Revenue calculations
  const closedDeals = deals.filter((d) => d.status === 'closed');
  const closedWithAgreements = closedDeals.filter((d) =>
    agreements.some((a) => a.deal_id === d.id)
  );
  const totalFeeOwed = closedWithAgreements.reduce((sum, d) => sum + Math.round(d.assignment_fee * 0.15), 0);
  const underContractDeals = deals.filter((d) => d.status === 'under_contract');
  const projectedRevenue = underContractDeals
    .filter((d) => agreements.some((a) => a.deal_id === d.id))
    .reduce((sum, d) => sum + Math.round(d.assignment_fee * 0.15), 0);

  const stats = {
    total: deals.length,
    active: deals.filter((d) => d.status === 'submitted' || d.status === 'matched').length,
    under_contract: underContractDeals.length,
    closed: closedDeals.length,
    ws: wholesalers.length,
    buyers: buyers.length,
    matches: matches.length,
    interested: matches.filter((m) => m.status === 'interested').length,
    agreements: agreements.length,
    totalFeeOwed,
    projectedRevenue,
  };

  const unreadMessages = contactMessages.filter((m) => !m.is_read).length;

  const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'deals', label: 'Deals', icon: Home, badge: deals.length },
    { id: 'wholesalers', label: 'Wholesalers', icon: Users, badge: wholesalers.length },
    { id: 'buyers', label: 'Buyers', icon: Users, badge: buyers.length },
    { id: 'matches', label: 'Matches', icon: Activity, badge: matches.length },
    { id: 'agreements', label: 'Agreements', icon: PenLine, badge: agreements.length },
    { id: 'revenue', label: 'Revenue', icon: DollarSign },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages > 0 ? unreadMessages : undefined },
  ];

  const th = 'text-left px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap';
  const td = 'px-5 py-4';

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-5 h-5 text-rose-500" />
            <h1 className="text-2xl font-black text-navy-950 tracking-tight">Admin Dashboard</h1>
          </div>
          <p className="text-slate-500 text-sm">Anchor Property Group — Owner Access</p>
        </div>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="flex items-center gap-2 text-slate-500 hover:text-navy-950 text-sm font-medium transition-colors border border-slate-200 px-4 py-2 rounded-xl hover:border-slate-300"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-8 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
              tab === t.id ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-navy-700'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.badge !== undefined && t.badge > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === t.id ? 'bg-navy-100 text-navy-600' : 'bg-slate-200 text-slate-500'}`}>
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* ── OVERVIEW ── */}
      {!loading && tab === 'overview' && (
        <div>
          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Deals', value: stats.total, sub: `${stats.active} active`, color: 'bg-navy-950 text-white', sub_color: 'text-navy-400' },
              { label: 'Under Contract', value: stats.under_contract, sub: 'In progress', color: 'bg-emerald-600 text-white', sub_color: 'text-emerald-200' },
              { label: 'Closed Deals', value: stats.closed, sub: 'Completed', color: 'bg-slate-700 text-white', sub_color: 'text-slate-300' },
              { label: 'Total Revenue', value: formatCurrency(stats.totalFeeOwed), sub: `${formatCurrency(stats.projectedRevenue)} projected`, color: 'bg-gold-500 text-navy-950', sub_color: 'text-navy-700' },
              { label: 'Wholesalers', value: stats.ws, sub: 'Registered', color: 'bg-white border border-slate-200 text-navy-950', sub_color: 'text-slate-400' },
              { label: 'Cash Buyers', value: stats.buyers, sub: 'Registered', color: 'bg-white border border-slate-200 text-navy-950', sub_color: 'text-slate-400' },
              { label: 'Total Matches', value: stats.matches, sub: `${stats.interested} interested`, color: 'bg-white border border-slate-200 text-navy-950', sub_color: 'text-slate-400' },
              { label: 'Signed Agreements', value: stats.agreements, sub: 'Fee agreements', color: 'bg-white border border-slate-200 text-navy-950', sub_color: 'text-slate-400' },
            ].map((s) => (
              <div key={s.label} className={`rounded-2xl p-5 shadow-sm ${s.color}`}>
                <div className="text-2xl font-black mb-0.5">{s.value}</div>
                <div className="text-sm font-semibold opacity-90">{s.label}</div>
                <div className={`text-xs mt-1 ${s.sub_color}`}>{s.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Recent Deals */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
                <h2 className="font-black text-navy-950">Recent Deals</h2>
                <button onClick={() => setTab('deals')} className="text-gold-600 text-xs font-bold hover:underline">View all</button>
              </div>
              <div className="divide-y divide-slate-50">
                {deals.slice(0, 8).map((deal) => (
                  <div
                    key={deal.id}
                    onClick={() => setSelectedDeal(deal)}
                    className="px-6 py-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-navy-950 truncate">{deal.title}</div>
                      <div className="text-xs text-slate-400">{deal.city}, {deal.state}</div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${STATUS_COLORS[deal.status]}`}>
                        {STATUS_LABELS[deal.status]}
                      </span>
                      <span className="text-sm font-black text-navy-950">{formatCurrency(deal.asking_price)}</span>
                    </div>
                  </div>
                ))}
                {deals.length === 0 && <div className="text-center py-10 text-slate-400 text-sm">No deals yet</div>}
              </div>
            </div>

            {/* Recent Agreements */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
                <h2 className="font-black text-navy-950">Recent Agreements</h2>
                <button onClick={() => setTab('agreements')} className="text-gold-600 text-xs font-bold hover:underline">View all</button>
              </div>
              <div className="divide-y divide-slate-50">
                {agreements.slice(0, 8).map((a) => {
                  const ws = a.wholesaler as Profile | undefined;
                  const deal = a.deal as Deal | undefined;
                  return (
                    <div
                      key={a.id}
                      onClick={() => setSelectedAgreement(a)}
                      className="px-6 py-3 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-navy-950 truncate">{deal?.title || '—'}</div>
                          <div className="text-xs text-slate-400">
                            {ws ? `${ws.first_name} ${ws.last_name}` : '—'} · signed {new Date(a.signed_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-sm font-black text-gold-600 flex-shrink-0 ml-3">
                          {deal ? formatCurrency(Math.round(deal.assignment_fee * 0.15)) : '—'}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {agreements.length === 0 && <div className="text-center py-10 text-slate-400 text-sm">No agreements signed yet</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DEALS ── */}
      {!loading && tab === 'deals' && (
        <div>
          <div className="flex gap-3 mb-5 flex-wrap">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search deals..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 bg-white"
              >
                <option value="all">All Status</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    {['Deal', 'Location', 'Ask Price', 'ARV', 'Assign Fee', 'Status', 'Matches', 'Wholesaler', 'Date'].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((deal) => {
                    const ws = deal.wholesaler as Profile | undefined;
                    const dealMatches = matches.filter((m) => m.deal_id === deal.id);
                    return (
                      <tr key={deal.id} className="hover:bg-slate-50 transition-colors">
                        <td className={td}>
                          <div
                            className="font-bold text-navy-950 text-sm max-w-[200px] truncate cursor-pointer hover:text-gold-600 transition-colors"
                            onClick={() => setSelectedDeal(deal)}
                          >
                            {deal.title}
                          </div>
                        </td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{deal.city}, {deal.state}</td>
                        <td className={td + ' text-sm font-black text-navy-950 whitespace-nowrap'}>{formatCurrency(deal.asking_price)}</td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{formatCurrency(deal.arv)}</td>
                        <td className={td + ' text-sm font-semibold text-gold-700 whitespace-nowrap'}>{formatCurrency(deal.assignment_fee)}</td>
                        <td className={td}>
                          <select
                            value={deal.status}
                            onChange={(e) => updateDealStatus(deal.id, e.target.value)}
                            className={`text-xs px-2.5 py-1 rounded-full font-bold border-0 focus:ring-1 focus:ring-gold-400 cursor-pointer appearance-none ${STATUS_COLORS[deal.status]}`}
                          >
                            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                        </td>
                        <td className={td + ' text-sm font-black text-navy-950'}>{dealMatches.length}</td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{ws ? `${ws.first_name} ${ws.last_name}` : '—'}</td>
                        <td className={td + ' text-sm text-slate-400 whitespace-nowrap'}>{new Date(deal.created_at).toLocaleDateString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">No deals found</div>}
            </div>
          </div>
        </div>
      )}

      {/* ── WHOLESALERS ── */}
      {!loading && tab === 'wholesalers' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {['Name', 'Company', 'Email', 'Phone', 'Deals', 'Agreements', 'Joined'].map((h) => <th key={h} className={th}>{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {wholesalers.map((ws) => {
                  const wsDeals = deals.filter((d) => d.wholesaler_id === ws.id);
                  const wsAgreements = agreements.filter((a) => a.wholesaler_id === ws.id);
                  return (
                    <tr key={ws.id} className="hover:bg-slate-50">
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-navy-950 rounded-full flex items-center justify-center text-gold-400 font-black text-sm flex-shrink-0">
                            {ws.first_name?.[0]}{ws.last_name?.[0]}
                          </div>
                          <span className="font-bold text-navy-950 text-sm whitespace-nowrap">{ws.first_name} {ws.last_name}</span>
                        </div>
                      </td>
                      <td className={td + ' text-sm text-slate-600'}>{ws.company_name || '—'}</td>
                      <td className={td + ' text-sm text-slate-600'}>
                        <a href={`mailto:${ws.email}`} className="hover:text-gold-600 transition-colors">{ws.email}</a>
                      </td>
                      <td className={td + ' text-sm text-slate-600'}>{ws.phone || '—'}</td>
                      <td className={td + ' text-sm'}>
                        <span className="font-black text-navy-950">{wsDeals.length}</span>
                        <span className="text-slate-400 ml-1 text-xs">
                          ({wsDeals.filter((d) => d.status === 'submitted' || d.status === 'matched').length} active)
                        </span>
                      </td>
                      <td className={td + ' text-sm'}>
                        {wsAgreements.length > 0
                          ? <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-bold">{wsAgreements.length} signed</span>
                          : <span className="text-xs bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full font-bold">None</span>
                        }
                      </td>
                      <td className={td + ' text-sm text-slate-400'}>{new Date(ws.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {wholesalers.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">No wholesalers yet</div>}
          </div>
        </div>
      )}

      {/* ── BUYERS ── */}
      {!loading && tab === 'buyers' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {['Name', 'Company', 'Email', 'Phone', 'Markets', 'Matches', 'Interested', 'Criteria', 'Joined'].map((h) => (
                    <th key={h} className={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {buyers.map((buyer) => {
                  const bm = matches.filter((m) => m.buyer_id === buyer.id);
                  const interested = bm.filter((m) => m.status === 'interested').length;
                  const ac = buyer.criteria?.find((c: any) => c.is_active);
                  return (
                    <tr key={buyer.id} className="hover:bg-slate-50">
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-gold-100 rounded-full flex items-center justify-center text-gold-700 font-black text-sm flex-shrink-0">
                            {buyer.first_name?.[0]}{buyer.last_name?.[0]}
                          </div>
                          <span className="font-bold text-navy-950 text-sm whitespace-nowrap">{buyer.first_name} {buyer.last_name}</span>
                        </div>
                      </td>
                      <td className={td + ' text-sm text-slate-600'}>{buyer.company_name || '—'}</td>
                      <td className={td + ' text-sm text-slate-600'}>
                        <a href={`mailto:${buyer.email}`} className="hover:text-gold-600 transition-colors">{buyer.email}</a>
                      </td>
                      <td className={td + ' text-sm text-slate-600'}>{buyer.phone || '—'}</td>
                      <td className={td + ' text-sm text-slate-500 max-w-[140px]'}>
                        {ac?.markets?.length > 0 ? (
                          <span title={ac.markets.join(', ')}>
                            {ac.markets.slice(0, 4).join(', ')}{ac.markets.length > 4 ? ` +${ac.markets.length - 4}` : ''}
                          </span>
                        ) : '—'}
                      </td>
                      <td className={td + ' text-sm font-black text-navy-950'}>{bm.length}</td>
                      <td className={td + ' text-sm font-black text-emerald-600'}>{interested}</td>
                      <td className={td}>
                        {ac
                          ? <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-bold">Active</span>
                          : <span className="text-xs bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full font-bold">Not set</span>
                        }
                      </td>
                      <td className={td + ' text-sm text-slate-400'}>{new Date(buyer.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {buyers.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">No buyers yet</div>}
          </div>
        </div>
      )}

      {/* ── MATCHES ── */}
      {!loading && tab === 'matches' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {['Deal', 'Location', 'Ask Price', 'Buyer', 'Company', 'Status', 'Matched'].map((h) => (
                    <th key={h} className={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {matches.map((m) => {
                  const deal = m.deal as Deal | undefined;
                  const buyer = m.buyer as Profile | undefined;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className={td}>
                        <div className="font-bold text-navy-950 text-sm max-w-[180px] truncate">{deal?.title || '—'}</div>
                      </td>
                      <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{deal ? `${deal.city}, ${deal.state}` : '—'}</td>
                      <td className={td + ' text-sm font-black text-navy-950 whitespace-nowrap'}>{deal ? formatCurrency(deal.asking_price) : '—'}</td>
                      <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>
                        {buyer ? `${buyer.first_name} ${buyer.last_name}` : '—'}
                      </td>
                      <td className={td + ' text-sm text-slate-500'}>{buyer?.company_name || '—'}</td>
                      <td className={td}>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${MATCH_COLORS[m.status] || 'bg-slate-100 text-slate-600'}`}>
                          {m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                        </span>
                      </td>
                      <td className={td + ' text-sm text-slate-400 whitespace-nowrap'}>{new Date(m.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {matches.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">No matches yet</div>}
          </div>
        </div>
      )}

      {/* ── AGREEMENTS ── */}
      {!loading && tab === 'agreements' && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Total Agreements', value: agreements.length, color: 'bg-navy-950 text-white' },
              { label: 'Unique Wholesalers', value: new Set(agreements.map((a) => a.wholesaler_id)).size, color: 'bg-white border border-slate-200 text-navy-950' },
              { label: 'Total Fee Exposure', value: formatCurrency(agreements.reduce((s, a) => s + Math.round(((a.deal as Deal)?.assignment_fee ?? 0) * 0.15), 0)), color: 'bg-gold-500 text-navy-950' },
            ].map((s) => (
              <div key={s.label} className={`rounded-2xl p-5 shadow-sm ${s.color}`}>
                <div className="text-2xl font-black">{s.value}</div>
                <div className="text-sm font-semibold opacity-80 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    {['Deal', 'Wholesaler', 'Signed Name', 'Assignment Fee', 'Anchor Fee (15%)', 'Deal Status', 'Signed Date'].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {agreements.map((a) => {
                    const ws = a.wholesaler as Profile | undefined;
                    const deal = a.deal as Deal | undefined;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedAgreement(a)}>
                        <td className={td}>
                          <div className="font-bold text-navy-950 text-sm max-w-[180px] truncate">{deal?.title || '—'}</div>
                          <div className="text-xs text-slate-400">{deal ? `${deal.city}, ${deal.state}` : ''}</div>
                        </td>
                        <td className={td + ' text-sm'}>
                          <div className="font-semibold text-navy-950">{ws ? `${ws.first_name} ${ws.last_name}` : '—'}</div>
                          {ws?.company_name && <div className="text-xs text-slate-400">{ws.company_name}</div>}
                        </td>
                        <td className={td + ' text-sm italic text-slate-600'}>{a.full_name_signed}</td>
                        <td className={td + ' text-sm font-black text-navy-950 whitespace-nowrap'}>{deal ? formatCurrency(deal.assignment_fee) : '—'}</td>
                        <td className={td + ' text-sm font-black text-gold-700 whitespace-nowrap'}>{deal ? formatCurrency(Math.round(deal.assignment_fee * 0.15)) : '—'}</td>
                        <td className={td}>
                          {deal && (
                            <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${STATUS_COLORS[deal.status]}`}>
                              {STATUS_LABELS[deal.status]}
                            </span>
                          )}
                        </td>
                        <td className={td + ' text-sm text-slate-400 whitespace-nowrap'}>{new Date(a.signed_at).toLocaleDateString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {agreements.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">No agreements signed yet</div>}
            </div>
          </div>
        </div>
      )}

      {/* ── REVENUE ── */}
      {!loading && tab === 'revenue' && (
        <div>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Fees Collected', value: formatCurrency(totalFeeOwed), sub: `${closedWithAgreements.length} closed deals`, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Projected Revenue', value: formatCurrency(projectedRevenue), sub: `${underContractDeals.filter((d) => agreements.some((a) => a.deal_id === d.id)).length} under contract`, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Total Fee Exposure', value: formatCurrency(agreements.reduce((s, a) => s + Math.round(((a.deal as Deal)?.assignment_fee ?? 0) * 0.15), 0)), sub: `${agreements.length} agreements`, icon: FileText, color: 'text-gold-600', bg: 'bg-gold-50' },
              { label: 'Avg Fee Per Deal', value: closedWithAgreements.length > 0 ? formatCurrency(Math.round(totalFeeOwed / closedWithAgreements.length)) : '$0', sub: 'Based on closed deals', icon: DollarSign, color: 'text-navy-600', bg: 'bg-navy-50' },
            ].map(({ label, value, sub, icon: Icon, color, bg }) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
                  <Icon size={20} className={color} />
                </div>
                <div className="text-2xl font-black text-navy-950">{value}</div>
                <div className="text-sm font-semibold text-slate-700 mt-0.5">{label}</div>
                <div className="text-xs text-slate-400 mt-1">{sub}</div>
              </div>
            ))}
          </div>

          {/* Closed deals fee table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-black text-navy-950">Closed Deals — Fees Owed</h2>
              <p className="text-slate-500 text-sm mt-0.5">Deals marked as closed with a signed fee agreement</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    {['Deal', 'Location', 'Assignment Fee', 'Anchor Fee (15%)', 'Wholesaler', 'Agreement Signed', 'Closed Date'].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {closedWithAgreements.map((deal) => {
                    const ws = deal.wholesaler as Profile | undefined;
                    const agr = agreements.find((a) => a.deal_id === deal.id);
                    return (
                      <tr key={deal.id} className="hover:bg-slate-50">
                        <td className={td}>
                          <div className="font-bold text-navy-950 text-sm max-w-[180px] truncate cursor-pointer hover:text-gold-600" onClick={() => setSelectedDeal(deal)}>
                            {deal.title}
                          </div>
                        </td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{deal.city}, {deal.state}</td>
                        <td className={td + ' text-sm font-black text-navy-950 whitespace-nowrap'}>{formatCurrency(deal.assignment_fee)}</td>
                        <td className={td}>
                          <span className="text-sm font-black text-gold-700">{formatCurrency(Math.round(deal.assignment_fee * 0.15))}</span>
                          <span className="ml-2 text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">Owed</span>
                        </td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{ws ? `${ws.first_name} ${ws.last_name}` : '—'}</td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{agr ? new Date(agr.signed_at).toLocaleDateString() : '—'}</td>
                        <td className={td + ' text-sm text-slate-400 whitespace-nowrap'}>{new Date(deal.updated_at).toLocaleDateString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {closedWithAgreements.length === 0 && (
                <div className="text-center py-16 text-slate-400 font-medium">No closed deals with agreements yet</div>
              )}
            </div>
            {closedWithAgreements.length > 0 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-sm font-bold text-navy-950">Total fees owed</span>
                <span className="text-lg font-black text-gold-700">{formatCurrency(totalFeeOwed)}</span>
              </div>
            )}
          </div>

          {/* Under contract pipeline */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-black text-navy-950">Under Contract Pipeline</h2>
              <p className="text-slate-500 text-sm mt-0.5">Deals under contract with signed agreements — projected fees</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    {['Deal', 'Location', 'Assignment Fee', 'Projected Fee (15%)', 'Wholesaler', 'Agreement Signed'].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {underContractDeals.filter((d) => agreements.some((a) => a.deal_id === d.id)).map((deal) => {
                    const ws = deal.wholesaler as Profile | undefined;
                    const agr = agreements.find((a) => a.deal_id === deal.id);
                    return (
                      <tr key={deal.id} className="hover:bg-slate-50">
                        <td className={td}>
                          <div className="font-bold text-navy-950 text-sm max-w-[180px] truncate cursor-pointer hover:text-gold-600" onClick={() => setSelectedDeal(deal)}>
                            {deal.title}
                          </div>
                        </td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{deal.city}, {deal.state}</td>
                        <td className={td + ' text-sm font-black text-navy-950 whitespace-nowrap'}>{formatCurrency(deal.assignment_fee)}</td>
                        <td className={td}>
                          <span className="text-sm font-black text-blue-700">{formatCurrency(Math.round(deal.assignment_fee * 0.15))}</span>
                          <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">Projected</span>
                        </td>
                        <td className={td + ' text-sm text-slate-600 whitespace-nowrap'}>{ws ? `${ws.first_name} ${ws.last_name}` : '—'}</td>
                        <td className={td + ' text-sm text-slate-400 whitespace-nowrap'}>{agr ? new Date(agr.signed_at).toLocaleDateString() : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {underContractDeals.filter((d) => agreements.some((a) => a.deal_id === d.id)).length === 0 && (
                <div className="text-center py-12 text-slate-400 text-sm">No under-contract deals with agreements</div>
              )}
            </div>
            {projectedRevenue > 0 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-sm font-bold text-navy-950">Projected pipeline total</span>
                <span className="text-lg font-black text-blue-700">{formatCurrency(projectedRevenue)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MESSAGES TAB ── */}
      {tab === 'messages' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-black text-navy-950">Contact Messages</h2>
                <p className="text-slate-500 text-sm mt-0.5">Messages submitted through the public contact form</p>
              </div>
              {unreadMessages > 0 && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">{unreadMessages} unread</span>
              )}
            </div>
            {contactMessages.length === 0 ? (
              <div className="text-center py-16 text-slate-400 font-medium">No messages yet</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {contactMessages.map((msg) => (
                  <button
                    key={msg.id}
                    onClick={async () => {
                      setSelectedMessage(msg);
                      if (!msg.is_read) {
                        await supabase.from('contact_messages').update({ is_read: true }).eq('id', msg.id);
                        setContactMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
                      }
                    }}
                    className={`w-full text-left px-6 py-4 hover:bg-slate-50 transition-colors ${!msg.is_read ? 'bg-amber-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {!msg.is_read && <div className="w-2 h-2 bg-amber-500 rounded-full flex-shrink-0 mt-1.5" />}
                        <div className={`min-w-0 ${msg.is_read ? 'pl-5' : ''}`}>
                          <p className="font-bold text-navy-950 text-sm truncate">{msg.subject || '(No subject)'}</p>
                          <p className="text-slate-500 text-xs mt-0.5">{msg.name} · {msg.email}</p>
                          <p className="text-slate-400 text-xs mt-1 truncate">{msg.message}</p>
                        </div>
                      </div>
                      <span className="text-slate-400 text-xs whitespace-nowrap flex-shrink-0">{new Date(msg.created_at).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MESSAGE DETAIL MODAL ── */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setSelectedMessage(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-gold-400 to-gold-300 rounded-t-3xl" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gold-50 rounded-lg flex items-center justify-center">
                  <MessageSquare size={16} className="text-gold-600" />
                </div>
                <h2 className="font-black text-navy-950 text-sm">{selectedMessage.subject || '(No subject)'}</h2>
              </div>
              <button onClick={() => setSelectedMessage(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-3 mb-5">
                {[
                  ['From', selectedMessage.name],
                  ['Email', selectedMessage.email],
                  ['Received', new Date(selectedMessage.created_at).toLocaleString()],
                  ['Status', selectedMessage.is_read ? 'Read' : 'Unread'],
                ].map(([label, value]) => (
                  <div key={label as string} className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs font-black text-slate-400 uppercase tracking-wide mb-0.5">{label}</div>
                    <div className="text-sm font-semibold text-navy-950 break-all">{value}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-black text-slate-400 uppercase tracking-wide mb-2">Message</div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedMessage.message}</div>
              </div>
              <a
                href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(selectedMessage.subject)}`}
                className="mt-5 flex items-center justify-center gap-2 w-full bg-navy-950 hover:bg-navy-800 text-white font-bold py-3 rounded-xl text-sm transition-colors"
              >
                <Mail size={15} />
                Reply via Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── DEAL DETAIL MODAL ── */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setSelectedDeal(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-500 rounded-t-3xl" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-black text-navy-950">{selectedDeal.title}</h2>
              <button onClick={() => setSelectedDeal(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              {selectedDeal.photos && selectedDeal.photos.length > 0 && (
                <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
                  {selectedDeal.photos.map((p) => (
                    <img key={p.id} src={p.url} alt="" className="w-40 h-28 object-cover rounded-2xl flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ))}
                </div>
              )}
              <div className="bg-navy-50 rounded-2xl p-4 grid grid-cols-3 gap-4 mb-6">
                <div className="text-center"><div className="text-xs text-slate-500 mb-1">Asking Price</div><div className="text-lg font-black text-navy-950">{formatCurrency(selectedDeal.asking_price)}</div></div>
                <div className="text-center border-x border-navy-100"><div className="text-xs text-slate-500 mb-1">ARV</div><div className="text-lg font-black text-emerald-600">{formatCurrency(selectedDeal.arv)}</div></div>
                <div className="text-center"><div className="text-xs text-slate-500 mb-1">Assignment</div><div className="text-lg font-black text-gold-600">{formatCurrency(selectedDeal.assignment_fee)}</div></div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div className="col-span-2">
                  <div className="text-xs font-black text-slate-400 mb-0.5 uppercase tracking-wide">Address</div>
                  <div className="text-sm font-semibold text-navy-950">{selectedDeal.address}, {selectedDeal.city}, {selectedDeal.state} {selectedDeal.zip}</div>
                </div>
                <div>
                  <div className="text-xs font-black text-slate-400 mb-1 uppercase tracking-wide">Status</div>
                  <select
                    value={selectedDeal.status}
                    onChange={(e) => updateDealStatus(selectedDeal.id, e.target.value)}
                    className={`text-sm font-bold border-0 focus:ring-1 focus:ring-gold-400 rounded-xl px-2 py-1 cursor-pointer ${STATUS_COLORS[selectedDeal.status]}`}
                  >
                    {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <div className="text-xs font-black text-slate-400 mb-0.5 uppercase tracking-wide">Property</div>
                  <div className="text-sm font-semibold text-navy-950">
                    {PROPERTY_TYPES.find((t) => t.value === selectedDeal.property_type)?.label} · {CONDITIONS.find((c) => c.value === selectedDeal.condition)?.label}
                  </div>
                </div>
                {selectedDeal.bedrooms && (
                  <div>
                    <div className="text-xs font-black text-slate-400 mb-0.5 uppercase tracking-wide">Beds / Baths</div>
                    <div className="text-sm font-semibold text-navy-950">{selectedDeal.bedrooms} bd / {selectedDeal.bathrooms} ba</div>
                  </div>
                )}
                {selectedDeal.square_feet && (
                  <div>
                    <div className="text-xs font-black text-slate-400 mb-0.5 uppercase tracking-wide">Sq Ft</div>
                    <div className="text-sm font-semibold text-navy-950">{selectedDeal.square_feet.toLocaleString()}</div>
                  </div>
                )}
                {selectedDeal.wholesaler && (
                  <div className="col-span-2">
                    <div className="text-xs font-black text-slate-400 mb-0.5 uppercase tracking-wide">Wholesaler</div>
                    <div className="text-sm font-semibold text-navy-950">
                      {(selectedDeal.wholesaler as Profile).first_name} {(selectedDeal.wholesaler as Profile).last_name}
                      {(selectedDeal.wholesaler as Profile).company_name && ` · ${(selectedDeal.wholesaler as Profile).company_name}`}
                    </div>
                  </div>
                )}
              </div>
              {selectedDeal.description && (
                <div className="mb-4">
                  <div className="text-xs font-black text-slate-400 mb-2 uppercase tracking-wide">Description</div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedDeal.description}</p>
                </div>
              )}
              {/* Matches for this deal */}
              <div>
                <div className="text-xs font-black text-slate-400 mb-2 uppercase tracking-wide">
                  Matched Buyers ({matches.filter((m) => m.deal_id === selectedDeal.id).length})
                </div>
                <div className="space-y-2">
                  {matches.filter((m) => m.deal_id === selectedDeal.id).map((m) => {
                    const buyer = m.buyer as Profile | undefined;
                    return (
                      <div key={m.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5">
                        <span className="text-sm font-semibold text-navy-950">
                          {buyer ? `${buyer.first_name} ${buyer.last_name}` : '—'}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${MATCH_COLORS[m.status] || 'bg-slate-100 text-slate-600'}`}>
                          {m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                        </span>
                      </div>
                    );
                  })}
                  {matches.filter((m) => m.deal_id === selectedDeal.id).length === 0 && (
                    <p className="text-sm text-slate-400">No buyers matched yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── AGREEMENT DETAIL MODAL ── */}
      {selectedAgreement && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setSelectedAgreement(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-gold-400 to-gold-300 rounded-t-3xl" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gold-50 rounded-lg flex items-center justify-center">
                  <PenLine size={16} className="text-gold-600" />
                </div>
                <h2 className="font-black text-navy-950">Signed Agreement</h2>
              </div>
              <button onClick={() => setSelectedAgreement(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              {/* Summary */}
              <div className="grid grid-cols-2 gap-4 mb-5">
                {[
                  ['Signed By', selectedAgreement.full_name_signed],
                  ['Signed On', new Date(selectedAgreement.signed_at).toLocaleString()],
                  ['Deal', (selectedAgreement.deal as Deal | undefined)?.title || '—'],
                  ['Assignment Fee', (selectedAgreement.deal as Deal | undefined) ? formatCurrency((selectedAgreement.deal as Deal).assignment_fee) : '—'],
                  ['Anchor Fee (15%)', (selectedAgreement.deal as Deal | undefined) ? formatCurrency(Math.round((selectedAgreement.deal as Deal).assignment_fee * 0.15)) : '—'],
                  ['Deal Status', (selectedAgreement.deal as Deal | undefined) ? STATUS_LABELS[(selectedAgreement.deal as Deal).status] : '—'],
                ].map(([label, value]) => (
                  <div key={label as string} className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs font-black text-slate-400 uppercase tracking-wide mb-0.5">{label}</div>
                    <div className="text-sm font-semibold text-navy-950">{value}</div>
                  </div>
                ))}
              </div>
              {/* Full agreement text */}
              <div>
                <div className="text-xs font-black text-slate-400 uppercase tracking-wide mb-2">Full Agreement Text</div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-64 overflow-y-auto">
                  <pre className="text-xs text-slate-600 whitespace-pre-wrap font-mono leading-relaxed">{selectedAgreement.agreement_text}</pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
