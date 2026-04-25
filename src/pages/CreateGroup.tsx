import React, { useState } from 'react';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, X, Users, CheckCircle2, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function CreateGroup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [members, setMembers] = useState<{uid: string, email: string, displayName: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addMember = async () => {
    if (!memberEmail) return;
    if (members.find(m => m.email === memberEmail) || user?.email === memberEmail) {
      setError('Member already added');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const q = query(collection(db, 'users'), where('email', '==', memberEmail));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setError('User not found. They must login to the app first.');
      } else {
        const userData = snapshot.docs[0].data() as {uid: string, email: string, displayName: string};
        setMembers([...members, userData]);
        setMemberEmail('');
      }
    } catch (err) {
      setError('Error finding user');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const removeMember = (uid: string) => {
    setMembers(members.filter(m => m.uid !== uid));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !user) return;

    try {
      setLoading(true);
      const memberUids = [user.uid, ...members.map(m => m.uid)];
      
      const docRef = await addDoc(collection(db, 'groups'), {
        name,
        description,
        createdBy: user.uid,
        members: memberUids,
        createdAt: Date.now()
      });

      navigate(`/groups/${docRef.id}`);
    } catch (err) {
      setError('Failed to create group');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-md mx-auto pb-10">
      {/* Header */}
      <div className="flex items-center gap-4 px-2">
        <Link to="/" className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors shadow-sm">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-slate-900 leading-tight">New Group</h1>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">Initialize Shared Space</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm space-y-10">
        <div className="space-y-4">
          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 px-1">Basic Definition</label>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="e.g. Goa Trip 2024"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 border-0 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-300"
              required
            />
            <textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-50 border-0 rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-300 resize-none h-24"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Members List</label>
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">{members.length} Members</span>
          </div>

          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Friend's Google Email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                className="flex-1 bg-slate-50 border-0 rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={addMember}
                disabled={loading}
                className="bg-indigo-600 text-white w-14 h-14 rounded-2xl flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-300 transition-all shadow-lg shadow-indigo-100 shrink-0"
              >
                <Plus size={24} />
              </button>
            </div>
            {error && <p className="text-xs text-rose-500 ml-2 font-bold uppercase tracking-tight italic">{error}</p>}

            <div className="space-y-3">
              <AnimatePresence>
                {members.map((member) => (
                  <motion.div
                    key={member.uid}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-center justify-between bg-white border border-slate-50 px-5 py-4 rounded-2xl shadow-sm group/card"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-lg italic">
                        {member.displayName[0].toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900 truncate max-w-[120px] tracking-tight">{member.displayName}</span>
                        <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">{member.email.split('@')[0]}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMember(member.uid)}
                      className="text-slate-200 hover:text-rose-500 transition-colors p-1"
                    >
                      <X size={18} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !name}
          className="w-full bg-slate-900 text-white py-5 rounded-3xl font-bold flex items-center justify-center gap-3 hover:bg-black disabled:bg-slate-50 disabled:text-slate-300 transition-all shadow-xl shadow-black/5 active:scale-95"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <CheckCircle2 size={20} />
              Launch Group
            </>
          )}
        </button>
      </form>
    </div>
  );
}
