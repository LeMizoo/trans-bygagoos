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
      <EntetePage surtitre="ByGagoos Ink" titre={<>L'atelier de <em>sérigraphie</em></>} photo={{ src: '/assets/site/equipe.webp', alt: "L'équipe de l'atelier imprime des tee-shirts rouges" }}>Nous dessinons et imprimons à la main, à Antananarivo, sur tee-shirts, polos, sweats et sacs.</EntetePage>
      <div className="largeur py-16 sm:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div className="relative mb-5 mr-5">
            <div aria-hidden="true" className="absolute inset-0 translate-x-5 translate-y-5 rounded-2xl border border-terre" />
            <img src="/assets/site/atelier.webp" alt="Quatre personnes de l'atelier impriment un tissu rouge au cadre de sérigraphie" width={1200} height={900} className="relative w-full rounded-2xl" />
          </div>
          <div>
            <h2 className="titre text-4xl">Comment ça <em>se passe</em></h2>
            <ol className="mt-7 space-y-5 text-lg font-light text-slate-600 [&_strong]:font-medium [&_strong]:text-encre">
              <li><strong>Vous décrivez.</strong> Le support, la quantité, la date, et une idée ou un logo.</li>
              <li><strong>Nous chiffrons et dessinons.</strong> Vous validez le devis et le visuel avant l'impression.</li>
              <li><strong>Nous imprimons.</strong> Vous suivez chaque étape avec votre code, jusqu'au retrait.</li>
            </ol>
            <a href="#devis" className="btn-principal mt-6">Demander un devis</a>
          </div>
        </div>

        <section aria-labelledby="t-creations" className="mt-20 sm:mt-28">
          <h2 id="t-creations" className="titre text-4xl sm:text-5xl">Nos <em>créations</em></h2>
          {isLoading ? <Attente /> : error ? <div className="mt-4"><Erreur>{messageErreur(error)}</Erreur></div> : (
            <>
              {categories.length > 1 && (
                <div role="group" aria-label="Filtrer par thème" className="mt-5 flex flex-wrap gap-2">
                  {['', ...categories].map((c) => (
                    <button key={c} type="button" aria-pressed={categorie === c} onClick={() => setCategorie(c)}
                      className={`rounded-full border px-5 py-2 transition ${categorie === c ? 'border-encre bg-encre text-white' : 'border-slate-300 bg-white hover:border-encre'}`}>{c || 'Tout'}</button>
                  ))}
                </div>
              )}
              <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
                {visibles.map((r) => (
                  <li key={r.id}>
                    <img src={urlRealisation(r)} alt="" loading="lazy" className="aspect-square w-full rounded-2xl border border-slate-200 bg-white object-cover shadow-carte" />
                    <h3 className="mt-4 text-xl">{r.titre}</h3>
                    {r.description && <p className="font-light text-slate-600">{r.description}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section id="devis" aria-labelledby="t-devis" className="mt-20 scroll-mt-24 sm:mt-28">
          <h2 id="t-devis" className="titre text-center text-4xl sm:text-5xl">Demander <em>un devis</em></h2>
          <div className="bloc mx-auto mt-10 max-w-2xl"><FormulaireMessage type="DEVIS" /></div>
        </section>
      </div>
    </>
  );
}
