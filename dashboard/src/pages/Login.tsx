import { useState } from 'react';
import { Zap, Copy, Check, ArrowRight, ShieldCheck, Activity, KeyRound, ChevronLeft } from 'lucide-react';
import { API_BASE_URL, setKey } from '../lib/api';

type Step = 'choose' | 'login' | 'register' | 'success';

export function Login({ onLogin }: { onLogin: () => void }) {
  const [step, setStep] = useState<Step>('choose');
  const [name, setName] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [clientName, setClientName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleDemoLogin() {
    setLoading(true);
    setError('');
    try {
      const demoKey = import.meta.env.VITE_DEMO_API_KEY?.trim();
      if (!demoKey) {
        setError('Demo mode is not configured. Create an account or sign in with an API key.');
        return;
      }
      setKey(demoKey);
      onLogin();
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!name.trim()) { setError('Please enter a name'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/clients/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      console.log('Register response:', data);
      if (data.success && data.data?.apiKey) {
        setGeneratedKey(data.data.apiKey);
        setClientName(data.data.name);
        setStep('success');
      } else {
        setError(data.message || 'Registration failed. Try again.');
      }
    } catch (e) {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    if (!apiKeyInput.trim()) { setError('Please enter your API key'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/analytics/overview`, {
        headers: { 'x-api-key': apiKeyInput.trim() },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setKey(apiKeyInput.trim());
        onLogin();
      } else {
        setError(data.message || 'Invalid API key. Check and try again.');
      }
    } catch {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function copyKey() {
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function enterDashboard() {
    setKey(generatedKey);
    onLogin();
  }

  return (
    <main className="min-h-screen bg-[#f4f6fa] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[1040px] min-h-[650px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.12)] grid lg:grid-cols-[430px_1fr]">
        <section className="hidden lg:flex flex-col justify-between bg-[#111827] px-10 py-9 text-white">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500">
                <Zap size={20} fill="currentColor" />
              </div>
              <div>
                <p className="text-base font-semibold">WebhookEngine</p>
                <p className="text-xs text-slate-400">Delivery infrastructure</p>
              </div>
            </div>

            <div className="mt-20">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Reliable delivery</p>
              <h1 className="max-w-sm text-4xl font-semibold leading-[1.12] tracking-tight">
                Webhook operations, managed with confidence.
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">
                Monitor events, retry failures, and manage endpoint delivery from one operational dashboard.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Activity, label: 'Monitoring', value: 'Live' },
              { icon: ShieldCheck, label: 'Security', value: 'HMAC' },
              { icon: KeyRound, label: 'Delivery', value: 'Queued' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3">
                <Icon size={15} className="mb-3 text-indigo-300" />
                <p className="text-xs text-slate-400">{label}</p>
                <p className="mt-1 text-sm font-medium text-white">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex min-h-[650px] flex-col bg-white px-6 py-6 sm:px-10 lg:px-14">
          <div className="flex items-center justify-between lg:justify-end">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Zap size={16} fill="currentColor" />
              </div>
              <span className="text-sm font-semibold text-slate-900">WebhookEngine</span>
            </div>
            {step !== 'success' && (
              <p className="hidden text-sm text-slate-500 sm:block">
                {step === 'register' ? 'Already have an account?' : 'New to WebhookEngine?'}
                <button
                  onClick={() => {
                    setStep(step === 'register' ? 'login' : 'register');
                    setError('');
                  }}
                  className="ml-2 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {step === 'register' ? 'Sign in' : 'Create account'}
                </button>
              </p>
            )}
          </div>

          <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col justify-center">
            {step === 'choose' && (
              <>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Welcome back</h2>
                <p className="mt-2 text-sm text-slate-500">Sign in to manage your webhook infrastructure.</p>
                <div className="mt-8 space-y-3">
                  <button
                    onClick={() => { setStep('login'); setError(''); }}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Sign in with API key
                    <ArrowRight size={16} />
                  </button>
                  <button
                    onClick={() => { setStep('register'); setError(''); }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Create a new account
                  </button>
                  {import.meta.env.VITE_DEMO_API_KEY?.trim() && (
                    <button
                      onClick={handleDemoLogin}
                      disabled={loading}
                      className="w-full rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50"
                    >
                      Continue with demo workspace
                    </button>
                  )}
                </div>
              </>
            )}

            {step === 'register' && (
              <>
                <button
                  onClick={() => setStep('choose')}
                  className="mb-8 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
                >
                  <ChevronLeft size={16} />
                  Back
                </button>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Create your workspace</h2>
                <p className="mt-2 text-sm text-slate-500">Set up an account to start sending and tracking webhook events.</p>
                <div className="mt-8 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Workspace name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleRegister()}
                      placeholder="Acme Engineering"
                      autoFocus
                      className="h-12 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </div>
                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}
                  <button
                    onClick={handleRegister}
                    disabled={loading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Creating workspace...' : 'Create workspace'}
                    {!loading && <ArrowRight size={16} />}
                  </button>
                  <p className="text-center text-xs leading-5 text-slate-400 sm:hidden">
                    Already have an account?{' '}
                    <button onClick={() => setStep('login')} className="font-semibold text-indigo-600">Sign in</button>
                  </p>
                </div>
              </>
            )}

            {step === 'login' && (
              <>
                <button
                  onClick={() => setStep('choose')}
                  className="mb-8 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
                >
                  <ChevronLeft size={16} />
                  Back
                </button>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Sign in</h2>
                <p className="mt-2 text-sm text-slate-500">Enter the API key issued to your workspace.</p>
                <div className="mt-8 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">API key</label>
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={e => setApiKeyInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleLogin()}
                      placeholder="whe_..."
                      autoFocus
                      className="h-12 w-full rounded-lg border border-slate-300 px-3.5 font-mono text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </div>
                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}
                  <button
                    onClick={handleLogin}
                    disabled={loading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Verifying key...' : 'Sign in'}
                    {!loading && <ArrowRight size={16} />}
                  </button>
                  <p className="text-center text-xs leading-5 text-slate-400 sm:hidden">
                    New to WebhookEngine?{' '}
                    <button onClick={() => setStep('register')} className="font-semibold text-indigo-600">Create account</button>
                  </p>
                </div>
              </>
            )}

            {step === 'success' && (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
                  <Check size={20} />
                </div>
                <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">Workspace created</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Your API key is ready. Store it securely; it cannot be retrieved again.
                </p>
                <div className="mt-8">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">API key for {clientName}</span>
                    <button
                      onClick={copyKey}
                      className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-4">
                    <code className="break-all text-xs leading-6 text-slate-700">{generatedKey}</code>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  <button
                    onClick={enterDashboard}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Enter dashboard
                    <ArrowRight size={16} />
                  </button>
                  <button
                    onClick={copyKey}
                    className="h-11 w-full rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Copy API key
                  </button>
                </div>
              </>
            )}
          </div>

          <p className="text-center text-xs text-slate-400">
            Secure workspace access
          </p>
        </section>
      </div>
    </main>
  );
}