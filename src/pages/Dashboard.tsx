import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, collectionGroup } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { Group, Expense } from '../types';
import { Plus, Users, ChevronRight, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Dashboard() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  const [totalOwe, setTotalOwe] = useState(0);
  const [totalGet, setTotalGet] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Groups Query
    const qGroups = query(
      collection(db, 'groups'),
      where('members', 'array-contains', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeGroups = onSnapshot(qGroups, (snapshot) => {
      const groupsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Group));
      setGroups(groupsData);
      setLoading(false);
    }, (error) => {
      console.error("Dashboard Groups Error:", error);
      setLoading(false);
    });

    // Balances Query
    const qExpenses = query(
      collectionGroup(db, 'expenses'),
      where('involvedUids', 'array-contains', user.uid)
    );

    const unsubscribeExpenses = onSnapshot(qExpenses, (snapshot) => {
      const allExpenses = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Expense));
      
      let owe = 0;
      let get = 0;

      allExpenses.forEach(exp => {
        const userParticipant = exp.participants.find(p => p.uid === user.uid);
        
        if (exp.paidBy === user.uid) {
          const othersShare = exp.participants
            .filter(p => p.uid !== user.uid)
            .reduce((sum, p) => sum + p.amount, 0);
          get += othersShare;
        } else if (userParticipant) {
          owe += userParticipant.amount;
        }
      });

      setTotalOwe(owe);
      setTotalGet(get);
    }, (error) => {
      console.error("Dashboard Expenses Error:", error);
    });

    return () => {
      unsubscribeGroups();
      unsubscribeExpenses();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-[#E5E5E5]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Balance Summary Card */}
      <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-400/20 rounded-full -ml-12 -mb-12 blur-xl" />
        
        <div className="relative z-10 space-y-6">
          <div className="space-y-1">
            <p className="text-indigo-100/80 text-[10px] uppercase tracking-[0.2em] font-bold">Total Net Balance</p>
            <h2 className="text-4xl font-bold tracking-tighter">
              ${(totalGet - totalOwe).toFixed(2)}
            </h2>
          </div>

          <div className="flex items-center gap-8 pt-6 border-t border-indigo-400/30">
            <div className="space-y-1">
              <p className="text-indigo-100/60 text-[9px] uppercase tracking-widest font-bold">You are owed</p>
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <ArrowUpRight size={14} />
                <span className="text-lg">${totalGet.toFixed(2)}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-indigo-100/60 text-[9px] uppercase tracking-widest font-bold">You owe</p>
              <div className="flex items-center gap-1.5 text-rose-400 font-bold">
                <ArrowDownLeft size={14} />
                <span className="text-lg">${totalOwe.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Groups List */}
      <section className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Your Shared Adventures</h2>
          <Link to="/add" className="w-8 h-8 rounded-full bg-white border border-slate-100 flex items-center justify-center text-indigo-600 shadow-sm hover:scale-110 transition-transform">
            <Plus size={18} />
          </Link>
        </div>

        {groups.length === 0 ? (
          <div className="bg-white rounded-[2.5rem] p-12 border border-slate-100 text-center space-y-6 shadow-sm">
            <div className="w-20 h-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center mx-auto text-indigo-600">
               <Users size={32} strokeWidth={1.5} />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-bold text-slate-900">Quiet in here...</p>
              <p className="text-sm text-slate-400 leading-relaxed">Ready to track your first trip? Add your friends and start splitting!</p>
            </div>
            <Link 
              to="/add" 
              className="inline-flex bg-indigo-600 text-white px-8 py-3.5 rounded-2xl text-sm font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
            >
              Start a Group
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {groups.map((group, idx) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  to={`/groups/${group.id}`}
                  className="flex items-center justify-between bg-white px-6 py-5 rounded-[2rem] border border-transparent hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-500/5 transition-all group"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-bold text-xl group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 italic">
                      {group.name[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 leading-tight mb-0.5">{group.name}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">{group.members.length} members</span>
                        <div className="w-1 h-1 rounded-full bg-slate-200" />
                        <span className="text-[11px] text-indigo-500 font-bold">Active</span>
                      </div>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-full border border-slate-50 flex items-center justify-center text-slate-300 group-hover:text-indigo-600 group-hover:bg-indigo-50 transition-all">
                    <ChevronRight size={20} />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
