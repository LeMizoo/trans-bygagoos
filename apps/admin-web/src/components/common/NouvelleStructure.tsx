import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { api, messageErreur } from '../../api/client';

const VIDE = { nom: '', code: '', adresse: '', telephone: '', email: '' };
const CHAMPS = [
  { cle: 'nom', label: 'Nom', requis: true },
  { cle: 'code', label: 'Code court (ex. FLT-TANA)', requis: true },
  { cle: 'adresse', label: 'Adresse' },
  { cle: 'telephone', label: 'Téléphone', type: 'tel' },
  { cle: 'email', label: 'Email', type: 'email' },
] as const;

/** Bouton et formulaire de création d'une flotte ou d'une coopérative. */
export function NouvelleStructure({ ressource, titre, onCree }: { ressource: 'flottes' | 'coops'; titre: string; onCree: (s: any) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(VIDE);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const corps = Object.fromEntries(Object.entries(form).filter(([, v]) => v.trim()));
      onCree((await api.post(`/${ressource}`, corps)).data);
      setForm(VIDE);
      setOuvert(false);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <>
      <button onClick={() => setOuvert(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
        <Plus size={18} /> Nouvelle
      </button>
      {ouvert && (
        <div role="dialog" aria-modal="true" aria-label={titre} className="!mt-0 fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={creer} className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md space-y-3">
            <h3 className="text-xl font-bold">{titre}</h3>
            {erreur && <p role="alert" className="p-3 rounded-lg text-sm bg-red-100 text-red-700">{erreur}</p>}
            {CHAMPS.map((c) => (
              <label key={c.cle} className="block text-sm font-medium">{c.label}
                <input type={'type' in c ? c.type : 'text'} required={'requis' in c} value={form[c.cle]}
                  onChange={(e) => setForm({ ...form, [c.cle]: c.cle === 'code' ? e.target.value.toUpperCase() : e.target.value })}
                  className="mt-1 w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
              </label>
            ))}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setOuvert(false)} className="flex-1 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg">Annuler</button>
              <button disabled={envoi} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">{envoi ? 'Création...' : 'Créer'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
