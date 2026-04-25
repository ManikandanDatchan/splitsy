import React from 'react';
import { motion } from 'motion/react';
import { LogIn, Split } from 'lucide-react';
import { signInWithGoogle } from '../services/firebase';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) return null;
  if (user) return <Navigate to="/" />;

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      navigate('/');
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F3F4F6] p-8 font-sans">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm bg-white rounded-[3rem] p-12 shadow-2xl flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 blur-xl" />
        
        <div className="w-20 h-20 bg-slate-900 rounded-[2rem] flex items-center justify-center mb-10 relative z-10 shadow-lg shadow-black/20">
          <Split className="text-white" size={40} strokeWidth={1} />
        </div>
        
        <h1 className="text-4xl font-bold tracking-tighter text-slate-900 mb-4 italic">Splitsy.</h1>
        <p className="text-slate-400 text-sm leading-relaxed mb-12 px-2">
          Shared adventures, <span className="text-slate-900 font-bold italic">fairly divided</span>. The minimalist way to split group costs.
        </p>

        <button
          onClick={handleLogin}
          className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95 group"
        >
          <LogIn size={20} className="group-hover:translate-x-1 transition-transform" />
          Continue with Google
        </button>

        <p className="text-[10px] text-slate-300 mt-12 uppercase tracking-[0.2em] font-bold px-4">
          Start your mission. No strings attached.
        </p>
      </motion.div>
      <p className="mt-8 text-[11px] text-indigo-400 font-bold uppercase tracking-widest italic animate-pulse">By Design Enthusists</p>
    </div>
  );
}
