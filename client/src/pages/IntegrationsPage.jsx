import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { LoadingState, ErrorState } from '../components/ui/States';

const PLATFORM_ORDER = ['linkedin', 'devto', 'instagram', 'facebook', 'x', 'ghost', 'wordpress'];
const MOCK_PLATFORMS = new Set(['instagram', 'facebook', 'x', 'ghost', 'wordpress']);
const PLATFORM_LABELS = {
  linkedin: 'LinkedIn',
  devto: 'DEV.to',
  wordpress: 'WordPress',
  x: 'X (Twitter)',
  instagram: 'Instagram',
  facebook: 'Facebook',
  ghost: 'Ghost',
};

export function IntegrationsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [disconnectTarget, setDisconnectTarget] = useState(null);
  const [devtoModalOpen, setDevtoModalOpen] = useState(false);
  const [devtoApiKey, setDevtoApiKey] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('success');

  useEffect(() => {
    const connected = searchParams.get('connected');
    const oauthError = searchParams.get('oauth_error');
    if (connected) {
      setFeedbackType('success');
      setFeedback(`${PLATFORM_LABELS[connected] || connected} connected and credentials encrypted.`);
      qc.invalidateQueries({ queryKey: ['integrations'] });
      setSearchParams({}, { replace: true });
    } else if (oauthError) {
      setFeedbackType('error');
      setFeedback(`Connection failed: ${oauthError}`);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, qc]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['integrations'],
    queryFn: () => api.get('/api/integrations'),
  });

  const connectOAuth = useMutation({
    mutationFn: (platform) => api.post(`/api/integrations/${platform}/connect`, {}),
    onSuccess: (res, platform) => {
      if (res.authUrl) {
        window.location.href = res.authUrl;
        return;
      }
      setFeedbackType('success');
      setFeedback(`${PLATFORM_LABELS[platform] || platform} connected.`);
      qc.invalidateQueries({ queryKey: ['integrations'] });
    },
    onError: (err) => {
      setFeedbackType('error');
      setFeedback(err.message);
    },
  });

  const connectDevto = useMutation({
    mutationFn: (payload) =>
      api.post(
        '/api/integrations/devto/connect',
        typeof payload === 'string' ? { apiKey: payload } : payload
      ),
    onSuccess: (res) => {
      setDevtoModalOpen(false);
      setDevtoApiKey('');
      setFeedbackType('success');
      setFeedback(
        `DEV.to connected as ${res?.account?.name || 'member'}${
          res?.account?.handle ? ` (@${res.account.handle})` : ''
        } with encrypted API key.`
      );
      qc.invalidateQueries({ queryKey: ['integrations'] });
    },
    onError: (err) => {
      setFeedbackType('error');
      setFeedback(err.message);
    },
  });

  const disconnect = useMutation({
    mutationFn: (id) => api.post(`/api/integrations/${id}/disconnect`, {}),
    onSuccess: () => {
      setDisconnectTarget(null);
      setFeedbackType('success');
      setFeedback('Account disconnected and tokens wiped.');
      qc.invalidateQueries({ queryKey: ['integrations'] });
    },
    onError: (err) => {
      setFeedbackType('error');
      setFeedback(err.message);
    },
  });

  const setMockMode = useMutation({
    mutationFn: ({ platform, mode }) => api.post(`/api/integrations/${platform}/mock-mode`, { mode }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['integrations'] }),
  });

  if (isLoading) return <LoadingState label="Loading integrations..." />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const accounts = [...(data?.accounts || [])].sort((a, b) => {
    const ai = PLATFORM_ORDER.indexOf(a.platform);
    const bi = PLATFORM_ORDER.indexOf(b.platform);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  const isDev = Boolean(data?.isDev);
  const devtoEnvConfigured = Boolean(data?.devtoEnvConfigured);
  const devtoDraftMode = data?.devtoDraftMode !== false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-headline-lg">Social Integrations</h1>
        <p className="text-body-md text-on-surface-variant">
          Connect and manage OAuth and API key channels. Tokens are encrypted at rest with AES-256-GCM.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-body-sm ${
            feedbackType === 'error'
              ? 'border-error/30 bg-error-container/50 text-on-error-container'
              : 'border-primary/20 bg-emerald-soft text-primary'
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {accounts.map((acc) => {
          const isConnected = acc.status === 'connected';
          return (
            <Card key={acc._id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-title-md text-on-surface flex items-center gap-2">
                    {PLATFORM_LABELS[acc.platform] || acc.name}
                    {MOCK_PLATFORMS.has(acc.platform) && (
                      <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-medium text-on-surface-variant">
                        Demo
                      </span>
                    )}
                  </h3>
                  <StatusBadge status={acc.status} />
                </div>
                <p className="text-body-sm text-on-surface-variant">
                  {acc.name} {acc.handle ? `· ${acc.handle}` : ''}
                </p>
                {acc.platform === 'devto' && (
                  <p className="text-xs text-on-surface-variant">
                    {devtoEnvConfigured ? 'ENV key detected' : 'Manual API key'} ·{' '}
                    {devtoDraftMode ? 'Draft mode (DEVTO_DRAFT_MODE=true)' : 'Live publish mode'}
                  </p>
                )}
                {!MOCK_PLATFORMS.has(acc.platform) && isConnected && !acc.hasCredentials && (
                  <p className="text-xs text-warning">
                    Credentials not linked yet — click Reconnect to authorize.
                  </p>
                )}
              </div>

              {isDev && isAdmin && MOCK_PLATFORMS.has(acc.platform) && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2 text-xs">
                  <span className="text-on-surface-variant">Dev Mock:</span>
                  <select
                    aria-label={`${acc.platform} mock mode`}
                    value={acc.mockMode || 'success'}
                    onChange={(e) => setMockMode.mutate({ platform: acc.platform, mode: e.target.value })}
                    className="rounded border border-outline-variant bg-white px-2 py-1 text-xs"
                  >
                    <option value="success">Success</option>
                    <option value="expired">Expired Token</option>
                    <option value="rate_limit">Rate Limit</option>
                    <option value="server_error">Server Error</option>
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button
                  variant={isConnected ? 'secondary' : 'primary'}
                  disabled={connectOAuth.isPending || connectDevto.isPending}
                  onClick={() =>
                    acc.platform === 'devto' ? setDevtoModalOpen(true) : connectOAuth.mutate(acc.platform)
                  }
                >
                  {isConnected ? 'Reconnect' : 'Connect'}
                </Button>
                {acc.platform === 'devto' && devtoEnvConfigured && (
                  <Button
                    variant="secondary"
                    disabled={connectDevto.isPending}
                    onClick={() => connectDevto.mutate({ useEnv: true })}
                  >
                    {connectDevto.isPending ? 'Verifying...' : 'Sync .env Key'}
                  </Button>
                )}
                {isConnected && isAdmin && (
                  <Button variant="ghost" onClick={() => setDisconnectTarget(acc)}>
                    Disconnect
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title={`Disconnect ${PLATFORM_LABELS[disconnectTarget?.platform] || 'Account'}?`}
      >
        <p className="mb-4 text-body-sm text-on-surface-variant">
          This will revoke stored tokens and stop scheduled publishing to this channel until reconnected.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDisconnectTarget(null)}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => disconnect.mutate(disconnectTarget._id)}
            disabled={disconnect.isPending}
          >
            Confirm Disconnect
          </Button>
        </div>
      </Modal>

      <Modal
        open={devtoModalOpen}
        onClose={() => setDevtoModalOpen(false)}
        title="Connect DEV.to (Forem API v1)"
      >
        <div className="space-y-4">
          <Input
            label="DEV.to API Key"
            type="password"
            value={devtoApiKey}
            onChange={(e) => setDevtoApiKey(e.target.value)}
            placeholder="Paste your DEV.to API key"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDevtoModalOpen(false)}>Cancel</Button>
            <Button
              onClick={() => connectDevto.mutate(devtoApiKey)}
              disabled={!devtoApiKey.trim() || connectDevto.isPending}
            >
              Verify & Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
