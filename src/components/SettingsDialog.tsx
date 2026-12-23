import { RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ProviderId, Settings } from '../../shared/types.ts';
import { api } from '../api.ts';
import type { StringKey } from '../i18n.ts';
import { useApp, type ThemeChoice } from '../state.tsx';
import { InlineCode } from './InlineCode.tsx';

const PROVIDERS: { id: Settings['provider']; label: StringKey }[] = [
  { id: 'auto', label: 'providerAuto' },
  { id: 'claude-code', label: 'providerClaudeCode' },
  { id: 'anthropic-api', label: 'providerApi' },
];

const MODELS: { id: Settings['model']; label: string }[] = [
  { id: '', label: '' },
  { id: 'opus', label: 'Claude Opus' },
  { id: 'sonnet', label: 'Claude Sonnet' },
  { id: 'haiku', label: 'Claude Haiku' },
  { id: 'fable', label: 'Claude Fable' },
];

const THEMES: { id: ThemeChoice; label: StringKey }[] = [
  { id: 'system', label: 'themeSystem' },
  { id: 'light', label: 'themeLight' },
  { id: 'dark', label: 'themeDark' },
];

export function SettingsDialog() {
  const { t, locale, setLocale, theme, setTheme, meta, setMeta, refreshMeta, setSettingsOpen } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);

  const save = async (patch: Partial<Settings>) => {
    if (!meta) return;
    setError(null);
    try {
      setMeta(await api.saveSettings({ ...meta.settings, ...patch }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const recheck = async () => {
    setBusy(true);
    setError(null);
    try {
      await refreshMeta(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const statusOf = (id: ProviderId) => meta?.providers[id];

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="settings-title"
      onClose={() => setSettingsOpen(false)}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2 id="settings-title">{t('settings')}</h2>
          <button type="button" className="icon-button" onClick={() => ref.current?.close()} aria-label={t('close')}>
            <X size={18} aria-hidden />
          </button>
        </header>

        <section className="setting">
          <h3>{t('language')}</h3>
          <div className="segmented" role="group" aria-label={t('language')}>
            <button type="button" aria-pressed={locale === 'ko'} onClick={() => setLocale('ko')}>
              한국어
            </button>
            <button type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>
              English
            </button>
          </div>
        </section>

        <section className="setting">
          <h3>{t('theme')}</h3>
          <div className="segmented" role="group" aria-label={t('theme')}>
            {THEMES.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={theme === option.id}
                onClick={() => setTheme(option.id)}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
        </section>

        <section className="setting">
          <div className="setting-head">
            <h3>{t('llm')}</h3>
            <button type="button" className="button button-quiet" onClick={recheck} disabled={busy}>
              <RefreshCw size={14} aria-hidden data-spin={busy || undefined} />
              {t('recheck')}
            </button>
          </div>
          <p className="setting-lead">{t('llmLead')}</p>

          <div className="provider-list" role="radiogroup" aria-label={t('llm')}>
            {PROVIDERS.map((option) => {
              const status = option.id === 'auto' ? undefined : statusOf(option.id);
              const selected = meta?.settings.provider === option.id;
              const active = option.id !== 'auto' && meta?.activeProvider === option.id;
              return (
                <label key={option.id} className="provider" data-selected={selected || undefined}>
                  <input
                    type="radio"
                    name="provider"
                    checked={selected ?? false}
                    onChange={() => save({ provider: option.id })}
                  />
                  <span className="provider-body">
                    <span className="provider-name">
                      {t(option.label)}
                      {status && (
                        <span className="pill" data-tone={status.available ? 'ok' : 'muted'}>
                          {active ? t('inUse') : status.available ? t('available') : t('unavailable')}
                        </span>
                      )}
                    </span>
                    <span className="provider-detail">
                      <InlineCode>{option.id === 'auto' ? t('providerAutoHint') : (status?.detail ?? '')}</InlineCode>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <label className="field">
            <span className="field-label">{t('model')}</span>
            <select
              value={meta?.settings.model ?? ''}
              onChange={(e) => save({ model: e.target.value as Settings['model'] })}
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === '' ? t('modelDefault') : m.label}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </section>

        <section className="setting">
          <h3>{t('toolchain')}</h3>
          {meta && (
            <p className="setting-lead">
              {meta.rustc === null
                ? t('toolchainMissing')
                : meta.rustc === meta.contentRustc
                  ? t('toolchainVerified', { version: meta.contentRustc })
                  : `${t('toolchainVerified', { version: meta.contentRustc })} ${t('toolchainDiffers', { mine: meta.rustc })}`}
            </p>
          )}
        </section>
      </div>
    </dialog>
  );
}
