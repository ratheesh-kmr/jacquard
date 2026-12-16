import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getWorkspaceHome } from '../../../shared/permissions';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';

export function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      navigate(getWorkspaceHome(loggedInUser?.role));
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-surface bg-cover bg-center bg-no-repeat p-4"
      style={{ backgroundImage: "url('/auth-bg.jpg')" }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[#F5F4FA]/30" />
      <Card className="relative z-10 w-full max-w-md border border-[#E2E1EC] bg-white/85 p-8 shadow-lg backdrop-blur-xl">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-accent to-primary" />
          <span className="font-display text-xl font-semibold">Jacquard.Ai</span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-on-surface">Welcome back</h1>
        <p className="mt-1 text-sm text-on-surface-variant">Sign in to your marketing workspace.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
