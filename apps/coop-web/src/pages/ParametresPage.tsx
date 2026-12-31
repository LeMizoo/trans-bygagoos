import React, { useEffect, useState } from 'react';
import { Settings, Save, Sun, Moon, Monitor, DollarSign, Percent, Package, Clock, Shield } from 'lucide-react';
import { api } from '../api/client';

function applyTheme(theme: string) {
  if (theme === 'dark') document.documentElement.classList.add('dark');
  else if (theme === 'light') document.documentElement.classList.remove('dark');
  else {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }
}

export const ParametresPage: React.FC = () => {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'system');
  const [tarifs, setTarifs] = useState(() => {
    const defauts = {
      livraisonStandard: 5000, livraisonExpress: 10000, livraisonLongue: 15000,
      fraisService: 2000, delaiStandard: 60, delaiExpress: 30,
      zoneCouverte: 'Antananarivo', assuranceActive: true,
    };
    try {
      return { ...defauts, ...JSON.parse(localStorage.getItem('tarifsCoop') || '{}') } as typeof defauts;
    } catch {
      return defauts;
    }
  });
  // Taux fixé par l'administration, le même que dans l'application mobile.
  const [taux, setTaux] = useState<number | null>(null);
  useEffect(() => {
    api.get('/parametres').then((res) => setTaux(res.data.commissionCoop)).catch(() => {});
  }, []);
  const tauxAffiche = taux === null ? '…' : `${taux} %`;
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);
  const [tab, setTab] = useState<'tarifs' | 'apparence'>('tarifs');

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  const save = () => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('tarifsCoop', JSON.stringify(tarifs));
    setMsg({ ok: true, texte: 'Paramètres enregistrés sur cet appareil' });
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Paramètres</h2>

      {msg && (
        <div className="p-4 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-xl font-medium animate-fade-in-up">
          {msg.texte}
        </div>
      )}

      <div className="flex gap-2 border-b pb-2">
        {[
          { key: 'tarifs' as const, label: 'Tarifs & Options', icon: DollarSign },
          { key: 'apparence' as const, label: 'Apparence', icon: Sun },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.key ? 'bg-green-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}>
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'tarifs' && (
        <div className="space-y-6">
          <p className="text-sm text-gray-500">
            Grille de référence conservée sur cet appareil. Les prix appliqués dans l'application mobile sont définis par l'administration ByGagoos.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Standard', value: `${tarifs.livraisonStandard.toLocaleString()} Ar`, color: 'border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800' },
              { label: 'Express', value: `${tarifs.livraisonExpress.toLocaleString()} Ar`, color: 'border-purple-200 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-800' },
              { label: 'Longue distance', value: `${tarifs.livraisonLongue.toLocaleString()} Ar`, color: 'border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800' },
              { label: 'Commission', value: tauxAffiche, color: 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800' },
            ].map((card, i) => (
              <div key={i} className={`rounded-xl p-4 border text-center ${card.color}`}>
                <div className="font-bold text-sm text-gray-700 dark:text-gray-300">{card.label}</div>
                <div className="text-lg font-extrabold mt-1 text-gray-900 dark:text-white">{card.value}</div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border dark:border-gray-700 space-y-5">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2"><Package size={20} className="text-green-500" /> Tarifs de livraison</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'livraisonStandard', label: 'Livraison standard', sub: `${tarifs.delaiStandard} min` },
                { key: 'livraisonExpress', label: 'Livraison express', sub: `${tarifs.delaiExpress} min` },
                { key: 'livraisonLongue', label: 'Longue distance', sub: 'Au-delà de la zone' },
                { key: 'fraisService', label: 'Frais de service', sub: 'Par commande' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">{f.label}</label>
                  <div className="relative">
                    <input type="number" value={(tarifs as any)[f.key]} onChange={e => setTarifs({...tarifs, [f.key]: parseInt(e.target.value) || 0})}
                      className="w-full p-3 border dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white font-bold text-lg pr-16" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">Ar</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{f.sub}</p>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300 flex items-center gap-2"><Percent size={16} className="text-green-500" /> Commission plateforme</label>
              <p className="font-bold text-lg">{tauxAffiche}</p>
              <p className="text-xs text-gray-400">Taux fixé par l'administration ByGagoos</p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border dark:border-gray-700 space-y-4">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2"><Settings size={20} className="text-green-500" /> Options</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300"><Clock size={14} className="inline mr-1" /> Délai standard (min)</label>
                <input type="number" value={tarifs.delaiStandard} onChange={e => setTarifs({...tarifs, delaiStandard: parseInt(e.target.value) || 0})}
                  className="w-full p-3 border dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300"><Clock size={14} className="inline mr-1" /> Délai express (min)</label>
                <input type="number" value={tarifs.delaiExpress} onChange={e => setTarifs({...tarifs, delaiExpress: parseInt(e.target.value) || 0})}
                  className="w-full p-3 border dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">Zone couverte</label>
                <input type="text" value={tarifs.zoneCouverte} onChange={e => setTarifs({...tarifs, zoneCouverte: e.target.value})}
                  className="w-full p-3 border dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-3 p-3 border dark:border-gray-600 rounded-xl dark:bg-gray-700 w-full cursor-pointer">
                  <Shield size={20} className="text-green-500" />
                  <div>
                    <div className="font-semibold text-sm text-gray-700 dark:text-gray-300">Assurance livraison</div>
                  </div>
                  <button type="button" onClick={() => setTarifs({...tarifs, assuranceActive: !tarifs.assuranceActive})}
                    className={`ml-auto relative w-12 h-7 rounded-full transition-colors ${tarifs.assuranceActive ? 'bg-green-500' : 'bg-gray-300'}`}>
                    <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${tarifs.assuranceActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'apparence' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border dark:border-gray-700">
          <h3 className="font-bold text-lg mb-4 text-gray-900 dark:text-white flex items-center gap-2"><Sun size={20} /> Thème</h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { key: 'light', icon: Sun, label: 'Clair', desc: 'Thème clair' },
              { key: 'dark', icon: Moon, label: 'Sombre', desc: 'Thème sombre' },
              { key: 'system', icon: Monitor, label: 'Système', desc: 'Auto' },
            ].map(t => (
              <button key={t.key} onClick={() => handleThemeChange(t.key)}
                className={`p-4 rounded-xl border-2 transition-all ${
                  theme === t.key 
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20 shadow-md' 
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}>
                <t.icon size={28} className={`mx-auto mb-2 ${theme === t.key ? 'text-green-500' : 'text-gray-400'}`} />
                <div className="font-bold text-sm text-gray-900 dark:text-white">{t.label}</div>
                <div className="text-xs text-gray-400">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <button onClick={save} className="w-full flex items-center justify-center gap-2 bg-green-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-600 transition-all hover:shadow-lg active:scale-[0.98]">
        <Save size={22} /> Enregistrer tous les paramètres
      </button>
    </div>
  );
};
