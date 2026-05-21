import { useState, useEffect } from 'react';
import { Anchor, ArrowRight, CheckCircle, Users, FileText, Bell, BarChart3, Shield, Menu, X, TrendingUp, Award, Zap, ChevronRight, Star, Mail, Phone, MessageSquare, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LandingProps {
  onLogin: () => void;
  onSignUpWholesaler: () => void;
  onSignUpBuyer: () => void;
}

export default function Landing({ onLogin, onSignUpWholesaler, onSignUpBuyer }: LandingProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    setContactSending(true);
    try {
      const { error } = await supabase.from('contact_messages').insert({
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        subject: contactForm.subject.trim(),
        message: contactForm.message.trim(),
      });
      if (error) { setContactError('Something went wrong. Please try again.'); return; }
      setContactSent(true);
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } finally {
      setContactSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* ── Navbar ── */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled ? 'bg-navy-950/98 backdrop-blur-md shadow-xl shadow-black/20' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gold-400 rounded-xl flex items-center justify-center shadow-lg shadow-gold-400/30">
              <Anchor className="w-5 h-5 text-navy-950" />
            </div>
            <div>
              <div className="font-bold text-white text-lg leading-tight tracking-tight">Anchor Property Group</div>
              <div className="text-gold-400 text-[10px] font-semibold tracking-[0.2em] uppercase leading-none">Wholesale Dispo Network</div>
            </div>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={onLogin}
              className="text-slate-300 hover:text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors"
            >
              Log In
            </button>
            <button
              onClick={onSignUpWholesaler}
              className="text-slate-300 hover:text-white border border-white/20 hover:border-white/40 px-5 py-2.5 rounded-lg font-medium text-sm transition-all"
            >
              Sign Up as Wholesaler
            </button>
            <button
              onClick={onSignUpBuyer}
              className="bg-gold-400 hover:bg-gold-300 text-navy-950 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all shadow-lg shadow-gold-400/20 hover:shadow-gold-400/40"
            >
              Sign Up as Cash Buyer
            </button>
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white p-2">
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-navy-950/98 backdrop-blur-md border-t border-white/10 px-6 py-4 space-y-2">
            <button onClick={() => { onLogin(); setMobileMenuOpen(false); }} className="block w-full text-left text-slate-300 hover:text-white py-3 px-4 rounded-lg font-medium text-sm hover:bg-white/5 transition-colors">Log In</button>
            <button onClick={() => { onSignUpWholesaler(); setMobileMenuOpen(false); }} className="block w-full text-left text-slate-300 hover:text-white py-3 px-4 rounded-lg font-medium text-sm hover:bg-white/5 transition-colors">Sign Up as Wholesaler</button>
            <button onClick={() => { onSignUpBuyer(); setMobileMenuOpen(false); }} className="block w-full bg-gold-400 hover:bg-gold-300 text-navy-950 py-3 px-4 rounded-lg font-semibold text-sm transition-colors text-center">Sign Up as Cash Buyer</button>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="block w-full text-left text-slate-300 hover:text-white py-3 px-4 rounded-lg font-medium text-sm hover:bg-white/5 transition-colors">Contact & Support</a>
          </div>
        )}
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen bg-navy-gradient flex flex-col justify-center overflow-hidden">
        {/* Background texture */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />

        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gold-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-navy-500/20 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 pt-32 pb-24">
          <div className="max-w-4xl">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 border border-gold-400/30 bg-gold-400/10 text-gold-300 text-xs font-semibold px-4 py-2 rounded-full mb-8 uppercase tracking-widest">
              <Star className="w-3 h-3 fill-gold-400 text-gold-400" />
              The #1 Trusted Wholesale Dispo Network
            </div>

            {/* Headline */}
            <h1 className="text-5xl md:text-7xl font-black text-white leading-[1.05] mb-8 tracking-tight">
              Connect. Match.<br />
              <span className="text-gold-gradient">Close Deals.</span>
            </h1>

            <p className="text-xl md:text-2xl text-slate-300 leading-relaxed mb-10 max-w-2xl font-light">
              Anchor Property Group is the premier wholesale real estate dispo network — connecting wholesalers with vetted cash buyers who are ready to close.
            </p>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mb-16">
              <button
                onClick={onSignUpWholesaler}
                className="group flex items-center justify-center gap-3 bg-gold-400 hover:bg-gold-300 text-navy-950 px-8 py-4 rounded-xl font-bold text-base transition-all shadow-2xl shadow-gold-400/30 hover:shadow-gold-400/50 hover:-translate-y-0.5"
              >
                Submit Your First Deal
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={onSignUpBuyer}
                className="flex items-center justify-center gap-3 border-2 border-white/20 hover:border-gold-400/60 text-white hover:text-gold-300 px-8 py-4 rounded-xl font-bold text-base transition-all"
              >
                Find Deals as a Buyer
              </button>
            </div>

            {/* Trust stats */}
            <div className="flex flex-wrap gap-8">
              {[
                { value: '$47M+', label: 'Deal Volume' },
                { value: '340+', label: 'Deals Closed' },
                { value: '1,500+', label: 'Cash Buyers' },
                { value: '48hr', label: 'Avg. Match Time' },
              ].map((s) => (
                <div key={s.label}>
                  <div className="text-2xl font-black text-gold-400">{s.value}</div>
                  <div className="text-slate-400 text-sm font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ── Value Prop ── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 text-gold-600 text-xs font-bold px-4 py-2 rounded-full bg-gold-50 border border-gold-200 uppercase tracking-widest mb-4">
              How It Works
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-navy-950 mb-5 tracking-tight">
              Three Steps to Closed
            </h2>
            <p className="text-slate-500 text-lg max-w-xl mx-auto">
              The fastest path from wholesale deal to closed transaction — engineered for serious investors.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                icon: FileText,
                title: 'Submit Your Deal',
                desc: 'Wholesalers upload the complete deal package — address, ARV, asking price, assignment fee, photos, comps, and repair estimates.',
                color: 'gold',
              },
              {
                step: '02',
                icon: Zap,
                title: 'Instant Auto-Match',
                desc: 'Our proprietary matching engine instantly pairs your deal with vetted cash buyers based on market, price range, property type, and buy criteria.',
                color: 'navy',
              },
              {
                step: '03',
                icon: Bell,
                title: 'Both Parties Notified',
                desc: 'Wholesalers and matched buyers are both notified in real time. Connect directly and close fast — no middlemen, no delays.',
                color: 'gold',
              },
            ].map((item) => (
              <div key={item.step} className="relative group">
                <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-navy-950/5 hover:-translate-y-1 transition-all duration-300">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                      item.color === 'gold' ? 'bg-gold-50' : 'bg-navy-50'
                    }`}>
                      <item.icon className={`w-7 h-7 ${item.color === 'gold' ? 'text-gold-600' : 'text-navy-700'}`} />
                    </div>
                    <span className="text-5xl font-black text-slate-100 leading-none">{item.step}</span>
                  </div>
                  <h3 className="text-xl font-bold text-navy-950 mb-3">{item.title}</h3>
                  <p className="text-slate-500 leading-relaxed text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Wholesaler section ── */}
      <section className="py-24 px-6 bg-navy-950 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gold-400/5 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-gold-400 text-xs font-bold px-4 py-2 rounded-full border border-gold-400/30 bg-gold-400/10 uppercase tracking-widest mb-6">
              For Wholesalers
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-white mb-6 leading-tight tracking-tight">
              Move Properties.<br />
              <span className="text-gold-gradient">Keep More Margin.</span>
            </h2>
            <p className="text-slate-400 text-lg mb-8 leading-relaxed">
              Stop chasing buyers and start closing deals. Submit once, get matched automatically, and focus on finding the next deal.
            </p>
            <ul className="space-y-4 mb-10">
              {[
                'Full deal submission with photos, ARV, comps, and assignment fee',
                'Automatic matching to buyers in your exact market',
                'Real-time notifications when buyers show interest',
                'Track every deal from submission to close',
                'Build a verified track record on the network',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-gold-400/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3.5 h-3.5 text-gold-400" />
                  </div>
                  <span className="text-slate-300 text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={onSignUpWholesaler}
              className="group flex items-center gap-3 bg-gold-400 hover:bg-gold-300 text-navy-950 px-7 py-3.5 rounded-xl font-bold text-sm transition-all shadow-xl shadow-gold-400/20 hover:shadow-gold-400/40"
            >
              Join as a Wholesaler
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Mock dashboard card */}
          <div className="bg-navy-900 rounded-3xl p-6 border border-white/10 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gold-400/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-gold-400" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">My Active Deals</div>
                <div className="text-slate-500 text-xs">Live dashboard</div>
              </div>
              <div className="ml-auto">
                <div className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-semibold">● Live</div>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { address: '412 Maple Ave', city: 'Atlanta, GA', price: '$145,000', arv: '$224,000', matches: 8, pct: 65 },
                { address: '2810 Oak Street', city: 'Dallas, TX', price: '$89,000', arv: '$158,000', matches: 14, pct: 56 },
                { address: '77 Pine Road', city: 'Phoenix, AZ', price: '$210,000', arv: '$315,000', matches: 5, pct: 67 },
              ].map((deal) => (
                <div key={deal.address} className="bg-navy-800/60 rounded-2xl p-4 border border-white/5 hover:border-gold-400/20 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="text-white text-sm font-semibold">{deal.address}</div>
                      <div className="text-slate-500 text-xs">{deal.city}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-gold-400 font-bold text-sm">{deal.price}</div>
                      <div className="text-slate-500 text-xs">ARV {deal.arv}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-400">
                      <span className="text-emerald-400 font-semibold">{deal.matches}</span> buyers matched
                    </div>
                    <div className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      deal.pct <= 65 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>{deal.pct}% ARV</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Active', value: '3' },
                { label: 'Matches', value: '27' },
                { label: 'Closed', value: '12' },
              ].map((s) => (
                <div key={s.label} className="bg-white/5 rounded-xl p-3 text-center">
                  <div className="text-lg font-black text-gold-400">{s.value}</div>
                  <div className="text-slate-500 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Buyer section ── */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          {/* Mock criteria card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-navy-950/5 order-last md:order-first">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-navy-100 rounded-xl flex items-center justify-center">
                <Shield className="w-5 h-5 text-navy-700" />
              </div>
              <div>
                <div className="font-bold text-navy-950 text-sm">My Buy Criteria</div>
                <div className="text-slate-400 text-xs">Active — receiving matches</div>
              </div>
              <div className="ml-auto w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
            </div>
            <div className="space-y-1 mb-6">
              {[
                { label: 'Markets', value: 'TX, GA, FL, AZ, NC' },
                { label: 'Property Types', value: 'SFR, Multi Family' },
                { label: 'Price Range', value: '$50K – $350K' },
                { label: 'Condition', value: 'Fair, Poor, Teardown' },
                { label: 'Max ARV %', value: '70%' },
                { label: 'Min Beds', value: '2+' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                  <span className="text-slate-400 text-sm">{row.label}</span>
                  <span className="text-navy-900 text-sm font-semibold">{row.value}</span>
                </div>
              ))}
            </div>
            <div className="bg-gold-50 rounded-2xl p-4 flex items-center gap-4 border border-gold-100">
              <div className="w-10 h-10 bg-gold-400/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Bell className="w-5 h-5 text-gold-600" />
              </div>
              <div>
                <div className="font-bold text-navy-950 text-sm">5 new deals matched today</div>
                <div className="text-slate-500 text-xs">Based on your active criteria</div>
              </div>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-2 text-navy-700 text-xs font-bold px-4 py-2 rounded-full border border-navy-200 bg-navy-50 uppercase tracking-widest mb-6">
              For Cash Buyers
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-navy-950 mb-6 leading-tight tracking-tight">
              First Access to the<br />
              <span className="text-gold-gradient">Best Off-Market Deals</span>
            </h2>
            <p className="text-slate-500 text-lg mb-8 leading-relaxed">
              Set your buy criteria once. Get notified the instant a matching deal hits the network — before anyone else sees it.
            </p>
            <ul className="space-y-4 mb-10">
              {[
                'Set detailed buy criteria: markets, price, type, condition, ARV %',
                'Instant notifications the moment a deal matches your profile',
                'Full deal packages with photos, comps, and financial analysis',
                'Direct access to the wholesaler — no brokers, no fees',
                'Build your pipeline with pre-vetted off-market inventory',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-navy-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3.5 h-3.5 text-navy-700" />
                  </div>
                  <span className="text-slate-600 text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={onSignUpBuyer}
              className="group flex items-center gap-3 bg-navy-950 hover:bg-navy-800 text-white px-7 py-3.5 rounded-xl font-bold text-sm transition-all shadow-xl shadow-navy-950/20"
            >
              Join as a Cash Buyer
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Trust/Credibility ── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 text-gold-600 text-xs font-bold px-4 py-2 rounded-full bg-gold-50 border border-gold-200 uppercase tracking-widest mb-4">
              Why Anchor
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-navy-950 tracking-tight">
              Built for Serious Investors
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Vetted Network', desc: 'Every wholesaler and buyer on the network is verified. No tire-kickers, no time-wasters — only professionals serious about closing deals.', badge: 'Verified Members' },
              { icon: Zap, title: 'Instant Matching', desc: 'Our proprietary algorithm matches deals in real time. The moment a deal is submitted, buyers who match are notified automatically.', badge: 'Real-Time' },
              { icon: Award, title: 'Track Record', desc: 'Wholesalers build verified deal histories. Buyers see the data. Credibility on the network opens doors that cold outreach never will.', badge: 'Transparent' },
            ].map((item) => (
              <div key={item.title} className="relative overflow-hidden rounded-3xl bg-navy-950 p-8 group hover:-translate-y-1 transition-all duration-300">
                <div className="absolute top-0 right-0 w-40 h-40 bg-gold-400/5 rounded-full blur-2xl" />
                <div className="relative">
                  <div className="w-12 h-12 bg-gold-400/15 rounded-2xl flex items-center justify-center mb-6">
                    <item.icon className="w-6 h-6 text-gold-400" />
                  </div>
                  <div className="text-xs text-gold-400 font-bold uppercase tracking-widest mb-3">{item.badge}</div>
                  <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-black text-navy-950 tracking-tight mb-3">What Our Members Say</h2>
            <p className="text-slate-500">Trusted by the best wholesalers and cash buyers across the country.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Marcus T.', role: 'Wholesaler · Atlanta, GA', quote: 'Anchor changed my business completely. I submitted a deal and had 7 matched buyers within a few hours. Closed in 8 days. Nothing else comes close.', deals: '14 deals closed' },
              { name: 'Rachel S.', role: 'Cash Buyer · Dallas, TX', quote: 'I get first-look deals in my exact markets before anyone else. The quality is solid and the matching is incredibly accurate to my criteria.', deals: '$1.1M acquired' },
              { name: 'David K.', role: 'Wholesaler · Phoenix, AZ', quote: 'The platform makes dispo so much easier. I submitted my first deal, got matched to serious buyers the same day, and closed within two weeks.', deals: '9 deals closed' },
            ].map((t) => (
              <div key={t.name} className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-lg hover:shadow-navy-950/5 transition-all">
                <div className="flex gap-1 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-gold-400 text-gold-400" />
                  ))}
                </div>
                <p className="text-navy-900 text-sm leading-relaxed mb-6 font-medium">"{t.quote}"</p>
                <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                  <div>
                    <div className="font-bold text-navy-950 text-sm">{t.name}</div>
                    <div className="text-slate-400 text-xs">{t.role}</div>
                  </div>
                  <div className="text-xs bg-navy-50 text-navy-700 px-3 py-1.5 rounded-full font-semibold">{t.deals}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-28 px-6 bg-navy-gradient relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gold-400/5 rounded-full blur-3xl" />
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 border border-gold-400/30 bg-gold-400/10 text-gold-300 text-xs font-bold px-4 py-2 rounded-full mb-8 uppercase tracking-widest">
            Get Started Today — It's Free
          </div>
          <h2 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight leading-tight">
            Ready to Scale<br />
            <span className="text-gold-gradient">Your Dispo?</span>
          </h2>
          <p className="text-slate-400 text-xl mb-12 max-w-xl mx-auto leading-relaxed">
            Join a growing network of wholesalers and cash buyers who are closing more deals, faster, with Anchor Property Group.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={onSignUpWholesaler}
              className="group flex items-center justify-center gap-3 bg-gold-400 hover:bg-gold-300 text-navy-950 px-8 py-4 rounded-xl font-bold text-base transition-all shadow-2xl shadow-gold-400/20 hover:shadow-gold-400/40 hover:-translate-y-0.5"
            >
              Sign Up as Wholesaler
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={onSignUpBuyer}
              className="flex items-center justify-center gap-3 border-2 border-white/20 hover:border-gold-400/50 text-white hover:text-gold-300 px-8 py-4 rounded-xl font-bold text-base transition-all"
            >
              Sign Up as Cash Buyer
            </button>
          </div>
        </div>
      </section>

      {/* ── Contact & Support ── */}
      <section id="contact" className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 border border-navy-200 bg-navy-50 text-navy-600 text-xs font-bold px-4 py-2 rounded-full mb-5 uppercase tracking-widest">
              <MessageSquare className="w-3 h-3" />
              Contact & Support
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-navy-950 tracking-tight mb-4">We're Here to Help</h2>
            <p className="text-slate-500 text-lg max-w-xl mx-auto leading-relaxed">
              Have a question about the network, a deal, or your account? Reach out and our team will get back to you within one business day.
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-10">
            {/* Contact info */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-navy-950 rounded-3xl p-8 text-white">
                <h3 className="text-xl font-black mb-6 tracking-tight">Get in Touch</h3>
                <div className="space-y-5">
                  {[
                    { icon: Mail, label: 'Email Support', value: 'support@anchorpropertygroup.com', sub: 'Response within 24 hours' },
                    { icon: Phone, label: 'Phone', value: '(888) 000-0000', sub: 'Mon–Fri, 9am–6pm EST' },
                  ].map(({ icon: Icon, label, value, sub }) => (
                    <div key={label} className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-gold-400/10 border border-gold-400/20 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Icon className="w-5 h-5 text-gold-400" />
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-0.5">{label}</p>
                        <p className="text-white font-semibold text-sm">{value}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 pt-6 border-t border-white/10">
                  <p className="text-slate-400 text-sm leading-relaxed">
                    For urgent deal matters, log in to your dashboard and use the in-app notification system for fastest response.
                  </p>
                </div>
              </div>

              <div className="bg-gold-50 border border-gold-200 rounded-3xl p-6">
                <h4 className="font-black text-navy-950 mb-2">New to Anchor?</h4>
                <p className="text-slate-600 text-sm leading-relaxed mb-4">Sign up free today and start getting matched to deals or buyers in your market.</p>
                <button onClick={onSignUpBuyer} className="w-full bg-navy-950 hover:bg-navy-800 text-white font-bold py-3 rounded-xl text-sm transition-colors">
                  Create Free Account
                </button>
              </div>
            </div>

            {/* Contact form */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <div className="h-1 bg-gradient-to-r from-gold-400 to-gold-300 rounded-full mb-8 -mx-8 -mt-8 rounded-t-3xl" />
                {contactSent ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                      <CheckCircle className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h3 className="text-xl font-black text-navy-950 mb-2">Message Sent!</h3>
                    <p className="text-slate-500 text-sm leading-relaxed max-w-sm mx-auto">
                      Thanks for reaching out. Our team will review your message and respond within one business day.
                    </p>
                    <button
                      onClick={() => setContactSent(false)}
                      className="mt-6 text-gold-600 font-bold text-sm hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Your Name *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="John Smith"
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="you@example.com"
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Subject *</label>
                      <input
                        type="text"
                        required
                        value={contactForm.subject}
                        onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                        placeholder="Question about joining the network"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Message *</label>
                      <textarea
                        required
                        rows={5}
                        value={contactForm.message}
                        onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                        placeholder="Tell us how we can help..."
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400 resize-none"
                      />
                    </div>
                    {contactError && (
                      <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{contactError}</div>
                    )}
                    <button
                      type="submit"
                      disabled={contactSending}
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-gold-500 to-gold-400 hover:from-gold-400 hover:to-gold-300 text-navy-950 py-3.5 rounded-xl font-black text-sm transition-all shadow-lg shadow-gold-400/20 hover:shadow-gold-400/40 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {contactSending ? (
                        <><div className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />Sending...</>
                      ) : (
                        <><Send className="w-4 h-4" />Send Message</>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-navy-950 border-t border-white/5 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gold-400 rounded-xl flex items-center justify-center">
              <Anchor className="w-5 h-5 text-navy-950" />
            </div>
            <div>
              <div className="font-bold text-white text-sm">Anchor Property Group</div>
              <div className="text-gold-400/70 text-[10px] font-semibold tracking-widest uppercase">Wholesale Dispo Network</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
            <button onClick={onLogin} className="hover:text-slate-300 transition-colors">Log In</button>
            <button onClick={onSignUpWholesaler} className="hover:text-slate-300 transition-colors">Wholesalers</button>
            <button onClick={onSignUpBuyer} className="hover:text-slate-300 transition-colors">Cash Buyers</button>
            <a href="#contact" className="hover:text-slate-300 transition-colors">Contact</a>
          </div>
          <div className="text-slate-600 text-sm text-center">
            © {new Date().getFullYear()} Anchor Property Group. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
