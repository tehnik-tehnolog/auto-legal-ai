import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Moon, Sun, User as UserIcon } from 'lucide-react';
import type { ChatMessage, ThemeMode, UserProfileMeta } from '../types/rag';
import { apiFetch, setStoredDeviceToken } from '../utils/api';
import { UiIcon } from './UiIcon';

interface AuthGateProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserProfileMeta, messages: ChatMessage[]) => void;
}

type AuthMode = 'login' | 'register';

export const AuthGate: React.FC<AuthGateProps> = ({
  theme,
  onToggleTheme,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [guestSubmitting, setGuestSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setPassword('');
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      const cleanIdentifier = identifier.trim();
      if (!cleanIdentifier) {
        setError('Введите имя пользователя или Email.');
        return;
      }
      if (!password) {
        setError('Введите пароль.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await apiFetch<{
          authenticated: boolean;
          profile: UserProfileMeta;
          messages: ChatMessage[];
          deviceToken: string;
        }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: cleanIdentifier, password }),
        });

        setStoredDeviceToken(res.deviceToken);
        onAuthenticated(res.profile, res.messages || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка входа. Попробуйте ещё раз.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUsername.length < 2) {
      setError('Имя пользователя должно содержать минимум 2 символа.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError('Введите корректный адрес электронной почты (например: lawyer@company.ru).');
      return;
    }
    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        authenticated: boolean;
        profile: UserProfileMeta;
        messages: ChatMessage[];
        deviceToken: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: cleanUsername,
          email: cleanEmail,
          password,
        }),
      });

      setStoredDeviceToken(res.deviceToken);
      onAuthenticated(res.profile, res.messages || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestLogin = async () => {
    setError(null);
    setGuestSubmitting(true);
    try {
      const res = await apiFetch<{
        authenticated: boolean;
        profile: UserProfileMeta;
        messages: ChatMessage[];
        deviceToken: string;
      }>('/api/auth/guest', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      setStoredDeviceToken(res.deviceToken);
      onAuthenticated(res.profile, res.messages || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка гостевого входа. Попробуйте ещё раз.');
    } finally {
      setGuestSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9] transition-colors">
      <header className="flex items-center justify-end px-4 sm:px-6 py-4">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
          aria-label="Переключить тему"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 pb-10 sm:pb-16">
        <div className="w-full max-w-md bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center shrink-0">
              <UiIcon name="court" theme={theme} size={22} alt="Юридический ассистент" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                Юридический RAG-ассистент
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Правовая база РФ · ГК · НК · КоАП · ВС РФ · ПДД
              </p>
            </div>
          </div>

          {/* Segmented Auth Mode Switcher */}
          <div
            role="tablist"
            aria-label="Способ авторизации"
            className="grid grid-cols-2 gap-1 p-1 mb-6 rounded-lg bg-slate-100 dark:bg-[#0B0F17] border border-[#E2E8F0] dark:border-[#1E293B]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Войти
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Зарегистрироваться
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'login' ? (
              <div>
                <label
                  htmlFor="auth-identifier"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Имя пользователя или Email
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ivanov или lawyer@company.ru"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
                />
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Имя пользователя
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Алексей Соколов"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="lawyer@company.ru"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Пароль
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Введите пароль' : 'Минимум 6 символов'}
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-base sm:text-sm rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || guestSubmitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {submitting
                  ? mode === 'login'
                    ? 'Вход в систему...'
                    : 'Создание профиля...'
                  : mode === 'login'
                    ? 'Войти'
                    : 'Зарегистрироваться'}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-[#E2E8F0] dark:border-[#1E293B]" />
            <span className="px-3 text-xs text-slate-400 dark:text-slate-500">или</span>
            <div className="flex-1 border-t border-[#E2E8F0] dark:border-[#1E293B]" />
          </div>

          <button
            type="button"
            disabled={submitting || guestSubmitting}
            onClick={() => void handleGuestLogin()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserIcon className="w-4 h-4" />
            <span>{guestSubmitting ? 'Создание гостевой сессии...' : 'Войти как гость'}</span>
          </button>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Устройство запоминается автоматически для быстрого повторного входа.
          </p>
        </div>
      </main>
    </div>
  );
};
