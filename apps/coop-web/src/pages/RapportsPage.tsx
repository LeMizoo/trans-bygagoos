import React, { useState } from 'react';
import { BarChart3, Download, FileText, Loader2, Wallet } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { telechargerCsv } from '../utils/csv';
import { ceMoisCi } from '../utils/date';
import { libelle } from '../utils/libelles';

const jour = (d: string) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const estAujourdhui = (d: string) => new Date(d).toDateString() === new Date().toDateString();
const membre = (x: any) => [x.user?.prenom, x.user?.nom].filter(Boolean).join(' ');

const exporterActivite = async (nom: string, garder: (d: string) => boolean) => {
  const { data } = await api.get('/commandes');
  const lignes = data.filter((x: any) => garder(x.createdAt));
  telechargerCsv(nom, ['Date', 'Référence', 'Livreur', 'Description', 'Statut', 'Prix (Ar)'], lignes.map((x: any) => [jour(x.createdAt), x.reference, membre(x), x.description, libelle(x.statut), x.prix]));
  return lignes.length;
};

const RAPPORTS = [
  { titre: 'Rapport du jour', desc: 'Commandes du jour', icon: BarChart3, exporter: () => exporterActivite('rapport_jour', estAujourdhui) },
  { titre: 'Rapport du mois', desc: 'Commandes du mois en cours', icon: FileText, exporter: () => exporterActivite('rapport_mois', ceMoisCi) },
  {
    titre: 'Dépenses', desc: 'Toutes les dépenses enregistrées', icon: Download,
    exporter: async () => {
      const { data } = await api.get('/depenses');
      telechargerCsv('depenses', ['Date', 'Membre', 'Catégorie', 'Description', 'Montant (Ar)'],
        data.map((d: any) => [jour(d.date), membre(d), libelle(d.type), d.description, d.montant]));
      return data.length;
    },
  },
  {
    titre: 'Versements', desc: 'Versements et leur statut', icon: Wallet,
    exporter: async () => {
      const { data } = await api.get('/versements');
      telechargerCsv('versements', ['Date', 'Membre', 'Montant (Ar)', 'Mode', 'Référence', 'Statut'],
        data.map((v: any) => [jour(v.date), membre(v), v.montant, libelle(v.mode), v.reference, libelle(v.statut)]));
      return data.length;
    },
  },
];

export const RapportsPage: React.FC = () => {
  const [enCours, setEnCours] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);

  const lancer = async (r: (typeof RAPPORTS)[number]) => {
    setEnCours(r.titre);
    setMsg(null);
    try {
      const n = await r.exporter();
      setMsg({ ok: true, texte: `${r.titre} : ${n} ligne${n > 1 ? 's' : ''} exportée${n > 1 ? 's' : ''}.` });
    } catch (err) {
      setMsg({ ok: false, texte: messageErreur(err, "L'export a échoué.") });
    } finally {
      setEnCours(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold">Rapports</h2>
      <p className="text-gray-500 mt-1 mb-6">Téléchargez vos données au format CSV, à ouvrir dans Excel.</p>
      {msg && <div role="status" className={`mb-6 p-4 rounded-xl text-sm ${msg.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{msg.texte}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RAPPORTS.map((r) => (
          <button key={r.titre} onClick={() => lancer(r)} disabled={enCours !== null}
            className="text-left bg-white dark:bg-gray-800 rounded-2xl p-6 border hover:shadow-md transition-all disabled:opacity-50">
            {enCours === r.titre ? <Loader2 size={32} className="text-green-500 mb-4 animate-spin" /> : <r.icon size={32} className="text-green-500 mb-4" />}
            <h3 className="font-bold text-lg">{r.titre}</h3>
            <p className="text-sm text-gray-500">{r.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
};
