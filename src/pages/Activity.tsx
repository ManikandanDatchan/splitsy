import React, { useEffect, useState } from 'react';
import { collectionGroup, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { Expense } from '../types';
import { Receipt, History as HistoryIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

export default function Activity() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Use collectionGroup to query across all 'expenses' subcollections
    // This requires a composite index, we will use a simpler approach for now:
    // Listen to changes in all expenses where any participant is the current user
    // However, collectionGroup query with filter needs index.
    const q = query(
      collectionGroup(db, 'expenses'),
      where('involvedUids', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Expense));
      setActivities(data);
      setLoading(false);
    }, (error) => {
      console.error("Activity Load Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  if (loading) return null;

// src/pages/Activity.tsx changes
  return (
    <div className="space-y-8">
      <div className="space-y-1 px-2">
        <h1 className="text-3xl font-bold tracking-tighter text-slate-900">Activity</h1>
        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.2em]">Universal Log</p>
      </div>

      <div className="space-y-6">
        {activities.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
            <HistoryIcon size={48} strokeWidth={1} className="mx-auto mb-6 text-slate-200" />
            <p className="text-sm font-bold text-slate-400 italic">No events recorded yet.</p>
          </div>
        ) : (
          activities.map((act, idx) => (
            <motion.div
              key={act.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-5 bg-white p-5 rounded-[2.2rem] border border-slate-50 shadow-sm group hover:border-indigo-100 transition-all"
            >
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                 <Receipt size={22} strokeWidth={1.5} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-slate-900 truncate tracking-tight text-sm uppercase">{act.description}</h4>
                <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-0.5">
                  {format(act.createdAt, 'MMM d, p')}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-indigo-600 text-lg tracking-tighter">${act.amount.toFixed(2)}</p>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
