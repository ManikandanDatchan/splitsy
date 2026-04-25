import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  collection, doc, onSnapshot, query, orderBy, 
  getDoc, addDoc, serverTimestamp, deleteDoc 
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { Group, Expense, AppUser } from '../types';
type User = AppUser;
import { 
  ArrowLeft, Plus, Receipt, Landmark, 
  History, MoreVertical, Trash2, Calendar, 
  DollarSign, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function GroupDetails() {
  const { groupId } = useParams();
  const { user: currentUser } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<Record<string, User>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'expenses' | 'balances'>('expenses');
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [newExpAmount, setNewExpAmount] = useState('');
  const [newExpDesc, setNewExpDesc] = useState('');
  const [newExpPayee, setNewExpPayee] = useState(currentUser?.uid || '');

  const [isSettling, setIsSettling] = useState(false);
  const [settleFrom, setSettleFrom] = useState('');
  const [settleTo, setSettleTo] = useState('');
  const [settleAmount, setSettleAmount] = useState('');

  const handleSettleUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupId || !settleFrom || !settleTo || !settleAmount) return;

    try {
      const amount = parseFloat(settleAmount);
      // We record it as an expense with a single participant to balance the sheet
      // or record it in a separate settlements collection if needed.
      // For this app, we'll record it as a special expense type 'settlement' 
      // where the 'settleFrom' paid and 'settleTo' is the only participant.
      // Wait, if A owes B 10: Settle up means A pays B 10.
      // So 'paidBy' is A, and 'participant' is B.
      
      await addDoc(collection(db, 'groups', groupId, 'expenses'), {
        groupId,
        description: `Settlement: ${members[settleFrom]?.displayName} paid ${members[settleTo]?.displayName}`,
        amount,
        paidBy: settleFrom,
        participants: [{ uid: settleTo, amount }],
        involvedUids: [settleFrom, settleTo],
        splitType: 'unequal',
        category: 'settlement',
        date: Date.now(),
        createdAt: Date.now()
      });

      setIsSettling(false);
      setSettleAmount('');
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!groupId) return;

    // Load group
    const unsubscribeGroup = onSnapshot(doc(db, 'groups', groupId), async (snapshot) => {
      if (snapshot.exists()) {
        const groupData = { id: snapshot.id, ...snapshot.data() } as Group;
        setGroup(groupData);
        
        // Load member profiles
        const memberData: Record<string, User> = {};
        for (const uid of groupData.members) {
          const uDoc = await getDoc(doc(db, 'users', uid));
          if (uDoc.exists()) {
            memberData[uid] = uDoc.data() as User;
          }
        }
        setMembers(memberData);
      }
    }, (error) => {
      console.error("GroupDetails Group Load Error:", error);
    });

    // Load expenses
    const q = query(
      collection(db, 'groups', groupId, 'expenses'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeExpenses = onSnapshot(q, (snapshot) => {
      const expensesData = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Expense));
      setExpenses(expensesData);
      setLoading(false);
    }, (error) => {
      console.error("GroupDetails Expenses Load Error:", error);
      setLoading(false);
    });

    return () => {
      unsubscribeGroup();
      unsubscribeExpenses();
    };
  }, [groupId]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupId || !currentUser || !newExpAmount || !newExpDesc) return;

    try {
      const amount = parseFloat(newExpAmount);
      const participantShare = amount / group!.members.length;
      
      const participants = group!.members.map(uid => ({
        uid,
        amount: participantShare
      }));

      await addDoc(collection(db, 'groups', groupId, 'expenses'), {
        groupId,
        description: newExpDesc,
        amount,
        paidBy: newExpPayee,
        participants,
        involvedUids: group!.members,
        splitType: 'equal',
        date: Date.now(),
        createdAt: Date.now()
      });

      setIsAddingExpense(false);
      setNewExpAmount('');
      setNewExpDesc('');
    } catch (err) {
      console.error(err);
    }
  };

  const deleteExpense = async (expId: string) => {
    if (!groupId) return;
    try {
      await deleteDoc(doc(db, 'groups', groupId, 'expenses', expId));
    } catch (err) {
      console.error(err);
    }
  };

  // Calculate Balances
  const calculateBalances = () => {
    const balances: Record<string, number> = {};
    group?.members.forEach(m => balances[m] = 0);

    expenses.forEach(exp => {
      // Payer gets back money
      balances[exp.paidBy] += exp.amount;
      
      // Participants owe money
      exp.participants.forEach(p => {
        balances[p.uid] -= p.amount;
      });
    });

    return balances;
  };

  if (loading) return null;

  const balances = calculateBalances();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between px-2">
        <div className="flex items-center gap-4">
          <Link to="/" className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors shadow-sm">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{group?.name}</h1>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">
              {group?.members.length} Members • Created by {group?.createdBy === currentUser?.uid ? 'You' : 'Friend'}
            </p>
          </div>
        </div>
        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
           <Receipt size={22} strokeWidth={1.5} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 border-b border-slate-200 px-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('expenses')}
          className={cn(
            "pb-4 text-xs font-bold uppercase tracking-widest transition-all relative",
            activeTab === 'expenses' ? "text-indigo-600" : "text-slate-300"
          )}
        >
          Expenses
          {activeTab === 'expenses' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
        </button>
        <button
          onClick={() => setActiveTab('balances')}
          className={cn(
            "pb-4 text-xs font-bold uppercase tracking-widest transition-all relative",
            activeTab === 'balances' ? "text-indigo-600" : "text-slate-300"
          )}
        >
          Balances
          {activeTab === 'balances' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'expenses' ? (
          <motion.div
            key="expenses"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Expense List */}
            <div className="space-y-6">
              {expenses.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-[2rem] border border-slate-100 italic text-slate-300">
                   <p className="text-sm">No shared expenses yet.</p>
                </div>
              ) : (
                expenses.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between group/item px-2">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xl italic transition-transform group-hover/item:scale-110",
                        exp.category === 'settlement' ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"
                      )}>
                        {exp.category === 'settlement' ? "✓" : exp.description[0].toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 group-hover/item:text-indigo-600 transition-colors uppercase text-sm tracking-tight">{exp.description}</h4>
                        <p className="text-[11px] text-slate-400">
                          Paid by <span className="text-slate-600 font-semibold">{members[exp.paidBy]?.displayName.split(' ')[0] || 'Member'}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn(
                        "font-bold text-md tracking-tight",
                        exp.category === 'settlement' ? "text-emerald-500" : "text-slate-900"
                      )}>
                        {exp.category === 'settlement' ? `+ $${exp.amount.toFixed(2)}` : `$${exp.amount.toFixed(2)}`}
                      </p>
                      <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">{format(exp.date, 'MMM d')}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setIsAddingExpense(true)}
              className="w-full bg-indigo-600 text-white py-5 rounded-[2rem] font-bold flex items-center justify-center gap-3 shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all"
            >
              <Plus size={20} />
              Add Expense
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="balances"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <button
              onClick={() => {
                setIsSettling(true);
                setSettleFrom(currentUser?.uid || '');
              }}
              className="w-full bg-white border border-slate-100 text-indigo-600 py-5 rounded-[2rem] font-bold flex items-center justify-center gap-3 shadow-sm hover:border-indigo-600 transition-all"
            >
              <Plus size={20} />
              Record a Payment
            </button>

            <div className="grid gap-3">
              {group?.members.map(uid => {
                const balance = balances[uid];
                const isUser = uid === currentUser?.uid;
                
                return (
                  <div key={uid} className="bg-white p-5 rounded-[2rem] border border-slate-50 flex items-center justify-between shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center gap-4">
                      <img 
                        src={members[uid]?.photoURL || `https://ui-avatars.com/api/?name=${members[uid]?.displayName || 'U'}`} 
                        className="w-12 h-12 rounded-2xl border-2 border-slate-50 shadow-sm" 
                        alt="avatar"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {members[uid]?.displayName} {isUser && "(You)"}
                        </h4>
                        <p className={cn(
                          "text-[9px] uppercase font-bold tracking-[0.15em]",
                          balance > 0 ? "text-emerald-500" : balance < 0 ? "text-rose-400" : "text-slate-300"
                        )}>
                          {balance > 0 ? 'Gets back' : balance < 0 ? 'Owes' : 'Settled'}
                        </p>
                      </div>
                    </div>
                    <p className={cn(
                      "text-xl font-bold tracking-tighter",
                      balance > 0 ? "text-emerald-500" : balance < 0 ? "text-rose-400" : "text-slate-300"
                    )}>
                      ${Math.abs(balance).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals styling... */}
      {/* (Adding Expense & Settle Up Modals would be similarly styled with rounded-[32px] and minimal UI) */}

      {/* Add Expense Modal */}
      <AnimatePresence>
        {isAddingExpense && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingExpense(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-white rounded-t-[32px] sm:rounded-[32px] p-6 pb-12 sm:pb-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold tracking-tight">Add Expense</h3>
                <button onClick={() => setIsAddingExpense(false)} className="p-2 hover:bg-[#F5F5F5] rounded-xl text-[#999999]">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleAddExpense} className="space-y-6">
                 <div className="space-y-4">
                    <div className="relative">
                       <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-[#999999]">$</span>
                       <input 
                         type="number" 
                         step="0.01"
                         placeholder="0.00"
                         value={newExpAmount}
                         onChange={(e) => setNewExpAmount(e.target.value)}
                         className="w-full bg-[#F5F5F5] border-none px-12 py-6 rounded-2xl text-4xl font-bold focus:ring-2 ring-[#1A1A1A] transition-all"
                         autoFocus
                         required
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">For what?</label>
                       <input 
                         type="text" 
                         placeholder="e.g. Dinner at the beach"
                         value={newExpDesc}
                         onChange={(e) => setNewExpDesc(e.target.value)}
                         className="w-full bg-white border border-[#E5E5E5] px-4 py-4 rounded-xl font-medium focus:border-[#1A1A1A] outline-none"
                         required
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Paid by</label>
                       <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                          {group?.members.map(uid => (
                            <button
                              key={uid}
                              type="button"
                              onClick={() => setNewExpPayee(uid)}
                              className={cn(
                                "flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-xs font-bold",
                                newExpPayee === uid ? "bg-[#1A1A1A] text-white border-transparent" : "bg-white border-[#E5E5E5] text-[#999999]"
                              )}
                            >
                               <img src={members[uid]?.photoURL || ""} className="w-5 h-5 rounded-full" alt="" />
                               {members[uid]?.displayName.split(' ')[0]}
                            </button>
                          ))}
                       </div>
                    </div>
                 </div>

                 <button 
                   type="submit"
                   className="w-full bg-[#1A1A1A] text-white py-4 rounded-2xl font-bold shadow-xl shadow-black/10 active:scale-[0.98] transition-all"
                 >
                   Save Expense
                 </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Settle Up Modal */}
      <AnimatePresence>
        {isSettling && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettling(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-white rounded-t-[32px] sm:rounded-[32px] p-6 pb-12 sm:pb-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold tracking-tight">Record Payment</h3>
                <button onClick={() => setIsSettling(false)} className="p-2 hover:bg-[#F5F5F5] rounded-xl text-[#999999]">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSettleUp} className="space-y-6">
                 <div className="space-y-4">
                    <div className="flex items-center justify-center gap-4 py-4">
                       <div className="text-center space-y-1 flex-1">
                          <img 
                            src={members[settleFrom]?.photoURL || ""} 
                            className="w-12 h-12 rounded-full mx-auto mb-2 border-2 border-emerald-500" 
                            alt="" 
                          />
                          <p className="text-xs font-bold truncate">{members[settleFrom]?.displayName.split(' ')[0]}</p>
                          <p className="text-[10px] text-[#999999] font-bold">PAID</p>
                       </div>
                       <div className="text-[#E5E5E5]">
                          <ChevronRight size={24} />
                       </div>
                       <div className="text-center space-y-1 flex-1">
                          <div className={cn(
                            "w-12 h-12 rounded-full mx-auto mb-2 border-2 flex items-center justify-center",
                            settleTo ? "border-amber-500" : "border-dashed border-[#E5E5E5]"
                          )}>
                             {settleTo ? (
                               <img src={members[settleTo]?.photoURL || ""} className="w-full h-full rounded-full" alt="" />
                             ) : (
                               <User size={20} className="text-[#E5E5E5]" />
                             )}
                          </div>
                          <p className="text-xs font-bold truncate">{settleTo ? members[settleTo]?.displayName.split(' ')[0] : "Recipient"}</p>
                          <p className="text-[10px] text-[#999999] font-bold uppercase">To</p>
                       </div>
                    </div>

                    <div className="relative">
                       <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-[#999999]">$</span>
                       <input 
                         type="number" 
                         step="0.01"
                         placeholder="0.00"
                         value={settleAmount}
                         onChange={(e) => setSettleAmount(e.target.value)}
                         className="w-full bg-[#F5F5F5] border-none px-12 py-6 rounded-2xl text-4xl font-bold focus:ring-2 ring-emerald-500 transition-all outline-none"
                         autoFocus
                         required
                       />
                    </div>

                    <div className="space-y-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Who was paid?</label>
                       <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                          {group?.members.filter(uid => uid !== settleFrom).map(uid => (
                            <button
                              key={uid}
                              type="button"
                              onClick={() => setSettleTo(uid)}
                              className={cn(
                                "flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-xs font-bold",
                                settleTo === uid ? "bg-[#1A1A1A] text-white border-transparent" : "bg-white border-[#E5E5E5] text-[#999999]"
                              )}
                            >
                               <img src={members[uid]?.photoURL || ""} className="w-5 h-5 rounded-full" alt="" />
                               {members[uid]?.displayName.split(' ')[0]}
                            </button>
                          ))}
                       </div>
                    </div>
                 </div>

                 <button 
                   type="submit"
                   disabled={!settleAmount || !settleTo}
                   className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-bold font-sans shadow-xl shadow-emerald-500/10 active:scale-[0.98] transition-all disabled:opacity-50"
                 >
                   Confirm Settlement
                 </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

