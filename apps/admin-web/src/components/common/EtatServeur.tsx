import { useEffect, useState } from 'react';
import { Loader2, WifiOff } from 'lucide-react';

/** Explique une attente longue ou des données manquantes, au lieu de laisser croire à des zéros. */
export function EtatServeur() {
  const [etat, setEtat] = useState<'ok' | 'reveil' | 'panne'>('ok');

  useEffect(() => {
    const suivre = (e: Event) => setEtat((e as CustomEvent).detail);
    window.addEventListener('api:etat', suivre);
    return () => window.removeEventListener('api:etat', suivre);
  }, []);

  if (etat === 'ok') return null;
  return (
    <div role="status" className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-md z-50 p-4 rounded-xl shadow-lg text-sm flex items-center gap-3 ${etat === 'reveil' ? 'bg-indigo-600 text-white' : 'bg-red-600 text-white'}`}>
      {etat === 'reveil' ? <Loader2 size={20} className="animate-spin flex-shrink-0" /> : <WifiOff size={20} className="flex-shrink-0" />}
      <span className="flex-1">
        {etat === 'reveil'
          ? "Le serveur se réveille après une période d'inactivité. Cela peut prendre une minute."
          : "Certaines données n'ont pas pu être chargées. Les chiffres affichés peuvent être incomplets."}
      </span>
      {etat === 'panne' && <button onClick={() => window.location.reload()} className="px-3 py-1.5 bg-white text-red-700 rounded-lg font-medium">Réessayer</button>}
    </div>
  );
}
