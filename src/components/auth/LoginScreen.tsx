import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { COMPANY_PROFILE } from '../../translations';
import { MetallicLogo } from '../common/MetallicLogo';
import { Button, Input } from '../ui';
import {
  Fingerprint,
  Lock,
  User,
  AlertCircle,
  Globe,
  Sun,
  Moon,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const {
    t,
    language,
    setLanguage,
    theme,
    toggleTheme,
    loginWithCredentials,
    loginWithBiometrics,
    loginWithGoogle,
  } = useApp();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBiometricScanning, setIsBiometricScanning] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [biometricFeedback, setBiometricFeedback] = useState<string | null>(null);

  const isRtl = language === 'ar';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const result = loginWithCredentials(username, password);
    if (!result.success) {
      setErrorMessage(
        result.error ||
          (isRtl ? 'فشل تسجيل الدخول. يرجى التحقق من بيانات الحساب.' : 'Sign in failed. Please verify credentials.')
      );
    }
  };

  const handleBiometricAuth = async () => {
    setErrorMessage(null);
    setIsBiometricScanning(true);
    setBiometricFeedback(t.biometricScanning);
    try {
      const ok = await loginWithBiometrics();
      if (ok) {
        setBiometricFeedback(t.biometricSuccess);
      }
    } catch {
      setErrorMessage(isRtl ? 'تعذر التحقق من البصمة البيومترية' : 'Biometric verification failed');
      setIsBiometricScanning(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsGoogleSigningIn(true);
    try {
      const res = await loginWithGoogle();
      if (!res.success && res.error) {
        setErrorMessage(res.error);
      }
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full flex flex-col justify-between bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1220] dark:text-slate-100 transition-colors"
    >
      {/* Top Bar */}
      <div className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <MetallicLogo size="md" showSubtitle={true} />

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<Globe className="w-3.5 h-3.5" />}
            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
          >
            {t.switchLang}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
            icon={
              theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" />
              )
            }
          >
            <span className="hidden sm:inline">{theme === 'dark' ? t.lightMode : t.darkMode}</span>
          </Button>
        </div>
      </div>

      {/* Centered Auth Card */}
      <div className="w-full max-w-md mx-auto px-4 py-6">
        <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] shadow-lg p-7 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <MetallicLogo size="xl" showSubtitle={false} collapsed={true} />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-4">{t.loginTitle}</h1>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
              {isRtl ? COMPANY_PROFILE.clientNameAr : COMPANY_PROFILE.clientNameEn}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs leading-relaxed">
              {t.loginSubtitle}
            </p>
          </div>

          {/* Cloud Auth + Biometric Auth Section */}
          <div className="mb-5 space-y-3">
            <Button
              type="button"
              variant="gold"
              size="md"
              className="w-full"
              loading={isGoogleSigningIn}
              onClick={handleGoogleSignIn}
            >
              {isRtl ? 'تسجيل الدخول عبر حساب Google (المزامنة السحابية)' : 'Sign in with Google (Cloud Sync)'}
            </Button>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex flex-col items-center text-center">
              <button
                type="button"
                onClick={handleBiometricAuth}
                disabled={isBiometricScanning}
                className="w-12 h-12 rounded-xl bg-[#0B1220] dark:bg-[#1B263B] text-[#C9A24D] border border-slate-300 dark:border-[#324464] hover:border-[#B48A3E] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
              >
                <Fingerprint className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleBiometricAuth}
                disabled={isBiometricScanning}
                className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
              >
                {t.biometricLogin}
              </button>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtl
                  ? 'Touch ID · Face ID · دخول سريع لمساحة العمل المحلية'
                  : 'Touch ID · Face ID · Quick Local Workspace Access'}
              </span>

              {biometricFeedback && (
                <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{biometricFeedback}</span>
                </div>
              )}
            </div>
          </div>

          <div className="relative flex py-2 items-center mb-5">
            <div className="flex-grow border-t border-slate-200 dark:border-[#223049]" />
            <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isRtl ? 'أو بيانات الحساب المعتمد' : 'Or Admin Credentials'}
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-[#223049]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={t.usernameOrEmail}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isRtl ? 'أدخل المعرف الهندسي أو البريد الإلكتروني' : 'Enter operator ID or email'}
              startIcon={<User className="w-4 h-4" />}
              className="font-mono"
              required
            />

            <Input
              label={t.password}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              startIcon={<Lock className="w-4 h-4" />}
              className="font-mono"
              required
            />

            <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
                <span>
                  {isRtl
                    ? 'تحقق مشفر عبر SHA-256 أو عبر بوابة Google Cloud للمزامنة السحابية'
                    : 'SHA-256 verified operator access or Google Cloud Sync'}
                </span>
              </span>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" icon={<KeyRound className="w-4 h-4" />}>
              {t.loginBtn}
            </Button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="w-full text-center py-4 px-4 text-[11px] text-slate-500 dark:text-slate-400">
        {COMPANY_PROFILE.platformFullNameAr} · {COMPANY_PROFILE.phonesDisplay}
      </div>
    </div>
  );
};
