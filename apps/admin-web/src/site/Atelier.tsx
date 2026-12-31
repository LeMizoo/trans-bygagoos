import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { messageErreur } from '../api/client';
import { FormulaireMessage } from './Contact';
import { Attente, EntetePage, Erreur, urlRealisation, useRealisations, useTitre } from './outils';

export function Atelier() {
  useTitre('Atelier de sérigraphie');
  const { hash } = useLocation();
  const { data = [], isLoading, error } = useRealisations();
  const [categorie, setCategorie] = useState('');
  const categories = [...new Set(data.map((r) => r.categorie).filter(Boolean))] as string[];
  const visibles = data.filter((r) => !categorie || r.categorie === categorie);

  useEffect(() => { if (hash === '#devis') document.getElementById('devis')?.scrollIntoView(); }, [hash, isLoading]);

  return (
    <>
      <EntetePage titre="L'atelier de sérigraphie">Nous dessinons et imprimons à la main, à Antananarivo, sur tee-shirts, polos, sweats et sacs.</EntetePage>
      <div className="largeur py-12">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <img src="/assets/site/atelier.webp" alt="Quatre personnes de l'atelier impriment un tissu rouge au cadre de sérigraphie" width={1200} height={900} className="rounded-2xl" />
          <div>
            <h2 className="titre text-3xl">Comment ça se passe</h2>
            <ol className="mt-5 space-y-4 text-lg">
              <li><strong>Vous décrivez.</strong> Le support, la quantité, la date, et une idée ou un logo.</li>
              <li><strong>Nous chiffrons et dessinons.</strong> Vous validez le devis et le visuel avant l'impression.</li>
              <li><strong>Nous imprimons.</strong> Vous suivez chaque étape avec votre code, jusqu'au retrait.</li>
            </ol>
            <a href="#devis" className="btn-principal mt-6">Demander un devis</a>
          </div>
        </div>

        <section aria-labelledby="t-creations" className="mt-16">
          <h2 id="t-creations" className="titre text-3xl">Nos créations</h2>
          {isLoading ? <Attente /> : error ? <div className="mt-4"><Erreur>{messageErreur(error)}</Erreur></div> : (
            <>
              {categories.length > 1 && (
                <div role="group" aria-label="Filtrer par thème" className="mt-5 flex flex-wrap gap-2">
                  {['', ...categories].map((c) => (
                    <button key={c} type="button" aria-pressed={categorie === c} onClick={() => setCategorie(c)}
                      className={`rounded-lg border-2 px-4 py-2 font-semibold ${categorie === c ? 'border-encre bg-taxi' : 'border-slate-300 hover:border-encre'}`}>{c || 'Tout'}</button>
                  ))}
                </div>
              )}
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3">
                {visibles.map((r) => (
                  <li key={r.id}>
                    <img src={urlRealisation(r)} alt="" loading="lazy" className="aspect-square w-full rounded-2xl border border-slate-200 object-cover" />
                    <h3 className="mt-3 font-titre text-lg font-bold">{r.titre}</h3>
                    {r.description && <p className="text-slate-700">{r.description}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section id="devis" aria-labelledby="t-devis" className="mt-16 max-w-2xl scroll-mt-20">
          <h2 id="t-devis" className="titre text-3xl">Demander un devis</h2>
          <div className="mt-6"><FormulaireMessage type="DEVIS" /></div>
        </section>
      </div>
    </>
  );
}
