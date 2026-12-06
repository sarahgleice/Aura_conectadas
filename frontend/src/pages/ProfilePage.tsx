import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Save, User } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, apiRequest } from '../services/api';
import type { PublicUser, UserPreferences } from '../types/aura';

interface ProfileResponse {
  user: PublicUser;
  preferences: UserPreferences;
  progress: {
    points: number;
    completedLessons: number;
    activeTracks: number;
    earnedCertificates: number;
  };
}

export function ProfilePage() {
  const { updateLocalUser } = useAuth();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [avatarName, setAvatarName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<ProfileResponse>('/users/me');
      setProfile(data);
      setAvatarName(data.user.avatarName);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar perfil.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const data = await apiRequest<{ user: PublicUser }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ avatarName }),
      });
      updateLocalUser(data.user);
      setProfile((prev) => (prev ? { ...prev, user: data.user } : prev));
      setAvatarName(data.user.avatarName);
      setFeedback('Nome de avatar atualizado com sucesso.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.issues?.[0]?.message ?? err.message
          : 'Erro ao atualizar avatar.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Carregando perfil..." />;
  if (!profile) return <ErrorState message={error ?? 'Erro ao carregar perfil.'} onRetry={() => void loadProfile()} />;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Perfil da Participante</h1>
          <p className="page-subtitle">
            Sua conta utiliza apenas um identificador UUID interno e nome de avatar exclusivo.
          </p>
        </div>
        <Link to="/preferences" className="btn btn-secondary">
          Configurar AURA Inclusive
        </Link>
      </div>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row">
            <User size={20} />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Identidade e Avatar</h2>
          </div>

          {error && (
            <div className="alert-box danger" role="alert">
              {error}
            </div>
          )}
          {feedback && (
            <div className="alert-box success" role="status">
              {feedback}
            </div>
          )}

          <form className="stack" onSubmit={(e) => void handleSave(e)}>
            <div className="field">
              <label htmlFor="profile-avatar">Nome de avatar</label>
              <input
                id="profile-avatar"
                className="input"
                type="text"
                value={avatarName}
                onChange={(e) => setAvatarName(e.target.value)}
                minLength={3}
                maxLength={30}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={17} />
              <span>{saving ? 'Salvando...' : 'Atualizar avatar'}</span>
            </button>
          </form>

          <div className="alert-box stack" style={{ gap: '0.35rem', fontSize: '0.88rem' }}>
            <div>
              <strong>Identificador UUID:</strong> {profile.user.id}
            </div>
            <div>
              <strong>Conta criada em:</strong>{' '}
              {new Date(profile.user.createdAt).toLocaleDateString('pt-BR')}
            </div>
          </div>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Resumo de Conhecimento e Privacidade</h2>
          <div className="grid grid-2">
            <div className="alert-box">
              <div className="muted" style={{ fontSize: '0.82rem' }}>Pontos</div>
              <strong style={{ fontSize: '1.4rem' }}>{profile.progress.points}</strong>
            </div>
            <div className="alert-box">
              <div className="muted" style={{ fontSize: '0.82rem' }}>Pílulas lidas</div>
              <strong style={{ fontSize: '1.4rem' }}>{profile.progress.completedLessons}</strong>
            </div>
            <div className="alert-box">
              <div className="muted" style={{ fontSize: '0.82rem' }}>Categorias exploradas</div>
              <strong style={{ fontSize: '1.4rem' }}>{profile.progress.activeTracks}</strong>
            </div>
            <div className="alert-box">
              <div className="muted" style={{ fontSize: '0.82rem' }}>Medalhas</div>
              <strong style={{ fontSize: '1.4rem' }}>{profile.progress.earnedCertificates}</strong>
            </div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            A chave pessoal de recuperação nunca é exibida novamente após o cadastro por segurança.
          </p>
        </section>
      </div>
    </div>
  );
}
