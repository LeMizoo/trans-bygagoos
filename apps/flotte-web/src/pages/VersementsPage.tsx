import React, { useState, useEffect } from 'react';
import { DollarSign, Check, X, Clock, User, Calendar } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { ariary, libelle, nombre, nomComplet } from '../utils/libelles';

const echec = (setMsg: any) => (err: unknown) => setMsg({ ok: false, texte: messageErreur(err) });

export function VersementsPage() {
  const [versements, setVersements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);

  function loadVersements() {
    api.get('/versements').then(function(res) {
      setVersements(Array.isArray(res.data) ? res.data : []);
    }).finally(function() { setLoading(false); });
  }

  useEffect(function() { loadVersements(); }, []);

  function valider(id: string) {
    api.put('/versements/' + id, { statut: 'VALIDE' }).then(function() {
      setMsg({ ok: true, texte: 'Versement accepté. Le chauffeur a été prévenu.' });
      loadVersements();
      setTimeout(function() { setMsg(null); }, 3000);
    }).catch(echec(setMsg));
  }

  function refuser(id: string) {
    var motif = prompt('Motif du refus (transmis au chauffeur) :');
    if (motif === null) return;
    api.put('/versements/' + id, { statut: 'REFUSE', commentaire: motif }).then(function() {
      setMsg({ ok: true, texte: 'Versement refusé. Le chauffeur a été prévenu.' });
      loadVersements();
      setTimeout(function() { setMsg(null); }, 3000);
    }).catch(echec(setMsg));
  }

  var enAttente = versements.filter(function(v: any) { return !v.statut || v.statut === 'EN_ATTENTE'; });
  var valides = versements.filter(function(v: any) { return v.statut === 'VALIDE'; });
  var total = valides.reduce(function(s: number, v: any) { return s + (v.montant || 0); }, 0);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-3xl font-bold">Versements</h2>
        <p className="text-gray-500">{enAttente.length} en attente · {nombre(valides.length, 'validé')} · Total validé : {ariary(total)}</p>
      </div>

      {msg && <div className={'mb-4 p-3 rounded-xl ' + (msg.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>{msg.texte}</div>}

      {versements.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border">
          <DollarSign size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400">Aucune demande pour le moment</p>
        </div>
      ) : (
        <div className="space-y-3">
          {versements.map(function(v: any) {
            var estEnAttente = !v.statut || v.statut === 'EN_ATTENTE';
            return (
              <div key={v.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={'w-10 h-10 rounded-xl flex items-center justify-center ' + (v.statut === 'VALIDE' ? 'bg-green-100' : v.statut === 'REFUSE' ? 'bg-red-100' : 'bg-yellow-100')}>
                    <DollarSign size={20} className={v.statut === 'VALIDE' ? 'text-green-600' : 'text-yellow-600'} />
                  </div>
                  <div>
                    <div className="font-bold text-green-600">+{ariary(v.montant)}</div>
                    <div className="text-sm text-gray-500">{[libelle(v.mode), v.reference].filter(Boolean).join(' · ') || 'Mode non précisé'}</div>
                    <div className="text-xs text-gray-400 flex items-center gap-1">
                      <User size={12} /> {nomComplet(v.user) || 'Membre supprimé'} · <Calendar size={12} /> {v.date ? new Date(v.date).toLocaleDateString('fr') : 'Non renseigné'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {estEnAttente ? (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1">
                      <Clock size={12} /> En attente
                    </span>
                  ) : v.statut === 'VALIDE' ? (
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1">
                      <Check size={12} /> Accepté
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1">
                      <X size={12} /> Refusé
                    </span>
                  )}
                  {estEnAttente && (
                    <>
                      <button onClick={function() { valider(v.id); }} className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200" title="Accepter">
                        <Check size={16} />
                      </button>
                      <button onClick={function() { refuser(v.id); }} className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200" title="Refuser">
                        <X size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
