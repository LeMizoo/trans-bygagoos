import { useState, type FormEvent } from 'react';
import { api, messageErreur } from '../api/client';
import { Champ, CodeRecu, Erreur, type Restaurant } from './outils';

/** Demande de table. Le restaurant la confirme par téléphone. */
export function ReserverTable({ r }: { r: Restaurant }) {
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [code, setCode] = useState('');

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setErreur('');
    setEnvoi(true);
    try {
      const { data } = await api.post(`/public/restaurants/${r.code}/reservations`, {
        nom: f.nom, telephone: f.telephone, date: `${f.jour}T${f.heure}:00+03:00`, personnes: Number(f.personnes), note: f.note,
      });
      setCode(data.code);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  const aujourdhui = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  return (
    <section id="table" aria-labelledby="t-table" className="mt-20 scroll-mt-24">
      <h2 id="t-table" className="titre text-4xl sm:text-5xl">Réserver <em>une table</em></h2>
      {code ? <div className="mt-8 max-w-3xl"><CodeRecu code={code} titre="Demande envoyée"><p>Le restaurant vous appelle pour confirmer votre table.</p></CodeRecu></div> : (
        <form onSubmit={envoyer} className="bloc mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
          <Champ label="Jour"><input name="jour" type="date" required min={aujourdhui} className="champ-site" /></Champ>
          <Champ label="Heure"><input name="heure" type="time" required className="champ-site" /></Champ>
          <Champ label="Personnes"><input name="personnes" type="number" required min={1} max={50} defaultValue={2} className="champ-site" /></Champ>
          <div className="grid gap-4 sm:col-span-3 sm:grid-cols-2">
            <Champ label="Votre nom"><input name="nom" required maxLength={100} autoComplete="name" className="champ-site" /></Champ>
            <Champ label="Votre téléphone"><input name="telephone" type="tel" required autoComplete="tel" placeholder="034 00 000 00" className="champ-site" /></Champ>
          </div>
          <div className="sm:col-span-3"><Champ label="Précisions (facultatif)"><input name="note" maxLength={300} className="champ-site" /></Champ></div>
          <div className="space-y-4 sm:col-span-3"><Erreur>{erreur}</Erreur><button disabled={envoi} className="btn-principal">{envoi ? 'Envoi…' : 'Demander cette table'}</button></div>
        </form>
      )}
    </section>
  );
}
