import { useState, type FormEvent } from 'react';
import { ArrowLeft, Bike, Eye, EyeOff, Package } from 'lucide-react';
import { useAuth } from '../stores/authStore';
import apiClient, { messageErreur } from '../api/client';

const PROFILS = {
  chauffeur: { titre: 'Chauffeur', detail: 'Je conduis pour une flotte de taxis-motos', couleur: '#BA4A0C', exemple: 'BYG-CH001', icon: Bike },
  livreur: { titre: 'Livreur', detail: 'Je livre pour une coopérative', couleur: '#1A443A', exemple: 'BYG-LV001', icon: Package },
};
type Profil = keyof typeof PROFILS;

export default function LoginPage() {
  const { login } = useAuth();
  const [profil, setProfil] = useState<Profil | null>(null);
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [voirPin, setVoirPin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.post(`/auth/${profil}/login`, { codeAcces: code.trim(), pin });
      login(data.access_token, data.user);
    } catch (err) {
      setError(messageErreur(err, 'Connexion impossible'));
    } finally {
      setLoading(false);
    }
  };

  const p = profil && PROFILS[profil];
  const champ = { textAlign: 'center' as const, fontSize: 22, fontWeight: 'bold', letterSpacing: 3, color: p?.couleur, border: '1px solid #948C7F' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <img src="/assets/logo/b-trans.png" alt="" width={72} height={72} style={{ objectFit: 'contain' }} />
      <h1 style={{ color: '#BA4A0C', fontSize: 30, margin: '12px 0 22px' }} className="titre">ByGagoos <em>Ride</em></h1>

      <div style={{ width: '100%', maxWidth: 380 }}>
        {!p ? (
          <div className="card">
            <div className="card-title">Bonjour, vous êtes :</div>
            {(Object.keys(PROFILS) as Profil[]).map((cle) => {
              const { titre, detail, couleur, icon: Icone } = PROFILS[cle];
              return (
                <button key={cle} onClick={() => setProfil(cle)} style={{
                  width: '100%', padding: 18, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left',
                  background: '#FAF7F2', border: '1px solid #DAD1C2', borderRadius: 20, color: couleur, cursor: 'pointer',
                }}>
                  <Icone size={30} />
                  <span>
                    <span style={{ display: 'block', fontSize: 18, fontWeight: 700 }}>{titre}</span>
                    <span style={{ fontSize: 12, color: '#50605A' }}>{detail}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <form className="card" onSubmit={submit}>
            <button type="button" className="back-btn" onClick={() => { setProfil(null); setError(''); }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ArrowLeft size={14} /> Changer de profil
            </button>
            <div className="card-title">Connexion {p.titre.toLowerCase()}</div>
            {error && <div role="alert" style={{ color: '#B3261E', marginBottom: 12, fontSize: 13, background: 'rgba(231,76,60,0.15)', padding: 10, borderRadius: 8 }}>{error}</div>}
            <div className="form-group">
              <label htmlFor="code">Code d'accès</label>
              <input id="code" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={p.exemple}
                maxLength={12} autoFocus autoCapitalize="characters" autoComplete="username" style={champ} />
            </div>
            <div className="form-group">
              <label htmlFor="pin">Code PIN</label>
              <div style={{ position: 'relative' }}>
              <input id="pin" type={voirPin ? 'text' : 'password'} required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                minLength={4} maxLength={6} inputMode="numeric" autoComplete="current-password" style={{ ...champ, padding: '10px 44px' }} />
              <button type="button" onClick={() => setVoirPin(!voirPin)} aria-label={voirPin ? 'Masquer le PIN' : 'Afficher le PIN'} className="voir-pin">{voirPin ? <EyeOff size={20} /> : <Eye size={20} />}</button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary" style={{ background: p.couleur }}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
            <p style={{ fontSize: 12, color: '#50605A', textAlign: 'center', marginTop: 12 }}>Code ou PIN oublié ? Demandez-en un nouveau à votre gérant.</p>
          </form>
        )}
      </div>
    </div>
  );
}
