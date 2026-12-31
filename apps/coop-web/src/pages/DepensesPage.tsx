import React, { useState, useEffect } from 'react';
import { Receipt } from 'lucide-react';
import { api } from '../api/client';

export const DepensesPage: React.FC = () => {
  const [depenses, setDepenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/depenses').then(res => setDepenses(Array.isArray(res.data) ? res.data : [])).finally(() => setLoading(false)); }, []);
  const total = depenses.reduce((s, d) => s + (d.montant || 0), 0);
  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold mb-6">Dépenses</h2>
      <p className="text-gray-500 mb-4">{depenses.length} dépense(s) · Total: {total.toLocaleString()} Ar</p>
      <div className="space-y-3">
        {depenses.map((d: any) => (
          <div key={d.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border flex items-center justify-between">
            <div>
              <div className="font-medium">{d.description || d.type}</div>
              <div className="text-xs text-gray-400">{d.user?.nom} · {new Date(d.date).toLocaleDateString('fr')}</div>
            </div>
            <div className="text-right"><div className="font-bold text-red-600">-{(d.montant || 0).toLocaleString()} Ar</div></div>
          </div>
        ))}
      </div>
    </div>
  );
};
