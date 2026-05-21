import { useState } from 'react';
import { Anchor, Eye, EyeOff, Building2, User, ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface AuthProps {
  onBack: () => void;
  defaultRole?: 'wholesaler' | 'buyer';
  defaultMode?: 'login' | 'register';
}

type Mode = 'login' | 'register' | 'forgot' | 'reset_sent';

export default function Auth({ onBack, defaultRole = 'wholesaler', defaultMode = 'login' }: AuthProps) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [role, setRole] = useState<'wholesaler' | 'buyer'>(defaultRole);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', companyName: '', phone: '' });
  const upd = (f: string, v: string) => setForm((p) => ({ ...p, [f]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(form.email, form.password);
        if (error) setError(error.message);
      } else if (mode === 'register') {
        if (!form.firstName || !form.lastName) { setError('Please enter your first and last name.'); return; }
        const { error } = await signUp(form.email, form.password, role, form.firstName, form.lastName, form.companyName, form.phone);
        if (error) setError(error.message);
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
          redirectTo: `${window.location.origin}?reset=true`,
        });
        if (error) {
          setError(error.message);
        } else {
          setMode('reset_sent');
        }
      }
    } finally { setLoading(false); }
  };

  const goToLogin = () => { setMode('login'); setError(''); };

  // Reset sent confirmation screen
  if (mode === 'reset_sent') {
    return (
      <div className="min-h-screen bg-navy-gradient flex flex-col">
        <div className="px-6 py-5 flex items-center gap-4">
          <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex items-center gap-3 ml-2">
            <div className="w-8 h-8 bg-gold-400 rounded-lg flex items-center justify-center">
              <Anchor className="w-4 h-4 text-navy-950" />
            </div>
            <span className="font-bold text-white text-sm">Anchor Property Group</span>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-3xl shadow-2xl shadow-black/40 overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-500" />
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-8 h-8 text-emerald-500" />
                </div>
                <h1 className="text-2xl font-black text-navy-950 mb-2 tracking-tight">Check Your Email</h1>
                <p className="text-slate-500 text-sm leading-relaxed mb-2">
                  We sent a password reset link to
                </p>
                <p className="text-navy-950 font-bold text-sm mb-6 break-all">{form.email}</p>
                <p className="text-slate-400 text-xs leading-relaxed mb-8">
                  Click the link in the email to reset your password. The link expires in 1 hour. Check your spam folder if you don't see it.
                </p>
                <button
                  onClick={goToLogin}
                  className="w-full bg-gradient-to-r from-gold-500 to-gold-400 hover:from-gold-400 hover:to-gold-300 text-navy-950 py-3.5 rounded-xl font-black text-sm transition-all shadow-lg shadow-gold-400/20"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-gradient flex flex-col">
      {/* Header */}
      <div className="px-6 py-5 flex items-center gap-4">
        <button
          onClick={mode === 'forgot' ? goToLogin : onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> {mode === 'forgot' ? 'Back to Sign In' : 'Back'}
        </button>
        <div className="flex items-center gap-3 ml-2">
          <div className="w-8 h-8 bg-gold-400 rounded-lg flex items-center justify-center">
            <Anchor className="w-4 h-4 text-navy-950" />
          </div>
          <span className="font-bold text-white text-sm">Anchor Property Group</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="bg-white rounded-3xl shadow-2xl shadow-black/40 overflow-hidden">
            {/* Top accent */}
            <div className="h-1.5 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-500" />

            <div className="p-8">
              <div className="text-center mb-8">
                <h1 className="text-2xl font-black text-navy-950 mb-1.5 tracking-tight">
                  {mode === 'login' && 'Welcome Back'}
                  {mode === 'register' && 'Create Your Account'}
                  {mode === 'forgot' && 'Reset Your Password'}
                </h1>
                <p className="text-slate-500 text-sm">
                  {mode === 'login' && 'Sign in to your Anchor account'}
                  {mode === 'register' && 'Join the #1 wholesale dispo network'}
                  {mode === 'forgot' && "Enter your email and we'll send a reset link"}
                </p>
              </div>

              {/* Role picker (register only) */}
              {mode === 'register' && (
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {([
                    { value: 'wholesaler', label: 'Wholesaler', Icon: Building2, sub: 'Submit deals' },
                    { value: 'buyer', label: 'Cash Buyer', Icon: User, sub: 'Find deals' },
                  ] as const).map(({ value, label, Icon, sub }) => (
                    <button key={value} type="button" onClick={() => setRole(value)}
                      className={`flex flex-col items-center gap-1.5 p-4 rounded-2xl border-2 transition-all ${
                        role === value
                          ? 'border-gold-400 bg-gold-50 shadow-lg shadow-gold-400/10'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${role === value ? 'bg-gold-100' : 'bg-slate-100'}`}>
                        <Icon className={`w-5 h-5 ${role === value ? 'text-gold-700' : 'text-slate-500'}`} />
                      </div>
                      <span className={`text-sm font-bold ${role === value ? 'text-navy-950' : 'text-slate-600'}`}>{label}</span>
                      <span className={`text-xs ${role === value ? 'text-gold-600' : 'text-slate-400'}`}>{sub}</span>
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">First Name</label>
                        <input type="text" required value={form.firstName} onChange={(e) => upd('firstName', e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400" placeholder="John" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Last Name</label>
                        <input type="text" required value={form.lastName} onChange={(e) => upd('lastName', e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400" placeholder="Smith" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Company Name</label>
                      <input type="text" value={form.companyName} onChange={(e) => upd('companyName', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400" placeholder="Smith Properties LLC" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Phone</label>
                      <input type="tel" value={form.phone} onChange={(e) => upd('phone', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400" placeholder="(555) 000-0000" />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-xs font-bold text-navy-800 mb-1.5 uppercase tracking-wide">Email Address</label>
                  <input type="email" required value={form.email} onChange={(e) => upd('email', e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400" placeholder="you@example.com" />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-navy-800 uppercase tracking-wide">Password</label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => { setMode('forgot'); setError(''); }}
                          className="text-xs text-gold-600 font-semibold hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input type={showPassword ? 'text' : 'password'} required minLength={6} value={form.password} onChange={(e) => upd('password', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent text-navy-950 placeholder:text-slate-400 pr-11" placeholder="Minimum 6 characters" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>
                )}

                <button type="submit" disabled={loading}
                  className="w-full bg-gradient-to-r from-gold-500 to-gold-400 hover:from-gold-400 hover:to-gold-300 text-navy-950 py-3.5 rounded-xl font-black text-sm transition-all shadow-lg shadow-gold-400/20 hover:shadow-gold-400/40 disabled:opacity-60 disabled:cursor-not-allowed mt-2">
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In'
                    : mode === 'forgot'
                    ? 'Send Reset Link'
                    : `Create ${role === 'wholesaler' ? 'Wholesaler' : 'Buyer'} Account`}
                </button>
              </form>

              <div className="mt-6 text-center text-sm text-slate-500">
                {mode === 'login' ? (
                  <>Don't have an account?{' '}
                    <button onClick={() => { setMode('register'); setError(''); }} className="text-gold-600 font-bold hover:underline">Sign up free</button>
                  </>
                ) : mode === 'register' ? (
                  <>Already have an account?{' '}
                    <button onClick={goToLogin} className="text-gold-600 font-bold hover:underline">Sign in</button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
