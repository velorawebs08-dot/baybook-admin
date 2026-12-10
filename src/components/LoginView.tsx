import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  loadUserProfile,
  sendEmailOtp,
  verifyEmailOtp,
} from '../services/baybookService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { SITE_DATA } from '../siteData';
import { UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { IllustrationImage } from './IllustrationImage';
import { ScreenGate } from './ScreenGate';

interface LoginViewProps {
  onSuccess: (user: UserProfile) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [mode, setMode] = useState<'new' | 'returning'>('new');
  const [step, setStep] = useState<'details' | 'otp'>('details');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(60);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'otp' || resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, resendSeconds]);

  useEffect(() => {
    if (step === 'otp') {
      window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [step]);

  const validateEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const handleContinueDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendNotice(null);

    if (!isSupabaseConfigured) {
      setError(
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are missing.'
      );
      return;
    }

    if (mode === 'new' && fullName.trim().length < 2) {
      setError('Please enter your full name so we know how to greet you.');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSending(true);
    try {
      await sendEmailOtp({
        mode,
        email,
        fullName: mode === 'new' ? fullName : undefined,
      });
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(60);
      setStep('otp');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send verification code right now.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      setError(null);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setOtpDigits(next);
      setError(null);
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    setError(null);

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setResendNotice(null);

    const entered = otpDigits.join('');
    if (entered.length < 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setIsVerifying(true);
    try {
      const authUser = await verifyEmailOtp({ email, token: entered });
      const profile = await loadUserProfile(authUser);
      onSuccess(profile);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to verify that code. Please try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || isSending) return;
    setError(null);
    setResendNotice(null);
    setIsSending(true);
    try {
      await sendEmailOtp({
        mode,
        email,
        fullName: mode === 'new' ? fullName : undefined,
      });
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(60);
      setResendNotice('A new 6-digit code has been sent to your email.');
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to resend code right now.'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ScreenGate
      requiredImages={[SITE_DATA.images.logo, SITE_DATA.images.login]}
      nextImages={[SITE_DATA.images.home, SITE_DATA.images.noBookings]}
      loaderText="Loading sign in..."
    >
      <div className="min-h-[100dvh] bg-[var(--color-bg)] px-4 pb-safe pt-6 text-[var(--color-text)] md:px-6 lg:px-10">
        <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-md flex-col justify-between pb-4 md:max-w-[1200px]">
          {/* Top brand bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-h-[44px] items-center">
              <BrandLogo />
            </div>
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {SITE_DATA.tagline}
            </span>
          </div>

          {/* 2-Column on tablet/desktop: Illustration Left, Form Right */}
          <motion.div
            key={step}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="my-6 w-full md:my-auto md:grid md:grid-cols-12 md:items-center md:gap-10 lg:gap-16"
          >
            <div className="md:col-span-6">
              <IllustrationImage
                src={SITE_DATA.images.login}
                alt="Secure sign in illustration for BayBook"
                className="mb-5 md:mb-0"
                imgClassName="max-h-[28dvh] md:max-h-[380px] lg:max-h-[480px]"
              />
            </div>

            <div className="mx-auto w-full max-w-[480px] md:col-span-6 md:mx-0">
              {step === 'details' ? (
                <div>
                  <h1 className="font-heading text-2xl font-bold leading-snug text-[var(--color-text)] sm:text-3xl">
                    Quick and secure sign in.
                  </h1>
                  <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
                    Enter your details to receive a 6-digit verification code.
                  </p>

                  {/* Mode switch */}
                  <div
                    role="tablist"
                    aria-label="Account type"
                    className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'new'}
                      onClick={() => {
                        setMode('new');
                        setError(null);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-lg px-3 text-sm font-medium transition-all whitespace-nowrap ${
                        mode === 'new'
                          ? 'bg-[var(--color-bg)] text-[var(--color-accent)] shadow-xs'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      New visitor
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'returning'}
                      onClick={() => {
                        setMode('returning');
                        setError(null);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-lg px-3 text-sm font-medium transition-all whitespace-nowrap ${
                        mode === 'returning'
                          ? 'bg-[var(--color-bg)] text-[var(--color-accent)] shadow-xs'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      Returning client
                    </button>
                  </div>

                  <form onSubmit={handleContinueDetails} noValidate className="mt-5 space-y-4">
                    {mode === 'new' && (
                      <div>
                        <label
                          htmlFor="login-fullname"
                          className="block text-xs font-medium text-[var(--color-text)]"
                        >
                          Full name
                        </label>
                        <input
                          id="login-fullname"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/60 focus:border-[var(--color-accent)] focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-[var(--color-text)]"
                      >
                        Email address
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/60 focus:border-[var(--color-accent)] focus:outline-none"
                      />
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSending}
                      className="mt-2 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65"
                    >
                      <span>{isSending ? 'Sending code...' : 'Send verification code'}</span>
                      {!isSending && <ArrowRight className="h-4 w-4" />}
                    </button>
                  </form>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setError(null);
                      setResendNotice(null);
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Edit email</span>
                  </button>

                  <h1 className="mt-1 font-heading text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
                    Enter your 6-digit code.
                  </h1>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)] break-words">
                    We sent a 6-digit verification code to{' '}
                    <span className="font-medium text-[var(--color-text)]">{email}</span>. Check
                    your inbox or spam folder.
                  </p>

                  {resendNotice && (
                    <p
                      role="status"
                      className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text)]"
                    >
                      {resendNotice}
                    </p>
                  )}

                  <form onSubmit={handleVerifyOtp} className="mt-5">
                    <div className="grid grid-cols-6 gap-2">
                      {otpDigits.map((digit, index) => (
                        <input
                          key={index}
                          ref={(el) => {
                            otpRefs.current[index] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={index === 0 ? 'one-time-code' : 'off'}
                          maxLength={6}
                          aria-label={`Digit ${index + 1}`}
                          value={digit}
                          onChange={(e) => handleOtpChange(index, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          className="h-12 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-center font-mono text-lg font-semibold text-[var(--color-text)] tabular-nums transition-colors focus:border-[var(--color-accent)] focus:outline-none sm:h-14"
                        />
                      ))}
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isVerifying}
                      className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65"
                    >
                      <Check className="h-4 w-4" />
                      <span>{isVerifying ? 'Verifying...' : 'Verify and continue'}</span>
                    </button>

                    <div className="mt-3 flex items-center justify-center">
                      <button
                        type="button"
                        disabled={resendSeconds > 0 || isSending}
                        onClick={handleResend}
                        className={`min-h-[44px] px-4 text-sm transition-colors ${
                          resendSeconds > 0 || isSending
                            ? 'cursor-default text-[var(--color-text-secondary)] tabular-nums'
                            : 'cursor-pointer font-medium text-[var(--color-accent)] hover:underline'
                        }`}
                      >
                        {isSending
                          ? 'Sending code...'
                          : resendSeconds > 0
                            ? `Resend code in ${resendSeconds}s`
                            : 'Resend verification code'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </motion.div>

          <p className="text-center text-xs text-[var(--color-text-secondary)] md:text-left">
            Your session stays active on this device until you log out.
          </p>
        </div>
      </div>
    </ScreenGate>
  );
}
