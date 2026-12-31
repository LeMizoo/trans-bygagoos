import { useState } from 'react';
import { MapPin, Package, Receipt, Wallet, Loader2, Download } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { telechargerCsv } from '../utils/csv';
import { ceMoisCi } from '../utils/date';
import { libelle, nombre, nomComplet } from '../utils/libelles';

const jour = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR') : '');
const structure = (u: any) => u?.flotte?.nom || u?.cooperative?.nom || '';

const PERIODES = {
  jour: { label: "Aujourd'hui", garder: (d?: string) => !!d && new Date(d).toDateString() === new Date().toDateString() },
  mois: { label: 'Ce mois-ci', garder: (d?: string) => ceMoisCi(d) },
  tout: { label: 'Toutes les données', garder: () => true },
};

const RAPPORTS = [
  { cle: 'courses', label: 'Courses', desc: 'Trajets, chauffeurs et montants', icon: MapPin, url: '/courses', date: 'dateCourse',
    entetes: ['Date', 'Chauffeur', 'Structure', 'Type', 'Départ', 'Arrivée', 'Montant (Ar)', 'Statut'],
    ligne: (c: any) => [jour(c.dateCourse), nomComplet(c.user), structure(c.user), libelle(c.type), c.depart, c.arrivee, c.prix, libelle(c.statut)] },
  { cle: 'commandes', label: 'Commandes', desc: 'Livraisons des coopératives', icon: Package, url: '/commandes', date: 'createdAt',
    entetes: ['Date', 'Référence', 'Livreur', 'Structure', 'Description', 'Montant (Ar)', 'Statut'],
    ligne: (c: any) => [jour(c.createdAt), c.reference, nomComplet(c.user), structure(c.user), c.description, c.prix, libelle(c.statut)] },
  { cle: 'depenses', label: 'Dépenses', desc: 'Carburant, réparations et autres frais', icon: Receipt, url: '/depenses', date: 'date',
    entetes: ['Date', 'Déclarée par', 'Structure', 'Catégorie', 'Description', 'Montant (Ar)'],
    ligne: (d: any) => [jour(d.date), nomComplet(d.user), structure(d.user), libelle(d.type), d.description, d.montant] },
  { cle: 'versements', label: 'Versements', desc: 'Montants déclarés et leur validation', icon: Wallet, url: '/versements', date: 'date',
    entetes: ['Date', 'Déclaré par', 'Structure', 'Mode', 'Référence', 'Montant (Ar)', 'Statut'],
    ligne: (v: any) => [jour(v.date), nomComplet(v.user), structure(v.user), libelle(v.mode), v.reference, v.montant, libelle(v.statut)] },
];

export function RapportsPage() {
  const [periode, setPeriode] = useState<keyof typeof PERIODES>('mois');
  const [enCours, setEnCours] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);

  const exporter = async (r: (typeof RAPPORTS)[number]) => {
    setEnCours(r.cle);
    setMsg(null);
    try {
      const [{ data }, comptes] = await Promise.all([api.get(r.url), api.get('/utilisateurs')]);
      const parId = new Map((comptes.data as any[]).map((u) => [u.id, u]));
      const lignes = (Array.isArray(data) ? data : [])
        .map((x: any) => ({ ...x, user: parId.get(x.user?.id) || x.user }))
        .filter((x: any) => PERIODES[periode].garder(x[r.date]));
      if (!lignes.length) {
        setMsg({ ok: false, texte: `${r.label} : aucune donnée pour cette période.` });
        return;
      }
      telechargerCsv(`${r.cle}_${periode}`, r.entetes, lignes.map(r.ligne));
      setMsg({ ok: true, texte: `${r.label} : ${nombre(lignes.length, 'ligne exportée', 'lignes exportées')}.` });
    } catch (err) {
      setMsg({ ok: false, texte: messageErreur(err, "L'export a échoué.") });
    } finally {
      setEnCours(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Rapports</h2>
          <p className="text-gray-500 mt-1">Fichiers CSV, à ouvrir dans Excel</p>
        </div>
        <select aria-label="Période" value={periode} onChange={(e) => setPeriode(e.target.value as keyof typeof PERIODES)}
          className="px-3 py-2 border rounded-lg dark:bg-gray-700">
          {Object.entries(PERIODES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
      </div>

      {msg && <div role="status" className={`mb-6 p-4 rounded-xl text-sm ${msg.ok ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}`}>{msg.texte}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {RAPPORTS.map((r) => (
          <button key={r.cle} onClick={() => exporter(r)} disabled={enCours !== null}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border hover:shadow-md hover:border-indigo-400 transition-all text-left disabled:opacity-50">
            <r.icon size={28} className="text-indigo-500 mb-4" />
            <h3 className="font-bold text-lg mb-1">{r.label}</h3>
            <p className="text-sm text-gray-500 mb-4">{r.desc}</p>
            <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
              {enCours === r.cle ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Télécharger
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
