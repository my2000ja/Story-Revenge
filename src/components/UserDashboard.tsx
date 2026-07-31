import React, { useState, useEffect } from 'react';
import {
  Zap,
  Wallet,
  Sparkles,
  ArrowDownToLine,
  CheckCircle2,
  Star,
  ShieldCheck,
  HelpCircle,
  Activity,
  Clock,
  ShoppingBag,
  TrendingUp,
  Trash2,
  Calendar,
  Gift,
  BookOpen,
  BadgeCheck,
  ShieldAlert,
  Edit3,
  AlertTriangle,
  Key,
  Phone,
  FileText,
  X,
  Lock,
  UserCheck,
  UserX,
  Users,
  Share2,
  Copy,
  Link,
  Check,
  Smartphone,
  Gamepad2
} from 'lucide-react';
import { User, PendingRequest, AppSettings, ActivityLog } from '../types';
import { getActivityLogs, clearActivityLogs, saveUserData } from '../utils/storage';
import { GamesHub } from './GamesHub';

interface UserDashboardProps {
  user: User;
  userKey?: string;
  settings: AppSettings;
  onRequestBuy: (pkgName: string, price: number, clicks: number, isMonthly: boolean) => void;
  onRequestWithdraw: (fibNumber: string, amount: number) => void;
  onClaimFreeGift?: () => void;
  onNavigateView?: (view: 'home' | 'history' | 'admin') => void;
  onUpdateUser?: (key: string, updatedUser: User) => void;
  onRecordGameLoss?: (lossAmount: number) => void;
  onDeleteAccount?: (key: string) => void;
  onRequestAuth?: (tab?: 'login' | 'register') => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  userKey = '',
  settings,
  onRequestBuy,
  onRequestWithdraw,
  onClaimFreeGift,
  onNavigateView,
  onUpdateUser,
  onRecordGameLoss,
  onDeleteAccount,
  onRequestAuth,
  showToast
}) => {
  const [withdrawFib, setWithdrawFib] = useState(user.fib || '');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [activities, setActivities] = useState<ActivityLog[]>(() =>
    userKey ? getActivityLogs(userKey) : []
  );
  const [now, setNow] = useState(Date.now());

  // Profile Management States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(user.name || '');
  const [editFib, setEditFib] = useState(user.fib || '');
  const [editPass, setEditPass] = useState('');

  // Verification Modal States
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyPhone, setVerifyPhone] = useState(user.verificationPhone || user.fib || '');
  const [verifyIdNumber, setVerifyIdNumber] = useState(user.verificationIdNumber || '');

  // Account Deletion Modal States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmPass, setDeleteConfirmPass] = useState('');

  // Packages Duration Selection State (Monthly / Yearly)
  const [packageDuration, setPackageDuration] = useState<'monthly' | 'yearly'>('monthly');

  // FIB Info Modal State
  const [isFibModalOpen, setIsFibModalOpen] = useState(false);

  // Sync edit state if user prop changes
  useEffect(() => {
    setEditName(user.name || '');
    setEditFib(user.fib || '');
    setVerifyPhone(user.verificationPhone || user.fib || '');
    setVerifyIdNumber(user.verificationIdNumber || '');
  }, [user]);

  // 1-second interval to update live countdown timer for 24h reset
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Helper to format countdown timer (HH:MM:SS)
  const formatCountdown = (ms: number) => {
    if (ms <= 0) return '00:00:00';
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const maxVipClicks = user.vipInitialClicks || 15;
  const vipClicks = user.vipDailyClicks !== undefined ? user.vipDailyClicks : maxVipClicks;
  const isVipWaiting =
    user.monthly &&
    vipClicks <= 0 &&
    user.vipNextResetTime &&
    now < user.vipNextResetTime;

  const vipTimeLeft =
    user.monthly && user.vipNextResetTime
      ? Math.max(0, user.vipNextResetTime - now)
      : 0;

  // VIP Plan Expiry Calculations
  const getVipExpiryInfo = () => {
    if (!user.monthly) return null;
    const expiryTime =
      user.vipExpiryDate ||
      user.vipNextResetTime ||
      (user.createdAt
        ? new Date(user.createdAt).getTime() + 30 * 60 * 1000
        : now + 30 * 60 * 1000);
    const msLeft = Math.max(0, expiryTime - now);
    const isExpired = expiryTime <= now;
    const isYearly = user.vipPlanType === 'yearly';
    const isMonthly = user.vipPlanType === 'monthly';

    const expiryDateObj = new Date(expiryTime);
    const formattedDate = `${expiryDateObj.getFullYear()}/${(
      expiryDateObj.getMonth() + 1
    )
      .toString()
      .padStart(2, '0')}/${expiryDateObj.getDate().toString().padStart(2, '0')}`;
    const formattedTime = expiryDateObj.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    return {
      expiryTime,
      msLeft,
      isExpired,
      isYearly,
      isMonthly,
      formattedDate,
      formattedTime,
      planTitle: isYearly
        ? '👑 پلانی VIPی ساڵانە'
        : isMonthly
        ? '📅 پلانی VIPی مانگانە'
        : '⚡ پلانی VIPی ۳۰ خولەکی (گرین)',
      planBadge: isYearly ? '👑 ساڵانە' : isMonthly ? '📅 مانگانە' : '⚡ ۳۰ خولەکی'
    };
  };

  const vipExpiryInfo = getVipExpiryInfo();

  // Auto-expire VIP plan if 30-minute expiration timer has passed
  useEffect(() => {
    if (user.monthly) {
      const expiryTime = user.vipExpiryDate || user.vipNextResetTime;
      if (expiryTime && now >= expiryTime) {
        const expiredUser: User = {
          ...user,
          monthly: false,
          vipExpiryDate: null,
          vipDailyClicks: 0,
          vipNextResetTime: null
        };
        if (userKey) {
          saveUserData(userKey, expiredUser);
        }
        if (onUpdateUser) {
          onUpdateUser(expiredUser);
        }
        showToast('ماوەی ۳۰ خولەکی پلانەکەت تەواو بوو و کۆتایی هات! کلیکەکان نوێ نابنەوە؛ تکایە پلانێکی تر بگرە.', 'info');
      }
    }
  }, [now, user, userKey, onUpdateUser, showToast]);

  // Daily Free Gift Calculations
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const lastGiftTime = user.lastFreeGiftClaimedAt || 0;
  const giftMsLeft = Math.max(0, ONE_DAY_MS - (now - lastGiftTime));
  const isGiftAvailable = giftMsLeft <= 0;

  // Refresh activity logs list when actions occur
  const refreshActivities = () => {
    if (userKey) {
      setActivities(getActivityLogs(userKey));
    }
  };

  const handleClearActivities = () => {
    if (userKey) {
      clearActivityLogs(userKey);
      setActivities([]);
      showToast('تۆماری چالاکییەکان سڕایەوە!', 'info');
    }
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!withdrawFib.trim()) {
      showToast('تکایە ژمارەی FIB بۆ ڕاکێشان بنووسە!', 'error');
      return;
    }
    if (!amt || amt <= 0) {
      showToast('تکایە بڕی پارە بەدروستی بنووسە!', 'error');
      return;
    }
    if (amt > 1000) {
      showToast('زۆرترین بڕی پارە بۆ ڕاکێشانەوە ۱,۰۰۰ دۆلارە ($1,000)! لەوە زیاتر ناکێشرێتەوە.', 'error');
      return;
    }

    const now = Date.now();
    const isReset = user.weeklyWithdrawalResetTime && now >= user.weeklyWithdrawalResetTime;
    const currentWeeklyCount = isReset ? 0 : (user.weeklyWithdrawalCount || 0);
    if (currentWeeklyCount >= 5) {
      showToast('تەنها ٥ جار ڕێگەپێدراوە لە هەفتەیەکدا پارە بکێشیتەوە! لە هەفتەی تازە دەتوانیت دیسان پارە بکێشیتەوە.', 'error');
      return;
    }

    if (amt > user.balance) {
      showToast('باڵانسی بەردەستت لەم بڕە کەمترە!', 'error');
      return;
    }

    onRequestWithdraw(withdrawFib.trim(), amt);
    setWithdrawAmount('');
    setTimeout(refreshActivities, 50);
  };

  // Handle Save Profile Edits
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast('تکایە ناوی سیانی بەدروستی بنووسە!', 'error');
      return;
    }
    if (!editFib.trim()) {
      showToast('تکایە ژمارەی FIB / موبایل بەدروستی بنووسە!', 'error');
      return;
    }

    const updatedUser: User = {
      ...user,
      name: editName.trim(),
      fib: editFib.trim(),
      pass: editPass.trim() ? editPass.trim() : user.pass
    };

    if (onUpdateUser && userKey) {
      onUpdateUser(userKey, updatedUser);
    }
    setIsEditingProfile(false);
    setEditPass('');
    showToast('زانیارییەکانی پرۆفایلەکەت بەسەرکەوتوویی دەستکاری کران! ✅', 'success');
  };

  // Handle Submit Verification Request
  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyPhone.trim() || verifyPhone.trim().length < 8) {
      showToast('تکایە ژمارەی موبایلی ڕاستەقینە بۆ ڤێریفایکردن بنووسە!', 'error');
      return;
    }
    if (!verifyIdNumber.trim()) {
      showToast('تکایە ژمارەی ناسنامە یان پاسپۆرت بنووسە!', 'error');
      return;
    }

    const updatedUser: User = {
      ...user,
      verificationStatus: 'pending',
      verificationPhone: verifyPhone.trim(),
      verificationIdNumber: verifyIdNumber.trim()
    };

    if (onUpdateUser && userKey) {
      onUpdateUser(userKey, updatedUser);
    }
    setIsVerifyModalOpen(false);
    showToast('داواکاری ڤێریافیکردنی پرۆفایلەکەت نێردرا! ⏳ چاوەڕوانی پێداچوونەوە بە.', 'info');
  };

  // Handle Confirm Account Deletion
  const handleConfirmDeleteAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmPass !== user.pass) {
      showToast('پاسۆردەکەت هەڵەیە! ناتوانرێت ئەکاونت بسڕدرێتەوە.', 'error');
      return;
    }

    if (onDeleteAccount && userKey) {
      onDeleteAccount(userKey);
      setIsDeleteModalOpen(false);
      showToast('ئەکاونتەکەت بە یەکجاری سڕایەوە!', 'info');
    }
  };

  const isClickEnabled = user.monthly ? vipClicks > 0 : user.clicks > 0;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 text-right">
      {/* 👤 USER PROFILE & VERIFICATION CARD */}
      <div className="bg-[#121215] border border-[#27272a] rounded-xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#27272a] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 font-bold font-mono text-lg flex items-center justify-center shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-zinc-100">{user.name}</h2>
                {user.verificationStatus === 'verified' && (
                  <span className="bg-sky-500/20 text-sky-400 border border-sky-500/40 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow">
                    <BadgeCheck className="w-3.5 h-3.5 fill-sky-400 text-[#121215]" />
                    <span>سەلمێنراو (Verified)</span>
                  </span>
                )}
                {user.verificationStatus === 'pending' && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400 animate-spin" />
                    <span>لە چاوەڕوانیی ڤێریفاید</span>
                  </span>
                )}
                {user.verificationStatus === 'rejected' && (
                  <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-rose-400" />
                    <span>ڤێریفاید ڕەتکرایەوە</span>
                  </span>
                )}
                {(!user.verificationStatus || user.verificationStatus === 'none') && (
                  <span className="bg-zinc-800 text-zinc-400 border border-zinc-700 text-[10px] font-mono px-2 py-0.5 rounded">
                    ⚠️ پرۆفایلی نەسەلمێنراو
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400 font-mono mt-1 flex flex-wrap gap-x-4 gap-y-1">
                <span>📱 FIB / موبایل: <strong className="text-amber-400">{user.fib}</strong></span>
                {user.createdAt && <span>📅 بەشداربوو لە: <strong className="text-zinc-300">{user.createdAt}</strong></span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button
              onClick={() => setIsEditingProfile(true)}
              className="flex-1 sm:flex-initial bg-[#18181b] hover:bg-indigo-600 hover:text-white text-zinc-200 text-xs font-bold py-2 px-3 rounded-lg border border-[#27272a] hover:border-indigo-500 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
              <span>دەستکاریکردنی پرۆفایل</span>
            </button>

            {user.verificationStatus !== 'verified' && (
              <button
                onClick={() => setIsVerifyModalOpen(true)}
                className="flex-1 sm:flex-initial bg-sky-950/60 hover:bg-sky-600 text-sky-300 hover:text-white text-xs font-bold py-2 px-3 rounded-lg border border-sky-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>ڤێریفایکردنی پرۆفایل</span>
              </button>
            )}

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="bg-rose-950/40 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold py-2 px-3 rounded-lg border border-rose-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              title="سڕینەوەی تەواوەتی ئەکاونت"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>سڕینەوە</span>
            </button>
          </div>
        </div>
      </div>
      {/* VIP Expiry & Status Card */}
      {user.monthly && vipExpiryInfo && (
        <div className={`border rounded-xl p-4 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-right transition-all ${
          vipExpiryInfo.isExpired
            ? 'bg-rose-950/40 border-rose-500/50'
            : 'bg-gradient-to-r from-indigo-950/80 via-[#121215] to-indigo-950/80 border-indigo-500/60 shadow-indigo-950/40'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              vipExpiryInfo.isExpired
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                : 'bg-indigo-600/20 border-indigo-500/40 text-amber-400'
            }`}>
              <Star className="w-6 h-6 fill-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-zinc-100 text-sm">
                  {vipExpiryInfo.isExpired ? 'پلانی VIPەکەت بەسەرچووە' : vipExpiryInfo.planTitle}
                </span>
                <span className={`text-[10px] font-mono text-white font-bold px-2 py-0.5 rounded shadow ${
                  vipExpiryInfo.isExpired ? 'bg-rose-600' : vipExpiryInfo.isYearly ? 'bg-amber-600' : 'bg-emerald-600'
                }`}>
                  {vipExpiryInfo.isExpired ? '⚠️ EXPIRED' : vipExpiryInfo.planBadge}
                </span>
              </div>
              <div className="text-xs text-zinc-300 mt-1 font-mono flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-1 text-amber-300">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  <span>کاتی بەسەرچوون: <strong className="text-white">{vipExpiryInfo.formattedDate}</strong> ({vipExpiryInfo.formattedTime})</span>
                </span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                  vipExpiryInfo.isExpired
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : vipExpiryInfo.isYearly
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}>
                  {vipExpiryInfo.isExpired
                    ? '⚠️ بەسەرچووە (کۆتایی هات)'
                    : `⏳ کاتی ماوە بۆ کۆتایی هاتنی پلان: ${formatCountdown(vipExpiryInfo.msLeft)}`}
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs font-mono text-indigo-200 bg-indigo-950/80 border border-indigo-500/30 px-3 py-1.5 rounded-lg w-full sm:w-auto text-center font-bold">
            پلانی چالاكکراو
          </div>
        </div>
      )}

      {/* 💳 DEPOSIT & WALLET TOP-UP SECTION (بەشی داواکاریی پارەداخستن) */}
      <div id="deposit-hub" className="bg-gradient-to-b from-[#121217] via-[#09090c] to-[#121217] border border-indigo-500/40 rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden space-y-5">
        {/* Glow backdrop */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#27272a] pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/20 border border-indigo-500/40 rounded-xl text-indigo-400 shadow-inner">
              <Wallet className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-100 tracking-wide flex items-center gap-2">
                <span>بەشی داواکاریی پارەداخستن (Deposit Hub)</span>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                  ⚡ FIB BANKING
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                پارە بنێرە بۆ حسابی FIB و داواکاری ناردن تۆمار بکە تاوەکو ئەدمین پەسەندی بکات و بخرێتە سەر باڵانسەکەت
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsFibModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 px-3.5 py-2 rounded-xl transition-all cursor-pointer self-start sm:self-auto shadow-md"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>ژمارەی حسابی FIB</span>
          </button>
        </div>

        {/* Balance & Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10">
          <div className="bg-[#09090b] border border-emerald-500/40 p-4 rounded-xl text-right flex items-center justify-between">
            <div>
              <span className="text-[11px] text-zinc-400 block mb-0.5 font-mono">باڵانسی خەمڵێنراوی بەردەست</span>
              <span className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
                {user.balance.toLocaleString()} $
              </span>
            </div>
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
              <Wallet className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-[#09090b] border border-indigo-500/40 p-4 rounded-xl text-right flex items-center justify-between">
            <div>
              <span className="text-[11px] text-zinc-400 block mb-0.5 font-mono">شێوازی ڕاستەوخۆی پارەدان</span>
              <span className="text-sm font-bold text-indigo-400 block">
                بانکی FIB (ژمارەی حساب)
              </span>
            </div>
            <button
              onClick={() => setIsFibModalOpen(true)}
              className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
              <span>بینینی ژمارەی حساب</span>
            </button>
          </div>
        </div>

        {/* DIRECT DEPOSIT REQUEST FORM */}
        <div className="bg-[#09090b] border border-[#27272a] rounded-2xl p-4 sm:p-5 space-y-4 relative z-10">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>فۆرمی تۆمارکردنی داواکاری پارەداخستن (Deposit Form)</span>
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">مۆڵەت: ئەدمین پاش بینین پەسەندی دەکات</span>
          </div>

          <div className="space-y-3">
            {/* Quick Amount Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">دیاریکردنی بڕی پارەی داخلکراو بە دۆلار ($):</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {[10, 25, 50, 100, 250, 500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      onRequestBuy(`پارەداخستن ($${amt.toLocaleString()})`, amt, 0, false);
                    }}
                    className="py-2 px-2.5 rounded-xl bg-[#121215] hover:bg-indigo-600 hover:text-white text-zinc-200 border border-[#27272a] hover:border-indigo-400 text-xs font-mono font-bold transition-all cursor-pointer"
                  >
                    +${amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Deposit Request Trigger */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onRequestBuy('داواکاری پارەداخستنی هەڵبژێردراو', 10, 0, false);
                }}
                className="w-full py-3.5 px-5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-600 hover:opacity-95 text-white border border-indigo-400/50 shadow-lg shadow-indigo-950/80 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>ناردنی داواکاری پارەداخستنی ڕاستەوخۆ بە دۆلار ($) + بارکردنی پسولە</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Games Hub Section (یارییەکانی بەخت و قازانج) */}
      <GamesHub
        user={user}
        userKey={userKey}
        onUpdateUser={onUpdateUser}
        onRecordGameLoss={onRecordGameLoss}
        showToast={showToast}
        onRequestDeposit={() => setIsFibModalOpen(true)}
        onRequestAuth={() => onRequestAuth && onRequestAuth('login')}
      />

      {/* FIB Account Info View Modal */}
      {isFibModalOpen && (
        <div 
          onClick={() => setIsFibModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer animate-fade-in"
        >
          <div className="bg-[#121215] border border-emerald-500/50 p-6 rounded-3xl max-w-sm w-full text-center space-y-4 relative shadow-2xl" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setIsFibModalOpen(false)}
              className="absolute top-4 left-4 p-1.5 rounded-full bg-[#18181b] text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-base">
                <Smartphone className="w-5 h-5" />
                <span>زانیاری ژمارەی حسابی FIB</span>
              </div>
              <p className="text-[11px] text-zinc-400">بانکی یەکەمی عێراقی (First Iraqi Bank)</p>
            </div>

            {/* FIB Account Number Display */}
            <div className="bg-[#09090b] border-2 border-emerald-500/60 rounded-2xl p-4 text-center space-y-2 shadow-2xl shadow-emerald-950/60">
              <span className="text-xs text-zinc-300 font-bold block">ژمارەی مۆبایل / حسابی FIB بۆ ناردنی پارە:</span>
              <div className="flex items-center justify-center gap-2 bg-[#121215] border border-emerald-500/40 p-2.5 rounded-xl">
                <span className="text-2xl font-mono font-black text-emerald-400 select-all tracking-wider dir-ltr block">
                  07512189730
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('07512189730');
                    showToast('ژمارەی حسابی FIB کۆپی کرا!', 'success');
                  }}
                  className="p-1.5 bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/40 rounded-lg text-emerald-400 transition-colors cursor-pointer"
                  title="کۆپیکردن"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[#09090b] border border-emerald-500/20 rounded-xl p-3 text-right text-[11px] text-zinc-300 space-y-1.5">
              <div className="font-bold text-emerald-400 text-xs">ڕێنمایی ناردنی پارە:</div>
              <p className="leading-relaxed text-zinc-300">
                ١. ئەپڵیکەیشنی FIB لە موبایلەکەت بکەرەوە.<br />
                ٢. بڕی پارەی پێویست بنێرە بۆ ژمارەی مۆبایلی/حسابی سەرەوە (07512189730).<br />
                ٣. پاش ناردن، زانیاری پسولەکەت تۆمار بکە.
              </p>
            </div>

            <button
              onClick={() => setIsFibModalOpen(false)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-emerald-950/50 cursor-pointer"
            >
              داخستن
            </button>
          </div>
        </div>
      )}

      {/* Withdraw Money Section */}
      <div className="bg-[#121215] border border-[#27272a] rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex items-center gap-2 border-b border-[#27272a] pb-3">
          <ArrowDownToLine className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-zinc-100">
            ڕاکێشانی پارە بۆ FIB / FastPay
          </h2>
        </div>

        <form onSubmit={handleWithdrawSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-400">
              ژمارەی هەژماری FIB یان موبایل بۆ وەرگرتن
            </label>
            <input
              type="text"
              value={withdrawFib}
              onChange={(e) => setWithdrawFib(e.target.value)}
              placeholder="0750xxxxxxx"
              className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 px-3.5 py-2 rounded-lg text-xs outline-none focus:border-indigo-500 transition-all font-mono"
            />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-xs font-medium text-zinc-400">
                بڕی پارە بە دۆلار ($)
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  سنوورداری هەفتانە: {((user.weeklyWithdrawalResetTime && Date.now() >= user.weeklyWithdrawalResetTime) ? 0 : (user.weeklyWithdrawalCount || 0))}/5 ڕاکێشراو
                </span>
                <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  بەرزترین بڕ: $1,000
                </span>
              </div>
            </div>
            <input
              type="number"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="بەرزترین بڕ: 1000 دۆلار"
              className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 px-3.5 py-2 rounded-lg text-xs outline-none focus:border-indigo-500 transition-all font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs shadow transition-all"
          >
            داواکردنی ڕاکێشانی پارە
          </button>
        </form>
      </div>

      {/* Activity Log Section */}
      <div className="bg-[#121215] border border-[#27272a] rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wide">
              تۆماری چالاکییەکان (Activity Log)
            </h2>
          </div>
          {activities.length > 0 && (
            <button
              onClick={handleClearActivities}
              className="text-[11px] text-zinc-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاککردنەوە</span>
            </button>
          )}
        </div>

        {activities.length === 0 ? (
          <div className="text-center py-6 text-zinc-500 text-xs font-mono space-y-1">
            <Clock className="w-6 h-6 mx-auto text-zinc-600 mb-2 animate-pulse" />
            <p>هیچ چالاکییەک تۆمار نەکراوە تا ئێستا</p>
            <p className="text-[10px] text-zinc-600">کردارەکانی وەکو یاری، داواکاری کڕین یان ڕاکێشان لێرە بە ڕوونی تۆمار دەکرێن</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {activities.map((act) => {
              let IconComp = Activity;
              let badgeStyle = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';

              if (act.type === 'click') {
                IconComp = Zap;
                badgeStyle = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
              } else if (act.type === 'buy_request') {
                IconComp = ShoppingBag;
                badgeStyle = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
              } else if (act.type === 'withdraw_request') {
                IconComp = ArrowDownToLine;
                badgeStyle = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
              } else if (act.type === 'approval') {
                IconComp = CheckCircle2;
                badgeStyle = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
              } else if (act.type === 'signal') {
                IconComp = TrendingUp;
                badgeStyle = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
              }

              return (
                <div
                  key={act.id}
                  className="bg-[#09090b] border border-[#27272a] p-3 rounded-lg flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg border ${badgeStyle}`}>
                      <IconComp className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-zinc-100 text-xs">{act.title}</div>
                      <div className="text-zinc-400 text-[11px]">{act.detail}</div>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {act.date}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ✏️ EDIT PROFILE MODAL */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in text-right">
          <div className="bg-[#121215] border border-[#27272a] rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2 text-indigo-400">
                <Edit3 className="w-5 h-5" />
                <h3 className="font-bold text-zinc-100 text-sm">دەستکاریکردنی زانیارییەکانی پرۆفایل</h3>
              </div>
              <button
                onClick={() => setIsEditingProfile(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">ناوی سیانی</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="ناوی تەواوەت بنووسە"
                  className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 px-3.5 py-2.5 rounded-xl text-xs outline-none focus:border-indigo-500 font-bold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">ژمارەی FIB / موبایل</label>
                <input
                  type="text"
                  value={editFib}
                  onChange={(e) => setEditFib(e.target.value)}
                  placeholder="0750xxxxxxx"
                  className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 px-3.5 py-2.5 rounded-xl text-xs outline-none focus:border-indigo-500 font-mono"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  پاسۆردی نوێ <span className="text-zinc-500 text-[10px]">(ئەگەر بەتاڵ بێت ناگۆڕدرێت)</span>
                </label>
                <input
                  type="password"
                  value={editPass}
                  onChange={(e) => setEditPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 px-3.5 py-2.5 rounded-xl text-xs outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow transition-all cursor-pointer"
                >
                  پاشەکەوتکردنی گۆڕانکارییەکان
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="bg-[#18181b] hover:bg-zinc-800 text-zinc-300 font-bold py-2.5 px-4 rounded-xl text-xs border border-[#27272a] cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🛡️ VERIFICATION MODAL */}
      {isVerifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in text-right">
          <div className="bg-[#121215] border border-sky-500/40 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2 text-sky-400">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="font-bold text-zinc-100 text-sm">داواکاری ڤێریفایکردنی پرۆفایل (Identity Verification)</h3>
              </div>
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-sky-950/30 border border-sky-500/30 p-3.5 rounded-xl text-xs text-sky-200 font-mono leading-relaxed space-y-1">
              <strong className="block text-sky-300 font-bold">🛡️ بۆچی پرۆفایلەکەت ڤێریفای دەکەیت؟</strong>
              <p className="text-[11px] text-zinc-300">
                ڤێریفایبوونی پرۆفایل زامنی سەلامەتی باڵانس و خێراکردنی ڕاکێشانی پارەیە بۆ FIB. هەروەها نیشانەی سەلمێنراو (Verified Badge ✅) وەردەگریت.
              </p>
            </div>

            <form onSubmit={handleSubmitVerification} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">ژمارەی موبایلی چالاک</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={verifyPhone}
                    onChange={(e) => setVerifyPhone(e.target.value)}
                    placeholder="0750xxxxxxx"
                    className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 pr-3.5 pl-9 py-2.5 rounded-xl text-xs outline-none focus:border-sky-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">ژمارەی ناسنامە یان پاسپۆرت</label>
                <div className="relative">
                  <FileText className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={verifyIdNumber}
                    onChange={(e) => setVerifyIdNumber(e.target.value)}
                    placeholder="ژمارەی ناسنامەی نیشتمانی / کارت/ پاسپۆرت"
                    className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 pr-3.5 pl-9 py-2.5 rounded-xl text-xs outline-none focus:border-sky-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>ناردنی داواکاری ڤێریفاید</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsVerifyModalOpen(false)}
                  className="bg-[#18181b] hover:bg-zinc-800 text-zinc-300 font-bold py-2.5 px-4 rounded-xl text-xs border border-[#27272a] cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🗑️ DELETE ACCOUNT CONFIRMATION MODAL */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in text-right">
          <div className="bg-[#121215] border border-rose-500/50 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5 text-rose-500 animate-bounce" />
                <h3 className="font-bold text-zinc-100 text-sm">سڕینەوەی بەکۆتایی ئەکاونت (Delete Account)</h3>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-rose-950/40 border border-rose-500/40 p-4 rounded-xl text-xs text-rose-200 font-mono space-y-2">
              <strong className="text-rose-400 font-bold block text-sm">⚠️ ئاگاداربە! ئەم کرداره ناتوانرێت پاشگەزبکرێتەوە.</strong>
              <p className="text-[11px] leading-relaxed text-zinc-300">
                بە سڕینەوەی ئەکاونتەکەت، هەموو باڵانسەکەت ({user.balance.toLocaleString()} $)، لەگەڵ مێژووی چالاکی و داواکارییەکانت بە یەکجاری لە سیستەمەکە دەسڕێنەوە.
              </p>
            </div>

            <form onSubmit={handleConfirmDeleteAccount} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  بۆ دڵنیابوونەوە، پاسۆردی هەژمارەکەت بنووسە:
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={deleteConfirmPass}
                    onChange={(e) => setDeleteConfirmPass(e.target.value)}
                    placeholder="پاسۆردەکەت تایپ بکە"
                    className="w-full bg-[#09090b] border border-rose-500/30 text-zinc-100 pr-3.5 pl-9 py-2.5 rounded-xl text-xs outline-none focus:border-rose-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>دڵنیام، ئەکاونتەکەم بسڕەوە</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="bg-[#18181b] hover:bg-zinc-800 text-zinc-300 font-bold py-2.5 px-4 rounded-xl text-xs border border-[#27272a] cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
