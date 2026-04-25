import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { auth } from '../services/firebase';
import { signOut } from 'firebase/auth';
import { LogOut, User, Mail, Shield, ChevronRight, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Profile() {
  const { user } = useAuth();

  const handleLogout = () => {
    signOut(auth);
  };

// src/pages/Profile.tsx changes
  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center text-center space-y-6 pt-10">
        <div className="relative group">
          <div className="absolute inset-0 bg-indigo-500 rounded-[2.5rem] blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
          <img 
            src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'U'}`} 
            className="w-28 h-28 rounded-[2.5rem] border-4 border-white shadow-xl relative z-10" 
            alt="profile"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-8 h-8 rounded-full border-4 border-white z-20 shadow-sm" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-slate-900 leading-tight">{user?.displayName}</h1>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">{user?.email}</p>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-300 px-2">Account Control</h2>
        
        <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
          {[
            { icon: Mail, label: 'Communications', color: 'bg-indigo-50 text-indigo-600' },
            { icon: Settings, label: 'Preferences', color: 'bg-indigo-50 text-indigo-600' },
            { icon: Shield, label: 'Privacy & Security', color: 'bg-indigo-50 text-indigo-600' },
          ].map((item, i) => (
            <button key={i} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 group">
              <div className="flex items-center gap-4">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform", item.color)}>
                  <item.icon size={20} strokeWidth={1.5} />
                </div>
                <span className="font-bold text-slate-900 text-sm tracking-tight">{item.label}</span>
              </div>
              <ChevronRight size={18} className="text-slate-200 group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-3 bg-white text-rose-500 py-5 rounded-[2rem] font-bold hover:bg-rose-50 transition-all border border-slate-100 shadow-sm active:scale-95"
      >
        <LogOut size={20} />
        Terminate Session
      </button>

      <div className="text-center space-y-2 pt-4">
        <p className="text-[10px] text-indigo-600/30 font-bold italic tracking-[0.3em]">
          SPLITSY. V1.0 - BUILD 0425
        </p>
        <div className="flex justify-center gap-2">
          {[1,2,3].map(i => <div key={i} className="w-1 h-1 rounded-full bg-slate-200" />)}
        </div>
      </div>
    </div>
  );
}
