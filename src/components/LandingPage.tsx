import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  Award,
  Users,
  CheckCircle2,
  BadgeCheck,
  ArrowRight,
  ChevronLeft,
  DollarSign,
  Star,
  Lock,
  Smartphone,
  Clock,
  HelpCircle,
  Building2,
  Globe,
  Flame,
  BarChart3,
  Coins,
  Gamepad2,
  Dices,
  Trophy,
  Play,
  Pause,
  Video,
  CreditCard,
  Send,
  Film
} from 'lucide-react';
import logoImg from '../assets/images/money_online_logo_1785144084630.jpg';

import { VisualTutorial } from './VisualTutorial';
import { LanguageSelector } from './LanguageSelector';
import { PendingRequest } from '../types';
import { fetchRequestsFromServer } from '../utils/storage';

interface LandingPageProps {
  onOpenAuth: (initialTab?: 'login' | 'register' | 'admin') => void;
  pendingRequests?: PendingRequest[];
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, pendingRequests = [] }) => {
  const [realRequests, setRealRequests] = useState<PendingRequest[]>(pendingRequests);

  useEffect(() => {
    setRealRequests(pendingRequests);
  }, [pendingRequests]);

  useEffect(() => {
    // Fetch live requests periodically
    const loadRequests = async () => {
      const serverReqs = await fetchRequestsFromServer();
      if (serverReqs && serverReqs.length > 0) {
        setRealRequests(serverReqs);
      }
    };
    loadRequests();
    const interval = setInterval(loadRequests, 5000);
    return () => clearInterval(interval);
  }, []);

  // Filter ONLY real withdrawal requests submitted by actual website users
  const realWithdrawals = realRequests.filter((r) => r.type === 'withdraw');

  const [activeProofIndex, setActiveProofIndex] = useState(0);

  // Dynamic Animated Numbers State
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [signalAccuracy, setSignalAccuracy] = useState(0);
  const [activePlayers, setActivePlayers] = useState(0);

  // Helper to format Kurdish numbers
  const toKurdishDigits = (val: number | string): string => {
    const kurdishDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return val.toString().replace(/\d/g, (d) => kurdishDigits[parseInt(d, 10)]);
  };

  const formatKurdishNum = (num: number, isDecimal = false) => {
    if (isDecimal) {
      return toKurdishDigits(num.toFixed(1));
    }
    return toKurdishDigits(Math.floor(num).toLocaleString('en-US'));
  };

  // Initial Count Up Animation
  useEffect(() => {
    const duration = 1600; // ms
    const steps = 40;
    const intervalTime = duration / steps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = Math.min(step / steps, 1);
      // Easing out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);

      setActiveUsersCount(Math.round(easeProgress * 150));
      setTotalWithdrawn(Math.round(easeProgress * 250000));
      setSignalAccuracy(Number((easeProgress * 95.0).toFixed(1)));
      setActivePlayers(Math.round(easeProgress * 45));

      if (step >= steps) {
        clearInterval(timer);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, []);

  // Live periodic fluctuation to keep numbers dynamic / moving
  useEffect(() => {
    const liveTimer = setInterval(() => {
      // Random slight fluctuation in active players
      setActivePlayers((prev) => {
        const delta = Math.floor(Math.random() * 3) - 1; // -1 to +1
        return Math.max(35, Math.min(55, prev + delta));
      });

      setActiveUsersCount((prev) => {
        const delta = Math.random() > 0.7 ? 1 : 0;
        return prev + delta;
      });

      // Occasionally add small withdrawal amount
      if (Math.random() > 0.7) {
        setTotalWithdrawn((prev) => prev + 5000);
      }
    }, 3200);

    return () => clearInterval(liveTimer);
  }, []);

  useEffect(() => {
    if (realWithdrawals.length > 0) {
      const timer = setInterval(() => {
        setActiveProofIndex((prev) => (prev + 1) % realWithdrawals.length);
      }, 3500);
      return () => clearInterval(timer);
    }
  }, [realWithdrawals.length]);

  return (
    <div className="w-full space-y-8 text-right font-sans antialiased">
      {/* HERO SECTION */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#060e1f] via-[#050914] to-[#040e09] border border-emerald-500/30 p-6 sm:p-12 shadow-2xl overflow-hidden text-center backdrop-blur-xl">
        {/* Glow & Mesh Background Effects (Black, Blue & Green theme) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[550px] h-[320px] bg-blue-600/15 blur-[140px] pointer-events-none rounded-full z-10" />
        <div className="absolute -bottom-20 right-10 w-96 h-96 bg-emerald-600/15 blur-[130px] pointer-events-none rounded-full z-10" />
        <div className="absolute top-10 left-10 w-80 h-80 bg-blue-600/10 blur-[110px] pointer-events-none rounded-full z-10" />

        {/* Language Selector at Top of Landing Hero */}
        <div className="relative z-20 flex justify-center mb-6">
          <LanguageSelector />
        </div>

        {/* Feature Pill Badge */}
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-3 mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-950/90 via-[#0a1810] to-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-xl shadow-emerald-950/60 backdrop-blur-md">
            <Gamepad2 className="w-4 h-4 text-emerald-400 animate-bounce" />
            <span>یاری بکه و داهاتی ڕاستەقینە ببه‌وه‌ لە یەکەم پلاتفۆرمی یارییەکانی بەختی کوردستان</span>
          </div>
        </div>

        {/* Main Logo & High-Impact Headline */}
        <div className="relative z-20 flex flex-col items-center justify-center space-y-6 max-w-3xl mx-auto">
          <div className="relative group cursor-pointer">
            {/* Ambient Multi-color Glowing Aura */}
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-600 via-emerald-500 to-blue-600 rounded-full blur-xl opacity-75 group-hover:opacity-100 group-hover:blur-2xl transition-all duration-700 animate-pulse" />
            
            {/* Outer Decorative Ring */}
            <div className="relative p-2 sm:p-2.5 rounded-3xl bg-gradient-to-br from-blue-600/60 via-emerald-500/40 to-blue-600/60 border border-emerald-400/50 shadow-[0_0_35px_rgba(16,185,129,0.3)] backdrop-blur-2xl transition-transform duration-500 group-hover:scale-105">
              <div className="relative overflow-hidden rounded-2xl bg-zinc-950 p-1 border border-blue-500/30">
                <img
                  src={logoImg}
                  alt="Money Online Logo"
                  className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl object-cover shadow-2xl transform transition-transform duration-500 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                {/* Light Reflection Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              </div>


            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.2]">
            <span className="bg-gradient-to-r from-blue-500 via-emerald-400 to-blue-400 bg-clip-text text-transparent drop-shadow-sm">
              Money Online
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-zinc-300 leading-relaxed font-normal max-w-2xl mx-auto">
            پلاتفۆرمی پێشکەوتووی یارییەکانی بەخت و داهاتی ڕۆژانە لە کوردستان.
            یاری بکە، باڵانسەکەت زیاد بکە و داواکاری ڕاکێشانی قازانجەکانت بنێرە بۆ هەژماری{' '}
            <strong className="text-emerald-400 font-black">FIB Bank</strong>.
          </p>
        </div>

        {/* Hero Call to Actions */}
        <div className="relative z-20 mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-md mx-auto">
          <button
            onClick={() => onOpenAuth('register')}
            className="w-full sm:w-auto flex-1 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-700 hover:from-blue-500 hover:to-emerald-500 text-white font-black text-sm sm:text-base shadow-2xl shadow-emerald-950/80 border border-emerald-400/40 transition-all flex items-center justify-center gap-2 group active:scale-95 cursor-pointer"
          >
            <span>دەستپێکردن (دروستکردنی ئەکاونت)</span>
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1.5 transition-transform" />
          </button>

          <button
            onClick={() => onOpenAuth('login')}
            className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-[#061021]/90 hover:bg-[#0c1a36] text-zinc-200 hover:text-white font-bold text-sm border border-blue-700/60 transition-all flex items-center justify-center gap-2 cursor-pointer backdrop-blur-md"
          >
            <Lock className="w-4 h-4 text-blue-400" />
            <span>چوونە ژوورەوە</span>
          </button>
        </div>

        {/* Security / Verification Badge */}
        <p className="text-[11px] sm:text-xs text-zinc-400 mt-5 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>تۆمارکردن ١٠٪ بەخۆڕاییە • پرۆسەی ڕاکێشانی پارە لە ڕێگەی FIB خێرا و متمانەپێکراوە</span>
        </p>
      </div>

      {/* 🎨 VISUAL STEP-BY-STEP TUTORIAL WITH DIAGRAMS (فێرکاری بە رسم لەژێر چونە ژوورەوە) */}
      <VisualTutorial />

      {/* MODERN STATS DISPLAY GRID - Clean 2-card display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-w-2xl mx-auto">
        <div className="bg-[#050b17]/90 border border-blue-900/60 rounded-2xl p-4 sm:p-5 text-center shadow-lg relative overflow-hidden group hover:border-blue-500/70 transition-all">
          <div className="absolute top-0 right-0 w-16 h-16 bg-blue-600/10 rounded-bl-full pointer-events-none" />
          <Users className="w-7 h-7 text-blue-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight transition-all duration-300">
            {formatKurdishNum(activeUsersCount)}+
          </div>
          <div className="text-xs sm:text-sm text-zinc-300 mt-1 font-bold">بەکارهێنەری چالاک</div>
        </div>

        <div className="bg-[#050a07]/90 border border-emerald-900/60 rounded-2xl p-4 sm:p-5 text-center shadow-lg relative overflow-hidden group hover:border-emerald-500/70 transition-all">
          <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-600/10 rounded-bl-full pointer-events-none" />
          <DollarSign className="w-7 h-7 text-emerald-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight transition-all duration-300">
            {formatKurdishNum(totalWithdrawn)}+
          </div>
          <div className="text-xs sm:text-sm text-emerald-400 mt-1 font-bold">دۆلار ($) پارەی ڕاکێشراو</div>
        </div>
      </div>

      {/* LIVE RECENT WITHDRAWALS STREAM & MOVING NEWS TICKER */}
      <div className="bg-[#08080c]/90 border border-emerald-900/50 rounded-3xl p-5 sm:p-7 shadow-2xl relative overflow-hidden space-y-5">
        {/* Header with Live Status */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-emerald-950/80 pb-4 gap-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3.5 w-3.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
            </span>
            <h3 className="text-base sm:text-lg font-black text-white flex flex-wrap items-center gap-1.5 leading-snug">
              <span>داواکارییەکانی ڕاکێشانی بەکارهێنەرانی ڕاستەقینە</span>
              <span className="text-xs font-semibold text-emerald-400 font-sans cursor-default">(First Iraqi Bank)</span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-400 bg-emerald-950/90 px-3 py-1.5 rounded-xl border border-emerald-800/50 flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ڕاکێشانی ڕاستەقینە ({realWithdrawals.length})</span>
            </span>
          </div>
        </div>

        {realWithdrawals.length === 0 ? (
          <div className="bg-[#0e0a0f]/80 border border-emerald-500/30 rounded-2xl p-6 text-center space-y-2">
            <div className="text-emerald-400 font-bold text-sm flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>هیچ داواکارییەکی ڕاکێشانی پارە لە ئێستادا نییە</span>
            </div>
            <p className="text-xs text-zinc-400 max-w-lg mx-auto leading-relaxed">
              تەنها داواکارییە ڕاستەقینەکانی بەکارهێنەران لەکاتی ڕاکێشاندا لەم بەشەدا نیشان دەدرێن. هەركاتێک بەکارهێنەرێک داواکاری ڕاکێشان لەڕێگەی FIB بنێرێت، ناو و بڕی داواکراوی لێرەدا دەردەکەوێت.
            </p>
          </div>
        ) : (
          <>
            {/* CONTINUOUS DYNAMIC MOVING NEWS TICKER BANNER */}
            <div className="relative w-full bg-gradient-to-r from-[#0a1810] via-[#0e070c] to-[#0a1810] border border-emerald-500/40 rounded-2xl p-2.5 overflow-hidden shadow-inner group">
              <div className="absolute top-0 right-0 bottom-0 w-12 bg-gradient-to-l from-[#08080c] to-transparent z-10 pointer-events-none" />
              <div className="absolute top-0 left-0 bottom-0 w-12 bg-gradient-to-r from-[#08080c] to-transparent z-10 pointer-events-none" />

              <div className="flex w-max items-center gap-6 animate-ticker">
                {[...realWithdrawals, ...realWithdrawals].map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 bg-zinc-950/80 border border-emerald-800/40 hover:border-emerald-400 px-4 py-2 rounded-xl shrink-0 shadow-md transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-xs text-zinc-300 font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span className="text-white">{w.userName}</span>
                      <span className="text-[10px] text-zinc-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                        {w.userFib ? `FIB: ${w.userFib}` : 'کوردستان'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-emerald-400 font-mono font-black">{w.amount.toLocaleString()} $</span>
                      <span className="text-[10px] text-zinc-500 font-mono">({w.date})</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/80 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                      {w.status === 'approved' ? 'پەسەندکراو ✅' : 'لە چاوەڕوانیدایە ⏳'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured Live Highlight Box */}
            {realWithdrawals[activeProofIndex] && (
              <div className="bg-gradient-to-r from-red-950/40 via-[#07130c] to-emerald-950/40 border border-emerald-500/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-right shadow-xl">
                <div className="flex items-center gap-3.5 w-full sm:w-auto">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold shrink-0 shadow-lg shadow-emerald-950">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-white flex items-center gap-2">
                      <span>{realWithdrawals[activeProofIndex].userName}</span>
                      <span className="text-[11px] text-zinc-400 bg-zinc-900 px-2.5 py-0.5 rounded-md border border-zinc-800 font-mono">
                        {realWithdrawals[activeProofIndex].userFib ? `FIB: ${realWithdrawals[activeProofIndex].userFib}` : 'بەکارهێنەری ڕاستەقینە'}
                      </span>
                    </div>
                    <div className="text-xs text-emerald-400 font-mono mt-1 flex items-center gap-2">
                      <span>بڕی داواکراو:</span>
                      <strong className="text-white text-base font-black">{realWithdrawals[activeProofIndex].amount.toLocaleString()} $</strong>
                    </div>
                  </div>
                </div>

                <div className="text-left w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 border-emerald-950/80 pt-3 sm:pt-0">
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full flex items-center gap-1.5">
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
                    {realWithdrawals[activeProofIndex].status === 'approved' ? 'پەسەندکراو لە First Iraqi Bank' : 'لە چاوەڕوانی پەسەندکردندایە'}
                  </span>
                  <span className="text-xs text-zinc-400 mt-1 font-mono">
                    کاتی داواکاری: {realWithdrawals[activeProofIndex].date}
                  </span>
                </div>
              </div>
            )}

            {/* Scrolling Grid Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {realWithdrawals.map((w, idx) => (
                <div
                  key={w.id || idx}
                  onClick={() => setActiveProofIndex(idx)}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-all ${
                    idx === activeProofIndex
                      ? 'bg-emerald-950/80 border-emerald-400 text-white shadow-lg ring-1 ring-emerald-500/50 scale-[1.02]'
                      : 'bg-[#09090e]/60 border-zinc-900 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${idx === activeProofIndex ? 'bg-emerald-400 animate-ping' : 'bg-emerald-600'}`} />
                    <span className="font-semibold">{w.userName}</span>
                  </div>
                  <span className="font-mono text-emerald-400 font-bold">{w.amount.toLocaleString()} $</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* WHY MONEY ONLINE & FEATURES */}
      <div className="bg-[#050b17]/90 border border-blue-900/40 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-7">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider bg-blue-950/80 px-3.5 py-1.5 rounded-full border border-blue-900/60">
            <Gamepad2 className="w-4 h-4 text-emerald-400" />
            <span>دەربارەی یارییەکانی پلاتفۆرمەکە</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            چۆن لە <span className="text-blue-500">Money Online</span> یاری بکەم و قازانج بکەم؟
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-normal">
            Money Online وەک گەورەترین پلاتفۆرمی یارییەکانی بەخت و بەدەستهێنانی داهات لە کوردستان دروستکراوە، تا بە ئەنجامدانی یارییە خێراکان وەک چەرخی بەخت، شیر و خەت و زار، ڕاستەوخۆ قازانج کۆبکەیتەوە و بیبەیتەوە!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          <div className="bg-[#061021] border border-blue-900/40 rounded-2xl p-6 space-y-3.5 hover:border-blue-500/60 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">١. یارییەکانی بەخت و چەرخی شانس</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              یاری بە جۆراوجۆر بکه و چەرخی بەخت بسوڕێنەرەوە تا لە هەر خولەکێکدا خەڵاتی کاش و قازانجی بەردەوام ببەیتەوە بۆ باڵانسەکەت.
            </p>
          </div>

          <div className="bg-[#060e0a] border border-emerald-900/40 rounded-2xl p-6 space-y-3.5 hover:border-emerald-500/60 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
              <Dices className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">٢. شیر و خەت و زاری خێرا</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              تەنها بە هەڵبژاردنی شیر یان خەت و فڕێدانی زار، شانسەکەت زیاد بکه و دووقاتکردنەوەی قازانجی ڕاستەوخۆ ئەزموون بکه.
            </p>
          </div>

          <div className="bg-[#061021] border border-blue-900/40 rounded-2xl p-6 space-y-3.5 hover:border-blue-500/60 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">٣. ڕاکێشانی قازانج بۆ FIB Bank</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              تەواوی پارەی برادراوە لە یارییەکاندا پاش پێداچوونەوەی ئەدمین دەگوازرێتەوە بۆ هەژماری FIBی خۆت بە سۆز و خێرایی.
            </p>
          </div>
        </div>
      </div>

      {/* HOW IT WORKS - 3 EASY STEPS */}
      <div className="bg-gradient-to-br from-[#050b17] via-[#050812] to-[#040a07] border border-emerald-900/50 rounded-3xl p-6 sm:p-9 shadow-2xl">
        <div className="text-center mb-9 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-white">چۆن دەست بە یاری بکه م؟ (تەنها ٣ هەنگاو)</h2>
          <p className="text-xs sm:text-sm text-zinc-400">لە کەمتر لە ٥ خولەکدا دەتوانیت دەست بە یاری بکەیت و قازانج کۆبکەیتەوە</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          <div className="bg-[#061021]/90 border border-blue-900/50 rounded-2xl p-6 text-center space-y-3.5 relative shadow-xl">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono font-black text-lg flex items-center justify-center mx-auto shadow-lg shadow-blue-950">
              1
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white">تۆمارکردنی ئەکاونت</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              ناوەکەت و وشەی نهێنی بنووسە بۆ دروستکردنی ئەکاونتی بەخۆڕایی و وەرگرتنی هەمبانەی دەستپێک.
            </p>
          </div>

          <div className="bg-[#050d08]/90 border border-emerald-900/50 rounded-2xl p-6 text-center space-y-3.5 relative shadow-xl">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-mono font-black text-lg flex items-center justify-center mx-auto shadow-lg shadow-emerald-950">
              2
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white">هەڵبژاردنی یاری و دەستپێکردن</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              یاری چەرخی بەخت، شیر و خەت یان زار بکه و باڵانسەکە بەبەردەوامی دووقات و زیاتر بکە.
            </p>
          </div>

          <div className="bg-[#061021]/90 border border-blue-900/50 rounded-2xl p-6 text-center space-y-3.5 relative shadow-xl">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono font-black text-lg flex items-center justify-center mx-auto shadow-lg shadow-blue-950">
              3
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white">ڕاکێشانی قازانج بۆ FIB</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              داواکاری ڕاکێشانی قازانجی یارییەکانت بنێرە و ئەدمین لە کەمترین کاتدا پارەکەت بۆ FIB دەنێرێت.
            </p>
          </div>
        </div>
      </div>

      {/* USER REVIEWS / TESTIMONIALS */}
      <div className="bg-[#050b17]/90 border border-emerald-900/40 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-black text-white">ڕای یاریزانانی ڕاستەقینە</h2>
          <p className="text-xs sm:text-sm text-zinc-400">ئەزموونی ئەو کەسانەی لە ڕێگەی یاری کردنی Money Online داهات بەدەستدەهێنن</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-[#061021] border border-blue-950 rounded-2xl p-5 space-y-3 text-right shadow-lg">
            <div className="flex items-center gap-1 text-emerald-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-emerald-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              "لە یاری چەرخی بەختدا قازانجێکی زۆر باشم کرد و لە ماوەی کەمتر لە ١٥ خولەکدا پارەکەم ڕاکێشایەوە بۆ FIB."
            </p>
            <div className="text-xs font-bold text-emerald-400 pt-2 border-t border-emerald-950/80">
              نەبەز عومەر — سلێمانی
            </div>
          </div>

          <div className="bg-[#050b07] border border-emerald-950 rounded-2xl p-5 space-y-3 text-right shadow-lg">
            <div className="flex items-center gap-1 text-blue-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-blue-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              "یاری شیر و خەت و زار زۆر خۆش و دادپەروەرانەیە! ڕۆژانە یاری دەکەم و باڵانسم زیاد دەکەم."
            </p>
            <div className="text-xs font-bold text-blue-400 pt-2 border-t border-blue-950/80">
              دەریا سابیر — هەولێر
            </div>
          </div>

          <div className="bg-[#061021] border border-blue-950 rounded-2xl p-5 space-y-3 text-right shadow-lg">
            <div className="flex items-center gap-1 text-emerald-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-emerald-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              "بەڕاستی بەسوودترین و خۆشترین پلاتفۆرمی یارییە لە کوردستاندا، زۆر ئاسان و خێرایە."
            </p>
            <div className="text-xs font-bold text-emerald-400 pt-2 border-t border-emerald-950/80">
              ڕێبوار کەریم — دەهۆک
            </div>
          </div>
        </div>
      </div>

      {/* FINAL CTA FOOTER CARD */}
      <div className="bg-gradient-to-r from-blue-950 via-[#07130b] to-emerald-950 border border-emerald-500/50 rounded-3xl p-8 sm:p-11 text-center space-y-6 shadow-2xl relative overflow-hidden backdrop-blur-xl">
        <div className="max-w-2xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-4xl font-black text-white">
            ئامادەیت بۆ دەستپێکردن و یاری کردن و بەدەستهێنانی داهات؟
          </h2>
          <p className="text-xs sm:text-base text-zinc-300">
            ئێستا بپەیوەند بە زیاتر لە ١,٠٠٠ یاریزانی سەرکەوتووی پلاتفۆرمی Money Online
          </p>
        </div>

        <button
          onClick={() => onOpenAuth('register')}
          className="px-9 py-4.5 rounded-2xl bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 hover:from-blue-500 hover:to-emerald-500 text-white font-black text-base shadow-2xl shadow-emerald-950 border border-emerald-400/40 transition-all cursor-pointer active:scale-95 inline-flex items-center gap-2.5"
        >
          <span>تۆمارکردنی بەخۆڕایی لە Money Online</span>
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
      </div>
    </div>
  );
};

