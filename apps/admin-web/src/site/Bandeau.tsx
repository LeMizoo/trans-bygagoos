import type { ReactNode } from 'react';

interface BandeauProps {
  surtitre: string;
  /** Un seul mot entre <em> : il passe en italique, dans la couleur d'accent. */
  titre: ReactNode;
  photo?: { src: string; alt: string; position?: string };
  accueil?: boolean;
  children?: ReactNode;
}

/** Version légère pour les téléphones et les petites connexions. */
export const jeuDePhotos = (src: string) => `${src.replace('.webp', '-m.webp')} 760w, ${src} 1200w`;

const Route = () => (
  <svg className="route" viewBox="0 0 1440 80" fill="none" aria-hidden="true">
    <path d="M-60 52C160 22 330 22 560 48S1000 74 1500 38" stroke="#BA4A0C" strokeOpacity=".45" />
    <g className="roule">
      <g transform="translate(-20 -13)">
        <rect x="8" y="-5" width="20" height="5" rx="2" fill="#13302A" />
        <path d="M2 2h27c4 0 6 2 8 6l2 1c1 .5 1 1 1 2v5H0V4c0-1 1-2 2-2z" fill="#BA4A0C" />
        <path d="M4 5h6v4H4zM12 5h6v4h-6zM20 5h6v4h-6zM28 5h1c2 0 3 1 4 4h-5z" fill="#FAF7F2" />
        <circle cx="9" cy="17" r="4" fill="#13302A" /><circle cx="31" cy="17" r="4" fill="#13302A" />
        <circle cx="9" cy="17" r="1.5" fill="#FAF7F2" /><circle cx="31" cy="17" r="1.5" fill="#FAF7F2" />
      </g>
    </g>
  </svg>
);

/** Haut de page : le texte sur fond sable, la photo à droite ; sur téléphone, la photo passe derrière le texte. */
export function Bandeau({ surtitre, titre, photo, accueil, children }: BandeauProps) {
  const haut = accueil ? 'min-h-[34rem] lg:min-h-[40rem]' : photo ? 'min-h-[22rem] lg:min-h-[26rem]' : '';
  return (
    <section className="courbes relative isolate overflow-hidden">
      {photo && (
        <>
          <img src={photo.src} srcSet={jeuDePhotos(photo.src)} sizes="(min-width: 1024px) 60vw, 100vw" alt={photo.alt} fetchPriority="high" style={{ objectPosition: photo.position }} className="absolute inset-0 -z-10 h-full w-full object-cover lg:left-[52%] lg:w-[48%]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-encre/95 via-encre/75 to-encre/60 lg:hidden" />
          <div aria-hidden="true" className="absolute inset-y-0 left-[52%] -z-10 hidden w-32 bg-gradient-to-r from-sable to-transparent lg:block" />
        </>
      )}
      <div className={photo ? 'hidden w-[52%] overflow-hidden lg:absolute lg:inset-y-0 lg:left-0 lg:block' : 'absolute inset-0 overflow-hidden'}><Route /></div>
      <div className={`largeur relative flex ${haut} ${accueil ? 'items-end pb-24 pt-20 lg:items-center lg:pb-28 lg:pt-20' : 'items-center py-14 sm:py-20'}`}>
        <div className={photo ? 'lg:w-1/2 lg:pr-12' : 'max-w-3xl'}>
          <p className={`surtitre ${photo ? 'max-lg:!text-taxi' : ''}`}>{surtitre}</p>
          <h1 className={`titre mt-4 !font-medium ${accueil ? 'text-[2.6rem] sm:text-6xl' : 'text-4xl sm:text-5xl'} ${photo ? 'max-lg:!text-white max-lg:[&_em]:!text-taxi' : ''}`}>{titre}</h1>
          {children && <div className={`mt-5 max-w-xl text-lg font-light leading-relaxed ${photo ? 'max-lg:text-white/90 lg:text-slate-600' : 'text-slate-600'}`}>{children}</div>}
        </div>
      </div>
    </section>
  );
}
