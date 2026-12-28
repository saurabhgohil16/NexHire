import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Key,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/components/ui/ToastProvider';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SectionHeader,
} from '@/components/ui/primitives';
import ThemedSelect from '@/components/ui/ThemedSelect';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';

const CREDENTIAL_POLICY_OPTIONS = [
  { value: 'personal_preferred', label: 'Personal Key Preferred, Platform Fallback' },
  { value: 'personal_only', label: 'Personal API Key Only' },
  { value: 'platform_preferred', label: 'Platform Key Preferred, Personal Fallback' },
  { value: 'platform_only', label: 'Platform API Key Only' },
];

const CAPABILITY_LABELS = [
  ['json', 'JSON'],
  ['tools', 'Tools'],
  ['streaming', 'Stream'],
  ['vision', 'Vision'],
  ['audio', 'Audio'],
];

const SettingsPage = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [providers, setProviders] = useState([]);
  const [preferredProvider, setPreferredProvider] = useState(user?.preferredAIProvider || 'gemini');
  const [preferredModel, setPreferredModel] = useState('');
  const [credentialPolicy, setCredentialPolicy] = useState('platform_preferred');

  const [editingProviderId, setEditingProviderId] = useState('gemini');
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [removingId, setRemovingId] = useState('');

  const applyCatalog = (data, toastMsg = null) => {
    if (!data?.success) return;
    if (Array.isArray(data.providers)) setProviders(data.providers);
    if (data.preferredAIProvider) setPreferredProvider(data.preferredAIProvider);
    setPreferredModel(data.preferredAIModel || '');
    if (data.aiCredentialPolicy) setCredentialPolicy(data.aiCredentialPolicy);
    if (toastMsg) showToast(toastMsg, 'success', 6000);
  };

  useEffect(() => {
    let active = true;
    axiosInstance
      .get('/user/ai/providers')
      .then((res) => {
        if (active && res.data?.success) {
          applyCatalog(res.data);
          setEditingProviderId(res.data.preferredAIProvider || 'gemini');
        }
      })
      .catch(() => {
        if (active) showToast('Could not load AI provider catalog.', 'error', 6000);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProviderMeta = useMemo(
    () => providers.find((p) => p.id === preferredProvider) || null,
    [providers, preferredProvider]
  );

  const editingProviderMeta = useMemo(
    () => providers.find((p) => p.id === editingProviderId) || null,
    [providers, editingProviderId]
  );

  const selectedModelMeta = useMemo(() => {
    if (!selectedProviderMeta) return null;
    return (
      selectedProviderMeta.models.find((m) => m.id === preferredModel) ||
      selectedProviderMeta.models[0] ||
      null
    );
  }, [selectedProviderMeta, preferredModel]);

  const handlePreferenceUpdate = async (partial, msg = 'AI preferences updated.') => {
    const prev = { preferredProvider, preferredModel, credentialPolicy };
    if (partial.preferredAIProvider) setPreferredProvider(partial.preferredAIProvider);
    if (partial.preferredAIModel !== undefined) setPreferredModel(partial.preferredAIModel);
    if (partial.aiCredentialPolicy) setCredentialPolicy(partial.aiCredentialPolicy);

    setSavingPrefs(true);
    try {
      const res = await axiosInstance.put('/user/ai/preferences', partial);
      applyCatalog(res.data, msg);
    } catch (err) {
      setPreferredProvider(prev.preferredProvider);
      setPreferredModel(prev.preferredModel);
      setCredentialPolicy(prev.credentialPolicy);
      showToast(err.response?.data?.message || 'Failed to update AI preferences.', 'error', 6000);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSaveKey = async () => {
    if (!editingProviderMeta || !keyInput.trim()) return;
    setSavingKey(true);
    try {
      const res = await axiosInstance.post(`/user/ai/providers/${editingProviderId}/key`, {
        apiKey: keyInput.trim(),
      });
      applyCatalog(res.data, `${editingProviderMeta.name} API key saved securely.`);
      setKeyInput('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save API key.', 'error', 6000);
    } finally {
      setSavingKey(false);
    }
  };

  const handleValidateKey = async (providerId) => {
    setValidating(true);
    try {
      const res = await axiosInstance.post(`/user/ai/providers/${providerId}/validate`, {
        ...(providerId === editingProviderId && keyInput.trim()
          ? { apiKey: keyInput.trim() }
          : {}),
      });
      showToast(
        res.data?.message || 'Validation finished.',
        res.data?.valid ? 'success' : 'error',
        6000
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Validation failed.', 'error', 6000);
    } finally {
      setValidating(false);
    }
  };

  const handleRemoveKey = async (providerId, name) => {
    setRemovingId(providerId);
    try {
      const res = await axiosInstance.delete(`/user/ai/providers/${providerId}/key`);
      applyCatalog(res.data, `${name} API key removed.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove API key.', 'error', 6000);
    } finally {
      setRemovingId('');
    }
  };

  return (
    <PageWrapper>
      <div className="w-full max-w-5xl space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Profile & Settings"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Manage your NexHire profile, theme preference, and multi-provider AI gateway."
        />

        {/* Profile Overview */}
        <SlitRiseCard delay={0.03}>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <Avatar name={user?.name || 'User'} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-base font-bold text-foreground truncate">
                    {user?.name || 'NexHire Candidate'}
                  </h2>
                  {user?.preparationLevel && (
                    <Badge variant="primary" className="capitalize">
                      {user.preparationLevel}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted truncate">{user?.email || ''}</p>
              </div>
              <UserIcon size={18} className="text-subtle shrink-0 hidden sm:block" />
            </div>
            {Array.isArray(user?.targetCompanies) && user.targetCompanies.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 flex-wrap">
                <span className="text-xs text-subtle mr-1">Targets:</span>
                {user.targetCompanies.map((c) => (
                  <Badge key={c} variant="neutral">{c}</Badge>
                ))}
              </div>
            )}
          </Card>
        </SlitRiseCard>

        {/* Appearance */}
        <SlitRiseCard delay={0.06}>
          <Card className="p-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground">Dark Mode</h2>
              <p className="text-xs text-muted mt-0.5">
                Switch between the light-first workspace and dark obsidian theme.
              </p>
            </div>
            <ThemeRevealToggle
              theme={theme}
              onThemeChange={setTheme}
              className="size-11"
              iconClassName="size-5"
            />
          </Card>
        </SlitRiseCard>

        {/* AI Gateway Routing & Policy */}
        <SlitRiseCard delay={0.09}>
          <Card className="p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <Key size={18} className="text-primary" />
                <SectionHeader title="AI Gateway & Providers (BYOK)" />
              </div>
              <p className="text-sm text-muted">
                Connect your own API keys from 8 supported providers. Keys are encrypted with AES-256-GCM and never returned to the browser.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Preferred Provider
                </label>
                <ThemedSelect
                  value={preferredProvider}
                  disabled={savingPrefs || providers.length === 0}
                  onChange={(e) => {
                    const nextProv = e.target.value;
                    const meta = providers.find((p) => p.id === nextProv);
                    handlePreferenceUpdate(
                      {
                        preferredAIProvider: nextProv,
                        preferredAIModel: meta?.defaultModel || '',
                      },
                      `Switched preferred provider to ${meta?.name || nextProv}.`
                    );
                  }}
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </ThemedSelect>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Preferred Model
                </label>
                <ThemedSelect
                  value={preferredModel || selectedProviderMeta?.defaultModel || ''}
                  disabled={savingPrefs || !selectedProviderMeta}
                  onChange={(e) =>
                    handlePreferenceUpdate(
                      {
                        preferredAIProvider: preferredProvider,
                        preferredAIModel: e.target.value,
                      },
                      'Preferred AI model updated.'
                    )
                  }
                >
                  {(selectedProviderMeta?.models || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </ThemedSelect>
              </div>
            </div>

            {selectedModelMeta && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-xs text-subtle mr-1">Capabilities:</span>
                {CAPABILITY_LABELS.map(([cap, label]) => (
                  <Badge
                    key={cap}
                    variant={selectedModelMeta.capabilities?.[cap] ? 'success' : 'neutral'}
                  >
                    {label}
                  </Badge>
                ))}
                <span className="text-xs text-subtle ml-auto tabular-nums">
                  {Math.round((selectedModelMeta.contextWindow || 0) / 1000)}k ctx
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-border">
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Credential Policy
              </label>
              <ThemedSelect
                value={credentialPolicy}
                disabled={savingPrefs}
                onChange={(e) =>
                  handlePreferenceUpdate(
                    { aiCredentialPolicy: e.target.value },
                    'Credential fallback policy updated.'
                  )
                }
              >
                {CREDENTIAL_POLICY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </ThemedSelect>
            </div>
          </Card>
        </SlitRiseCard>

        {/* Provider Key Manager */}
        <SlitRiseCard delay={0.12}>
          <Card className="p-6 space-y-5">
            <SectionHeader title="Manage Provider Keys" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {providers.map((p) => {
                const isSelected = editingProviderId === p.id;
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setEditingProviderId(p.id);
                      setKeyInput('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setEditingProviderId(p.id);
                        setKeyInput('');
                      }
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary/60 bg-primary-soft/20'
                        : 'border-border bg-surface-muted/30 hover:bg-surface-muted/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {p.name}
                      </span>
                      {p.hasPersonalKey ? (
                        <Badge variant="success">Connected</Badge>
                      ) : p.platformAvailable ? (
                        <Badge variant="neutral">Platform</Badge>
                      ) : (
                        <Badge variant="warning">No Key</Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted mt-1 truncate">
                      Default: {p.defaultModel}
                    </p>
                  </div>
                );
              })}
            </div>

            {editingProviderMeta && (
              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">
                    {editingProviderMeta.name} API Key
                  </span>
                  <a
                    href={editingProviderMeta.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Get API key
                    <ExternalLink size={12} />
                  </a>
                </div>

                <div className="relative">
                  <Input
                    type={showKey ? 'text' : 'password'}
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder={
                      editingProviderMeta.hasPersonalKey
                        ? `Enter new key to replace (${editingProviderMeta.keyPrefixHint})…`
                        : `Paste key (${editingProviderMeta.keyPrefixHint})…`
                    }
                    className="pr-10 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    aria-label={showKey ? 'Hide key' : 'Show key'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-foreground transition-colors"
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    onClick={handleSaveKey}
                    loading={savingKey}
                    disabled={!keyInput.trim()}
                  >
                    Save Key
                  </Button>
                  <Button
                    variant="secondary"
                    loading={validating}
                    disabled={!keyInput.trim() && !editingProviderMeta.hasPersonalKey}
                    onClick={() => handleValidateKey(editingProviderMeta.id)}
                  >
                    <CheckCircle2 size={14} className="mr-1.5" />
                    Validate
                  </Button>
                  {editingProviderMeta.hasPersonalKey && (
                    <Button
                      variant="ghost"
                      loading={removingId === editingProviderMeta.id}
                      onClick={() =>
                        handleRemoveKey(editingProviderMeta.id, editingProviderMeta.name)
                      }
                      className="text-destructive hover:text-destructive ml-auto"
                    >
                      <Trash2 size={14} className="mr-1.5" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>
        </SlitRiseCard>

        {/* Security Note */}
        <SlitRiseCard delay={0.15}>
          <div className="flex items-start gap-3 px-4 py-3.5 bg-surface-muted/70 border border-border rounded-2xl">
            <ShieldCheck size={16} className="text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted leading-relaxed">
              Every personal API key is encrypted with AES-256-GCM using a unique random IV before storage in MongoDB. Keys are never returned to the browser, stored in localStorage, or printed in server logs.
            </p>
          </div>
        </SlitRiseCard>
      </div>
    </PageWrapper>
  );
};

export default SettingsPage;
