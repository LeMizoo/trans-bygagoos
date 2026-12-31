import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, WifiOff } from 'lucide-react';

/** Explique une coupure ou une attente longue, au lieu de laisser croire à des zéros. */
export default function EtatServeur() {
  const queryClient = useQueryClient();
  const [etat, setEtat] = useState<'ok' | 'reveil' | 'panne'>('ok');
  const [horsLigne, setHorsLigne] = useState(!navigator.onLine);

  useEffect(() => {
    const suivre = (e: Event) => setEtat((e as CustomEvent).detail);
    const reseau = () => setHorsLigne(!navigator.onLine);
    window.addEventListener('api:etat', suivre);
    window.addEventListener('online', reseau);
    window.addEventListener('offline', reseau);
    return () => {
      window.removeEventListener('api:etat', suivre);
      window.removeEventListener('online', reseau);
      window.removeEventListener('offline', reseau);
    };
  }, []);

  if (etat === 'ok' && !horsLigne) return null;
  const reveil = etat === 'reveil' && !horsLigne;
  return (
    <div role="status" className={`etat-serveur ${reveil ? 'reveil' : ''}`}>
      {reveil ? <Loader2 size={18} className="tourne" /> : <WifiOff size={18} />}
      <span>
        {horsLigne ? 'Pas de connexion internet. Vos saisies ne peuvent pas être envoyées.'
          : reveil ? 'Le serveur se réveille. Cela peut prendre une minute.'
            : "Certaines données n'ont pas pu être chargées."}
      </span>
      {!reveil && !horsLigne && <button onClick={() => queryClient.invalidateQueries()}>Réessayer</button>}
    </div>
  );
}
