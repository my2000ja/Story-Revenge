import React, { useState } from 'react';
import {
  Gamepad2,
  Sparkles,
  Trophy,
  Dices,
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Flame,
  Award,
  Crosshair,
  ShieldAlert,
  Wallet,
  Layers,
  Grid
} from 'lucide-react';
import { User } from '../types';
import { addActivityLog } from '../utils/storage';
import { KonkanGame } from './KonkanGame';
import { DominoesGame } from './DominoesGame';
import { GoldTradingGame } from './GoldTradingGame';

interface GamesHubProps {
  user: User;
  userKey?: string;
  onUpdateUser?: (key: string, updatedUser: User) => void;
  onRecordGameLoss?: (lossAmount: number) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRequestDeposit?: () => void;
  onRequestAuth?: () => void;
}

export const GamesHub: React.FC<GamesHubProps> = ({
  user,
  userKey = '',
  onUpdateUser,
  onRecordGameLoss,
  showToast,
  onRequestDeposit,
  onRequestAuth
}) => {
  const [activeGame, setActiveGame] = useState<'wheel' | 'coin' | 'dice' | 'card' | 'roulette' | 'plinko' | 'crash' | 'slot' | 'konkan' | 'dominoes' | 'trading'>('trading');
  const [betAmount, setBetAmount] = useState<number>(1000);
  const [customBetInput, setCustomBetInput] = useState<string>('1000');
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelSpinsCount, setWheelSpinsCount] = useState<number>(0);
  const [consecutiveWins, setConsecutiveWins] = useState<number>(0);

  const [gameResult, setGameResult] = useState<{
    gameName: string;
    multiplier: number;
    winAmount: number;
    isWin: boolean;
    profit: number;
  } | null>(null);

  // Plinko State & Logic (Casino Style)
  const [plinkoRisk, setPlinkoRisk] = useState<'low' | 'medium' | 'high'>('medium');
  const [plinkoDropping, setPlinkoDropping] = useState(false);
  const [plinkoSlot, setPlinkoSlot] = useState<number | null>(null);
  const [plinkoBallPath, setPlinkoBallPath] = useState<number[]>([]);
  const [plinkoCurrentStep, setPlinkoCurrentStep] = useState<number>(-1);
  const [plinkoHistory, setPlinkoHistory] = useState<{ id: string; mult: number; risk: string }[]>([]);

  const PLINKO_MULTIPLIERS = {
    low: [5.6, 2.1, 1.2, 1.0, 0.7, 1.0, 1.2, 2.1, 5.6],
    medium: [13.0, 3.0, 1.4, 0.6, 0.4, 0.6, 1.4, 3.0, 13.0],
    high: [29.0, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29.0],
  };

  // Crash Rocket State & Logic
  const [crashState, setCrashState] = useState<'idle' | 'running' | 'cashed_out' | 'crashed'>('idle');
  const [crashMult, setCrashMult] = useState<number>(1.00);

  // Slot Machine State & Logic
  const [slotSpinning, setSlotSpinning] = useState(false);
  const [slotReels, setSlotReels] = useState<[string, string, string]>(['💎', '7️⃣', '👑']);
  const slotSymbols = ['💎', '7️⃣', '🔔', '🍋', '🍒', '👑', '🌟'];

  // Coin Flip State
  const [coinSide, setCoinSide] = useState<'head' | 'tail'>('head');
  const [coinFlipping, setCoinFlipping] = useState(false);
  const [coinVisual, setCoinVisual] = useState<'head' | 'tail'>('head');

  // Dice Game State
  const [diceChoice, setDiceChoice] = useState<'low' | 'high' | 'six'>('high');
  const [diceValue, setDiceValue] = useState<number>(6);
  const [diceRolling, setDiceRolling] = useState(false);

  // Cards Game State
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [cardRevealed, setCardRevealed] = useState<boolean>(false);
  const [cardsMultipliers, setCardsMultipliers] = useState<number[]>([1.5, 0, 2]);

  // Russian Roulette / Tactical Mines State (یاریی ڕوومانە / Mines 💣)
  const [mineCount, setMineCount] = useState<number>(3); // Number of grenades (1-24)
  const [minesGameActive, setMinesGameActive] = useState<boolean>(false);
  const [mineLocations, setMineLocations] = useState<Set<number>>(new Set());
  const [revealedTiles, setRevealedTiles] = useState<Set<number>>(new Set());
  const [minesGameEnded, setMinesGameEnded] = useState<boolean>(false);
  const [lastMinesStatus, setLastMinesStatus] = useState<'win' | 'loss' | null>(null);

  // Dynamic Multiplier Formula for Mines
  const calculateMinesMultiplier = (mines: number, gemsRevealed: number): number => {
    if (gemsRevealed <= 0) return 1.0;
    let mult = 0.98;
    for (let i = 0; i < gemsRevealed; i++) {
      mult *= (25 - i) / (25 - mines - i);
    }
    return Math.round(mult * 100) / 100;
  };

  // Start Mines Game
  const startMinesGame = () => {
    if (!validatePlay()) return;

    // Pick 'mineCount' random indexes out of 25
    const mines = new Set<number>();
    while (mines.size < mineCount) {
      mines.add(Math.floor(Math.random() * 25));
    }

    setMineLocations(mines);
    setRevealedTiles(new Set());
    setMinesGameActive(true);
    setMinesGameEnded(false);
    setLastMinesStatus(null);
    setGameResult(null);

    showToast(`یاری ڕوومانە دەستی پێکرد! (${mineCount} ڕوومانە شاردراونەتەوە 💣)`, 'info');
  };

  // Handle Tile Click in Mines
  const handleTileClick = (tileIdx: number) => {
    if (!minesGameActive || minesGameEnded || revealedTiles.has(tileIdx)) return;

    const newRevealed = new Set(revealedTiles);
    newRevealed.add(tileIdx);
    setRevealedTiles(newRevealed);

    if (mineLocations.has(tileIdx)) {
      // BOMB HIT 💥
      setMinesGameActive(false);
      setMinesGameEnded(true);
      setLastMinesStatus('loss');

      finalizeGameResult('یاریی ڕوومانە (Mines)', 0, betAmount);
      showToast('💥 ڕوومانەکە تەقییەوە! پارەکەت زەرەر بوو.', 'error');
    } else {
      // SAFE GEM 💎
      const gemsCount = newRevealed.size;
      const totalSafe = 25 - mineCount;
      const mult = calculateMinesMultiplier(mineCount, gemsCount);

      if (gemsCount >= totalSafe) {
        // ALL SAFE TILES REVEALED!
        setMinesGameActive(false);
        setMinesGameEnded(true);
        setLastMinesStatus('win');

        finalizeGameResult('یاریی ڕوومانە (Mines)', mult, betAmount);
        showToast(`🎉 پیرۆزە! هەموو سندوقە سەلامەتەکانت کردەوە! (+${Math.floor(betAmount * mult - betAmount).toLocaleString()} IQD)`, 'success');
      }
    }
  };

  // Cash Out Mines
  const cashOutMines = () => {
    if (!minesGameActive || revealedTiles.size === 0 || minesGameEnded) return;

    const gemsCount = revealedTiles.size;
    const mult = calculateMinesMultiplier(mineCount, gemsCount);

    setMinesGameActive(false);
    setMinesGameEnded(true);
    setLastMinesStatus('win');

    finalizeGameResult('یاریی ڕوومانە (Mines)', mult, betAmount);
    showToast(`💰 وەرگرتنەوەی قازانج: +${Math.floor(betAmount * mult - betAmount).toLocaleString()} IQD (${mult.toFixed(2)}x)`, 'success');
  };

  const presetBets = [500, 1000, 2500, 5000, 10000, 25000, 50000];

  const handleBetChange = (amount: number) => {
    setBetAmount(amount);
    setCustomBetInput(amount.toString());
  };

  const handleCustomBetChange = (val: string) => {
    setCustomBetInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num)) {
      setBetAmount(num);
    }
  };

  // Validate balance before playing
  const validatePlay = (): boolean => {
    if (betAmount < 500) {
      showToast('کەمترین بڕی پارە بۆ یاریکردن ٥٠٠ IQD ـە!', 'error');
      return false;
    }
    if (user.balance < betAmount) {
      showToast('باڵانسی ئەکاونتەکەت بەس نییە! تکایە لە ڕێگەی FIB پارە داخل بکە.', 'error');
      if (onRequestDeposit) onRequestDeposit();
      return false;
    }
    return true;
  };

  // Helper to apply win/loss and update user state
  const finalizeGameResult = (
    gameTitle: string,
    multiplier: number,
    bet: number
  ) => {
    const winAmount = Math.floor(bet * multiplier);
    const profit = winAmount - bet;
    const isWin = profit > 0;

    if (isWin) {
      setConsecutiveWins(prev => prev + 1);
    } else {
      setConsecutiveWins(0);
    }

    const newBalance = user.balance - bet + winAmount;

    const updatedUser: User = {
      ...user,
      balance: Math.max(0, newBalance)
    };

    if (onUpdateUser && userKey) {
      onUpdateUser(userKey, updatedUser);
    }

    const detailText = isWin
      ? `گرەو: ${bet.toLocaleString()} IQD | قازانج: +${profit.toLocaleString()} IQD (ضڕب ${multiplier}x)`
      : profit === 0
      ? `گرەو: ${bet.toLocaleString()} IQD | گەڕانەوەی پارەکەت (1x)`
      : `گرەو: ${bet.toLocaleString()} IQD | زەرەر: -${Math.abs(profit).toLocaleString()} IQD`;

    if (userKey) {
      addActivityLog(userKey, {
        type: 'approval',
        title: `یاری ${gameTitle}: ${isWin ? 'قازانج ✅' : profit === 0 ? 'یەکسان ⚖️' : 'زەرەر ❌'}`,
        detail: detailText
      });
    }

    setGameResult({
      gameName: gameTitle,
      multiplier,
      winAmount,
      isWin,
      profit
    });

    if (isWin) {
      showToast(`پیرۆزە! +${profit.toLocaleString()} IQD قازانجم کرد (${multiplier}x)`, 'success');
    } else if (profit === 0) {
      showToast(`پارەکەت گەڕایەوە (${bet.toLocaleString()} IQD)`, 'info');
    } else {
      const lossAmount = Math.abs(profit);
      if (onRecordGameLoss) {
        onRecordGameLoss(lossAmount);
      } else {
        fetch('/api/admin/vault/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: lossAmount })
        }).catch(err => console.error('Vault add error:', err));
      }
      showToast(`بەداخەوە! -${lossAmount.toLocaleString()} IQD زەرەرت کرد`, 'error');
    }
  };

  // 1. WHEEL SPIN LOGIC
  const playWheel = () => {
    if (!validatePlay()) return;
    setIsSpinning(true);
    setGameResult(null);

    const isFirstSpin = wheelSpinsCount === 0;
    setWheelSpinsCount(prev => prev + 1);

    const segments = [
      { mult: 0, label: '0x', color: '#ef4444', text: '0x ❌' },     // Segment 0
      { mult: 0.5, label: '0.5x', color: '#f59e0b', text: '0.5x' }, // Segment 1
      { mult: 1.5, label: '1.5x', color: '#06b6d4', text: '1.5x' }, // Segment 2
      { mult: 2, label: '2x', color: '#10b981', text: '2x 💰' },   // Segment 3
      { mult: 0, label: '0x', color: '#dc2626', text: '0x ❌' },     // Segment 4
      { mult: 3, label: '3x', color: '#8b5cf6', text: '3x 💎' },   // Segment 5
      { mult: 1, label: '1x', color: '#3b82f6', text: '1x ⚖️' },   // Segment 6
      { mult: 5, label: '5x', color: '#ec4899', text: '5x 🚀' }    // Segment 7
    ];

    let randomIndex: number;
    const rand = Math.random();

    // 25% Profit Win Rate (سەدا ٢٥ قازانج)
    if (rand < 0.25) {
      // 25% chance of profit win (1.5x, 2x, 3x, 5x)
      const profitSegments = [2, 3, 5, 7];
      randomIndex = profitSegments[Math.floor(Math.random() * profitSegments.length)];
    } else if (rand < 0.45) {
      // 20% chance of 1x (Money back / Break even)
      randomIndex = 6; // 1x
    } else {
      // 55% Loss / Partial (0x, 0.5x)
      const lossSegments = [0, 1, 4];
      randomIndex = lossSegments[Math.floor(Math.random() * lossSegments.length)];
    }

    const chosenSegment = segments[randomIndex];

    // Angle calculation to bring randomIndex center to 12 o'clock (270deg)
    const sliceCenterAngle = randomIndex * 45 + 22.5; // deg from 3 o'clock
    const targetDeg = ((270 - sliceCenterAngle) % 360 + 360) % 360;

    const currentMod = wheelRotation % 360;
    let extra = targetDeg - currentMod;
    if (extra < 0) extra += 360;

    // 5 full rotations + extra offset
    const nextRotation = wheelRotation + 360 * 5 + extra;
    setWheelRotation(nextRotation);

    setTimeout(() => {
      setIsSpinning(false);
      finalizeGameResult('چرخی بەخت', chosenSegment.mult, betAmount);
    }, 3500);
  };

  // 2. COIN FLIP LOGIC (شێر و خەت)
  const playCoinFlip = () => {
    if (!validatePlay()) return;
    setCoinFlipping(true);
    setGameResult(null);

    setTimeout(() => {
      const rand = Math.random();
      let isWin = false;
      let mult = 0;

      // 10% Profit Win (2x) / 50% Complete Loss (0x) / 40% Refund (1x)
      if (rand < 0.10) {
        isWin = true;
        mult = 2;
      } else if (rand < 0.60) {
        isWin = false;
        mult = 0;
      } else {
        isWin = false;
        mult = 1;
      }

      const outcome: 'head' | 'tail' = isWin ? coinSide : (coinSide === 'head' ? 'tail' : 'head');
      setCoinVisual(outcome);
      setCoinFlipping(false);

      finalizeGameResult('شێر و خەت', mult, betAmount);
    }, 1500);
  };

  // 3. DICE ROLL LOGIC (زار و شانس)
  const playDice = () => {
    if (!validatePlay()) return;
    setDiceRolling(true);
    setGameResult(null);

    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
    }, 80);

    setTimeout(() => {
      clearInterval(interval);
      let finalValue = Math.floor(Math.random() * 6) + 1;
      const rand = Math.random();
      let mult = 0;

      // 10% Profit Win / 50% Complete Loss (0x) / 40% Return (1x)
      if (rand < 0.10) {
        mult = diceChoice === 'six' ? 5 : 1.8;
        if (diceChoice === 'high') finalValue = Math.floor(Math.random() * 3) + 4;
        else if (diceChoice === 'low') finalValue = Math.floor(Math.random() * 3) + 1;
        else finalValue = 6;
      } else if (rand < 0.60) {
        mult = 0;
        if (diceChoice === 'high') finalValue = Math.floor(Math.random() * 3) + 1;
        else if (diceChoice === 'low') finalValue = Math.floor(Math.random() * 3) + 4;
        else finalValue = Math.floor(Math.random() * 5) + 1;
      } else {
        mult = 1;
        finalValue = 3;
      }

      setDiceValue(finalValue);
      setDiceRolling(false);

      finalizeGameResult('زار و شانس', mult, betAmount);
    }, 1600);
  };

  // 4. MYSTERY CARDS LOGIC (کارتی شانس)
  const playCardPick = (cardIndex: number) => {
    if (cardRevealed) {
      setSelectedCard(null);
      setCardRevealed(false);
      return;
    }

    if (!validatePlay()) return;

    setSelectedCard(cardIndex);
    setCardRevealed(true);

    const rand = Math.random();
    let pickedMult = 0;

    // 10% Profit Win / 50% Complete Loss (0x) / 40% Return (1x)
    if (rand < 0.10) {
      const winPool = [1.5, 2, 3, 5];
      pickedMult = winPool[Math.floor(Math.random() * winPool.length)];
    } else if (rand < 0.60) {
      pickedMult = 0;
    } else {
      pickedMult = 1;
    }

    const other1 = 0.5;
    const other2 = 2;

    const finalCards = [other1, other2];
    finalCards.splice(cardIndex, 0, pickedMult);
    setCardsMultipliers(finalCards);

    finalizeGameResult('کارتی بەخت', pickedMult, betAmount);
  };

  // 5. PLINKO GAME LOGIC (تۆپی بەخت - CASINO STYLE)
  const playPlinko = () => {
    if (!validatePlay()) return;
    setPlinkoDropping(true);
    setPlinkoSlot(null);
    setGameResult(null);

    // Generate path through 8 rows (producing 9 bottom slots: 0 to 8)
    let currOffset = 0;
    const path: number[] = [0]; // Row 0 offset
    for (let r = 1; r <= 8; r++) {
      currOffset += Math.random() < 0.5 ? -0.5 : 0.5;
      path.push(currOffset);
    }

    const finalOffset = path[path.length - 1]; // ranges from -4 to +4
    const rawIdx = Math.round(finalOffset + 4);
    const finalSlot = Math.max(0, Math.min(8, rawIdx));

    setPlinkoBallPath(path);
    setPlinkoCurrentStep(0);

    let step = 0;
    const interval = setInterval(() => {
      step++;
      setPlinkoCurrentStep(step);

      if (step >= path.length) {
        clearInterval(interval);
        setPlinkoSlot(finalSlot);
        setPlinkoDropping(false);

        const currentMults = PLINKO_MULTIPLIERS[plinkoRisk];
        const mult = currentMults[finalSlot];

        setPlinkoHistory((prev) => [
          { id: Math.random().toString(), mult, risk: plinkoRisk },
          ...prev.slice(0, 7),
        ]);

        finalizeGameResult('تۆپی بەخت (Plinko)', mult, betAmount);
      }
    }, 110);
  };

  // 7. CRASH ROCKET LOGIC (ڕاکێتی خێرا)
  const startCrashGame = () => {
    if (!validatePlay()) return;

    setGameResult(null);
    setCrashState('running');
    setCrashMult(1.00);

    const rand = Math.random();
    let target = 1.20;
    if (rand < 0.10) {
      target = 2.0 + Math.random() * 6.0;
    } else if (rand < 0.50) {
      target = 1.05 + Math.random() * 0.40;
    } else {
      target = 1.40 + Math.random() * 0.50;
    }

    let current = 1.00;
    const timer = setInterval(() => {
      current += 0.04;
      const rounded = Math.round(current * 100) / 100;
      setCrashMult(rounded);

      if (current >= target) {
        clearInterval(timer);
        setCrashState('crashed');
        finalizeGameResult('ڕاکێتی خێرا (Crash)', 0, betAmount);
        showToast('💥 ڕاکێتەکە تەقییەوە! پارەکەت زەرەر بوو.', 'error');
      }
    }, 90);
  };

  const cashOutCrash = () => {
    if (crashState !== 'running') return;
    setCrashState('cashed_out');
    const finalMult = crashMult;
    finalizeGameResult('ڕاکێتی خێرا (Crash)', finalMult, betAmount);
    showToast(`💰 وەرگرتنەوەی قازانج: +${Math.floor(betAmount * finalMult - betAmount).toLocaleString()} IQD (${finalMult.toFixed(2)}x)`, 'success');
  };

  // 8. SLOT MACHINE LOGIC (سڵۆت ماچین)
  const spinSlot = () => {
    if (!validatePlay()) return;
    setSlotSpinning(true);
    setGameResult(null);

    const interval = setInterval(() => {
      setSlotReels([
        slotSymbols[Math.floor(Math.random() * slotSymbols.length)],
        slotSymbols[Math.floor(Math.random() * slotSymbols.length)],
        slotSymbols[Math.floor(Math.random() * slotSymbols.length)]
      ]);
    }, 80);

    setTimeout(() => {
      clearInterval(interval);
      setSlotSpinning(false);

      const rand = Math.random();
      let finalReels: [string, string, string] = ['💎', '🍋', '7️⃣'];
      let mult = 0;

      if (rand < 0.10) {
        const sym = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        finalReels = [sym, sym, sym];
        mult = 25.0;
      } else if (rand < 0.50) {
        const sym = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        let other = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        while (other === sym) other = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        finalReels = [sym, sym, other];
        mult = 1.5;
      } else {
        finalReels = ['💎', '🍋', '7️⃣'];
        mult = 0;
      }

      setSlotReels(finalReels);
      finalizeGameResult('سڵۆت ماچین (Slot)', mult, betAmount);
    }, 1600);
  };

  return (
    <div id="games-section" className="bg-[#121215] border border-amber-500/30 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-6 text-right relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#27272a] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-amber-500/20 to-rose-500/20 border border-amber-500/40 rounded-2xl text-amber-400 shadow-inner">
            <Gamepad2 className="w-7 h-7 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-black text-zinc-100 tracking-wide">
                بەشی یارییەکانی بەخت و قازانج (Games Hub)
              </h2>
              <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-zinc-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
                <Flame className="w-3 h-3 text-zinc-950 fill-zinc-950" />
                <span>کەمترین بڕ: ٥٠٠ IQD</span>
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              یاری بکە و باڵانسەکەت بەدەستبهێنە (قازانج و زەرەر ڕاستەوخۆ کار لە باڵانست دەکات)
            </p>
          </div>
        </div>

        {onRequestDeposit && (
          <button
            onClick={onRequestDeposit}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl border border-emerald-400/40 transition-all flex items-center gap-1.5 shrink-0 shadow cursor-pointer self-start sm:self-auto"
          >
            <Wallet className="w-4 h-4 text-emerald-200" />
            <span>داخلکردنی پارە (FIB)</span>
          </button>
        )}
      </div>

      {/* BET SELECTION CONTROLLER */}
      <div className="bg-[#09090b] border border-[#27272a] p-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-zinc-300 flex items-center gap-1.5">
            <CircleDollarSign className="w-4 h-4 text-amber-400" />
            <span>دیاریکردنی بڕی گرەو (کەمترین بڕ ٥٠٠ IQD):</span>
          </span>
          <span className="text-amber-400 font-mono text-sm">
            {betAmount.toLocaleString()} IQD
          </span>
        </div>

        {/* Preset Buttons */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {presetBets.map((amt) => (
            <button
              key={amt}
              onClick={() => handleBetChange(amt)}
              className={`py-2 px-2.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                betAmount === amt
                  ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow-md scale-105'
                  : 'bg-[#121215] text-zinc-300 border-[#27272a] hover:border-amber-500/50'
              }`}
            >
              {amt.toLocaleString()} IQD
            </button>
          ))}
        </div>

        {/* Custom Bet Input */}
        <div className="flex items-center gap-2 pt-1">
          <span className="text-xs text-zinc-400 whitespace-nowrap">بڕی دڵخواز:</span>
          <div className="relative flex-1">
            <input
              type="number"
              min="1000"
              step="500"
              value={customBetInput}
              onChange={(e) => handleCustomBetChange(e.target.value)}
              placeholder="1000"
              className="w-full bg-[#121215] border border-[#27272a] text-amber-400 font-mono font-bold px-3 py-1.5 rounded-lg text-xs outline-none focus:border-amber-500 text-left"
            />
            <span className="absolute left-2 top-1.5 text-[11px] text-zinc-500 font-mono"></span>
          </div>
        </div>
      </div>

      {/* GAME TABS SELECTOR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-11 gap-1.5 bg-[#09090b] p-1.5 rounded-xl border border-[#27272a] text-xs font-bold">
        <button
          onClick={() => setActiveGame('trading')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer col-span-2 sm:col-span-1 ${
            activeGame === 'trading'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-zinc-950 font-black shadow border border-amber-300 scale-105'
              : 'text-amber-400 hover:text-amber-200 bg-amber-500/10 border border-amber-500/20'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>ترەیدینگی زێڕ 📈</span>
        </button>

        <button
          onClick={() => setActiveGame('konkan')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'konkan'
              ? 'bg-gradient-to-r from-emerald-500 to-amber-500 text-zinc-950 font-black shadow border border-amber-300 scale-105'
              : 'text-emerald-400 hover:text-emerald-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>کۆنکان ♠️</span>
        </button>

        <button
          onClick={() => setActiveGame('dominoes')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'dominoes'
              ? 'bg-gradient-to-r from-indigo-500 to-amber-500 text-zinc-950 font-black shadow border border-amber-300 scale-105'
              : 'text-indigo-400 hover:text-indigo-200'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>دۆمینە 🀄</span>
        </button>

        <button
          onClick={() => setActiveGame('wheel')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'wheel'
              ? 'bg-amber-500 text-zinc-950 font-bold shadow'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>چرخی بەخت</span>
        </button>

        <button
          onClick={() => setActiveGame('coin')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'coin'
              ? 'bg-amber-500 text-zinc-950 font-bold shadow'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <CircleDollarSign className="w-3.5 h-3.5" />
          <span>شێر و خەت</span>
        </button>

        <button
          onClick={() => setActiveGame('dice')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'dice'
              ? 'bg-amber-500 text-zinc-950 font-bold shadow'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Dices className="w-3.5 h-3.5" />
          <span>زار و شانس</span>
        </button>

        <button
          onClick={() => setActiveGame('card')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'card'
              ? 'bg-amber-500 text-zinc-950 font-bold shadow'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>کارتی شانس</span>
        </button>

        <button
          onClick={() => setActiveGame('roulette')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'roulette'
              ? 'bg-rose-500 text-white font-bold shadow border border-rose-300'
              : 'text-rose-400 hover:text-rose-200'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>ڕوومانە 💣</span>
        </button>

        <button
          onClick={() => setActiveGame('plinko')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'plinko'
              ? 'bg-indigo-600 text-white font-bold shadow border border-indigo-400'
              : 'text-indigo-400 hover:text-indigo-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>تۆپی بەخت 🔴</span>
        </button>

        <button
          onClick={() => setActiveGame('crash')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'crash'
              ? 'bg-emerald-600 text-white font-bold shadow border border-emerald-400'
              : 'text-emerald-400 hover:text-emerald-200'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>ڕاکێت 🚀</span>
        </button>

        <button
          onClick={() => setActiveGame('slot')}
          className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeGame === 'slot'
              ? 'bg-amber-400 text-zinc-950 font-bold shadow border border-amber-300'
              : 'text-amber-300 hover:text-amber-100'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>سڵۆت 🎰</span>
        </button>
      </div>

      {/* GAME DISPLAY PANELS */}
      <div className="bg-[#09090b] border border-[#27272a] rounded-2xl p-1 sm:p-3 min-h-[340px] flex flex-col items-center justify-center relative w-full">
        {/* GOLD TRADING GAME (XAU/USD) */}
        {activeGame === 'trading' && (
          <div className="w-full">
            <GoldTradingGame
              user={user}
              userKey={userKey}
              betAmount={betAmount}
              onBetChange={handleBetChange}
              onFinalizeResult={(title, mult, bet) => finalizeGameResult(title, mult, bet)}
              showToast={showToast}
              onRequestAuth={onRequestAuth}
            />
          </div>
        )}

        {/* KONKAN 4-PLAYER CARD GAME */}
        {activeGame === 'konkan' && (
          <div className="w-full">
            <KonkanGame
              user={user}
              userKey={userKey}
              betAmount={betAmount}
              onBetChange={handleBetChange}
              onFinalizeResult={(title, mult, bet) => finalizeGameResult(title, mult, bet)}
              showToast={showToast}
              onRequestAuth={onRequestAuth}
            />
          </div>
        )}

        {/* DOMINOES GAME */}
        {activeGame === 'dominoes' && (
          <div className="w-full">
            <DominoesGame
              user={user}
              userKey={userKey}
              betAmount={betAmount}
              onBetChange={handleBetChange}
              onFinalizeResult={(title, mult, bet) => finalizeGameResult(title, mult, bet)}
              showToast={showToast}
              onRequestAuth={onRequestAuth}
            />
          </div>
        )}
        {/* GAME 1: WHEEL OF FORTUNE */}
        {activeGame === 'wheel' && (
          <div className="w-full flex flex-col items-center space-y-6">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center p-2">
              {/* Pointer Arrow */}
              <div className="absolute -top-4 z-20 text-rose-500 font-black text-3xl drop-shadow-[0_4px_10px_rgba(244,63,94,0.8)] animate-bounce pointer-events-none">
                ▼
              </div>

              {/* Wheel Graphic */}
              <div
                className="w-full h-full rounded-full border-4 border-amber-400 shadow-2xl relative overflow-hidden transition-transform duration-[3500ms] cubic-bezier(0.15, 0.9, 0.25, 1) bg-[#121215]"
                style={{
                  transform: `rotate(${wheelRotation}deg)`
                }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {[
                    { mult: '0x ❌', bg: '#ef4444' },
                    { mult: '0.5x', bg: '#d97706' },
                    { mult: '1.5x', bg: '#0891b2' },
                    { mult: '2x 💰', bg: '#059669' },
                    { mult: '0x ❌', bg: '#b91c1c' },
                    { mult: '3x 💎', bg: '#7c3aed' },
                    { mult: '1x ⚖️', bg: '#2563eb' },
                    { mult: '5x 🚀', bg: '#db2777' }
                  ].map((s, idx) => {
                    const a1 = (idx * 45 * Math.PI) / 180;
                    const a2 = ((idx + 1) * 45 * Math.PI) / 180;
                    const x1 = 100 + 98 * Math.cos(a1);
                    const y1 = 100 + 98 * Math.sin(a1);
                    const x2 = 100 + 98 * Math.cos(a2);
                    const y2 = 100 + 98 * Math.sin(a2);

                    const midAngle = idx * 45 + 22.5;
                    const midRad = (midAngle * Math.PI) / 180;
                    const tx = 100 + 64 * Math.cos(midRad);
                    const ty = 100 + 64 * Math.sin(midRad);

                    return (
                      <g key={idx}>
                        <path
                          d={`M 100 100 L ${x1} ${y1} A 98 98 0 0 1 ${x2} ${y2} Z`}
                          fill={s.bg}
                          stroke="#09090b"
                          strokeWidth="2"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill="#ffffff"
                          fontSize="9.5"
                          fontWeight="bold"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                        >
                          {s.mult}
                        </text>
                      </g>
                    );
                  })}
                  {/* Center hub */}
                  <circle cx="100" cy="100" r="28" fill="#121215" stroke="#fbbf24" strokeWidth="3" />
                  <text x="100" y="95" fill="#fbbf24" fontSize="10" fontWeight="bold" textAnchor="middle">💰</text>
                  <text x="100" y="108" fill="#a1a1aa" fontSize="8" fontWeight="bold" textAnchor="middle">SPIN</text>
                </svg>
              </div>
            </div>

            <button
              onClick={playWheel}
              disabled={isSpinning}
              className={`w-full max-w-sm py-3.5 px-6 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl transition-all cursor-pointer ${
                isSpinning
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 hover:opacity-95 text-zinc-950 border-2 border-amber-300 shadow-amber-950/50'
              }`}
            >
              <RefreshCw className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'خولانەوەی چەرخ...' : `سوڕاندنەوەی چەرخ (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 2: COIN FLIP (شێر و خەت) */}
        {activeGame === 'coin' && (
          <div className="w-full flex flex-col items-center space-y-6">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-zinc-200">دەستنیشانی لایەنی دراوەکە بکە:</h3>
              <p className="text-xs text-zinc-400">شێر (Head) / خەت (Tail) - کاتێک ڕاست دەربچێت 2x وەردەگریت!</p>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setCoinSide('head')}
                className={`py-3 px-6 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer border ${
                  coinSide === 'head'
                    ? 'bg-amber-500 text-zinc-950 border-amber-300 shadow-lg scale-105'
                    : 'bg-[#121215] text-zinc-300 border-[#27272a]'
                }`}
              >
                <span className="text-lg">🦁</span>
                <span>شێر (Head)</span>
              </button>

              <button
                onClick={() => setCoinSide('tail')}
                className={`py-3 px-6 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer border ${
                  coinSide === 'tail'
                    ? 'bg-amber-500 text-zinc-950 border-amber-300 shadow-lg scale-105'
                    : 'bg-[#121215] text-zinc-300 border-[#27272a]'
                }`}
              >
                <span className="text-lg">🪙</span>
                <span>خەت (Tail)</span>
              </button>
            </div>

            <div className={`w-28 h-28 rounded-full border-4 border-amber-400 bg-gradient-to-tr from-amber-600 to-yellow-300 flex items-center justify-center text-zinc-950 font-black text-2xl shadow-2xl transition-all duration-500 ${
              coinFlipping ? 'animate-spin scale-110' : ''
            }`}>
              {coinVisual === 'head' ? '🦁 شێر' : '🪙 خەت'}
            </div>

            <button
              onClick={playCoinFlip}
              disabled={coinFlipping}
              className={`w-full max-w-sm py-3.5 px-6 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl transition-all cursor-pointer ${
                coinFlipping
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:opacity-95 text-zinc-950 border-2 border-amber-300 shadow-amber-950/50'
              }`}
            >
              <CircleDollarSign className={`w-5 h-5 ${coinFlipping ? 'animate-spin' : ''}`} />
              <span>{coinFlipping ? 'فڕێدانی دراو...' : `هەڵدانی دراو (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 3: DICE ROLL (زار و شانس) */}
        {activeGame === 'dice' && (
          <div className="w-full flex flex-col items-center space-y-6">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-zinc-200">پێشبینی ژمارەی زار بکە:</h3>
              <p className="text-xs text-zinc-400">کەم (١-٣) یان بەرز (٤-٦) یان ژمارە ٦ بە ڕاستەوخۆ (5x)</p>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full max-w-md">
              <button
                onClick={() => setDiceChoice('low')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'low'
                    ? 'bg-amber-500 text-zinc-950 border-amber-300 shadow'
                    : 'bg-[#121215] text-zinc-300 border-[#27272a]'
                }`}
              >
                <span>کەم (١, ٢, ٣)</span>
                <span className="text-[10px] opacity-80">1.8x</span>
              </button>

              <button
                onClick={() => setDiceChoice('high')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'high'
                    ? 'bg-amber-500 text-zinc-950 border-amber-300 shadow'
                    : 'bg-[#121215] text-zinc-300 border-[#27272a]'
                }`}
              >
                <span>بەرز (٤, ٥, ٦)</span>
                <span className="text-[10px] opacity-80">1.8x</span>
              </button>

              <button
                onClick={() => setDiceChoice('six')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'six'
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-300 shadow'
                    : 'bg-[#121215] text-zinc-300 border-[#27272a]'
                }`}
              >
                <span>تەنها ژمارە ٦ 🎯</span>
                <span className="text-[10px] opacity-90 font-mono font-black">5.0x</span>
              </button>
            </div>

            <div className={`w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border-4 border-amber-200 shadow-2xl flex items-center justify-center text-zinc-950 font-black text-4xl font-mono ${
              diceRolling ? 'animate-bounce scale-110' : ''
            }`}>
              {diceValue}
            </div>

            <button
              onClick={playDice}
              disabled={diceRolling}
              className={`w-full max-w-sm py-3.5 px-6 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl transition-all cursor-pointer ${
                diceRolling
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:opacity-95 text-zinc-950 border-2 border-amber-300 shadow-amber-950/50'
              }`}
            >
              <Dices className={`w-5 h-5 ${diceRolling ? 'animate-spin' : ''}`} />
              <span>{diceRolling ? 'خولانەوەی زار...' : `فڕێدانی زار (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 4: MYSTERY CARDS (کارتی شانس) */}
        {activeGame === 'card' && (
          <div className="w-full flex flex-col items-center space-y-6">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-zinc-200">کارتێک هەڵبژێرە بۆ ئاشکراکردنی قازانج:</h3>
              <p className="text-xs text-zinc-400">کارتەکان جاکپۆتی تا 5x لەخۆدەگرن!</p>
            </div>

            <div className="grid grid-cols-3 gap-3 w-full max-w-md">
              {[0, 1, 2].map((idx) => {
                const isThisSelected = selectedCard === idx;
                const multValue = cardsMultipliers[idx];

                return (
                  <button
                    key={idx}
                    onClick={() => playCardPick(idx)}
                    className={`h-36 rounded-xl border-2 font-bold flex flex-col items-center justify-center transition-all cursor-pointer p-2 shadow-lg ${
                      cardRevealed
                        ? isThisSelected
                          ? multValue > 1
                            ? 'bg-emerald-950 border-emerald-400 text-emerald-400 scale-105'
                            : 'bg-rose-950 border-rose-500 text-rose-400'
                          : 'bg-[#121215] border-[#27272a] text-zinc-500 opacity-60'
                        : 'bg-gradient-to-b from-indigo-900 to-slate-900 border-indigo-500 hover:border-amber-400 text-amber-400 hover:scale-105'
                    }`}
                  >
                    {cardRevealed ? (
                      <div className="text-center space-y-1">
                        <span className="text-xl font-mono font-black">{multValue}x</span>
                        <span className="text-[10px] block font-mono">
                          {multValue > 1 ? 'قازانج ✅' : multValue === 1 ? 'یەکسان' : 'زەرەر ❌'}
                        </span>
                      </div>
                    ) : (
                      <div className="text-center space-y-2">
                        <Award className="w-8 h-8 text-amber-400 mx-auto" />
                        <span className="text-xs text-zinc-300 block font-mono">کارت #{idx + 1}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {cardRevealed && (
              <button
                onClick={() => {
                  setSelectedCard(null);
                  setCardRevealed(false);
                }}
                className="py-2.5 px-6 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs rounded-xl transition-all shadow cursor-pointer"
              >
                دوبارە یاریکردنەوە
              </button>
            )}
          </div>
        )}

        {/* GAME 5: TACTICAL MINES / GRENADES (یاریی ڕوومانەی تاکتیکی 💣) */}
        {activeGame === 'roulette' && (
          <div className="w-full flex flex-col items-center space-y-5">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-zinc-100 flex items-center justify-center gap-2">
                <Crosshair className="w-5 h-5 text-rose-500 animate-pulse" />
                <span className="text-base font-black text-rose-400">یاریی ڕوومانەی تاکتیکی (Mines 💣):</span>
              </h3>
              <p className="text-xs text-zinc-300 max-w-lg mx-auto leading-relaxed">
                ژمارەی ڕوومانە شاردراوەکان دیاریبکە. هەر سندوقێکی بەتاڵ 💎 قازانجەکەت زیاد دەکات، و دەتوانیت لە هەر کاتێکدا بیت قازانجەکەت وەربگریتەوە (Cash Out)!
              </p>
            </div>

            {/* MINE COUNT SELECTOR PANEL */}
            {!minesGameActive && (
              <div className="w-full max-w-xl bg-[#09090b] border border-[#27272a] rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-zinc-300 flex items-center gap-1.5">
                    <span className="text-rose-400 text-sm">💣</span>
                    <span>دیاریکردنی ژمارەی ڕوومانەکان (Mines Count):</span>
                  </span>
                  <span className="text-rose-400 font-mono text-sm font-black bg-rose-950/60 border border-rose-800/60 px-2.5 py-0.5 rounded-lg">
                    {mineCount} ڕوومانە / 25
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {[1, 2, 3, 5, 10, 15, 20].map((num) => (
                    <button
                      key={num}
                      onClick={() => setMineCount(num)}
                      className={`py-1.5 px-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
                        mineCount === num
                          ? 'bg-rose-600 text-white border-rose-400 shadow-lg scale-105'
                          : 'bg-[#121215] text-zinc-300 border-[#27272a] hover:border-rose-500/50'
                      }`}
                    >
                      {num} 💣
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* LIVE GAME STATS DASHBOARD */}
            {minesGameActive && (
              <div className="w-full max-w-xl grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono">
                <div className="bg-[#09090b] border border-rose-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">ڕوومانەکان 💣</span>
                  <span className="text-rose-400 font-bold">{mineCount} / 25</span>
                </div>
                <div className="bg-[#09090b] border border-emerald-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">سندوقی بەتاڵ 💎</span>
                  <span className="text-emerald-400 font-bold">{revealedTiles.size} / {25 - mineCount}</span>
                </div>
                <div className="bg-[#09090b] border border-amber-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">ضڕبی ئێستا</span>
                  <span className="text-amber-400 font-bold">{calculateMinesMultiplier(mineCount, revealedTiles.size).toFixed(2)}x</span>
                </div>
                <div className="bg-[#09090b] border border-indigo-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">قازانجی ڕاستەوخۆ</span>
                  <span className="text-indigo-300 font-bold">
                    +{(Math.floor(betAmount * calculateMinesMultiplier(mineCount, revealedTiles.size)) - betAmount).toLocaleString()} IQD
                  </span>
                </div>
              </div>
            )}

            {/* 5x5 MINES TACTICAL GRID (25 TILES) */}
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5 w-full max-w-md bg-[#09090b] p-3 rounded-2xl border border-[#27272a] shadow-2xl">
              {Array.from({ length: 25 }).map((_, idx) => {
                const isRevealed = revealedTiles.has(idx);
                const isMine = mineLocations.has(idx);

                let tileStyle = 'bg-[#18181b] border-[#27272a] hover:border-rose-500/80 hover:bg-[#202025] cursor-pointer hover:scale-105 active:scale-95 text-zinc-400';

                if (isRevealed) {
                  if (isMine) {
                    tileStyle = 'bg-rose-600 border-rose-300 text-white scale-110 shadow-rose-900/80 shadow-2xl animate-bounce';
                  } else {
                    tileStyle = 'bg-emerald-950/90 border-emerald-400 text-emerald-300 shadow-emerald-900/60 shadow-lg scale-100 ring-2 ring-emerald-500/40';
                  }
                } else if (minesGameEnded) {
                  if (isMine) {
                    tileStyle = 'bg-rose-950/40 border-rose-900/60 text-rose-400 opacity-80';
                  } else {
                    tileStyle = 'bg-[#09090b] border-[#18181b] text-zinc-600 opacity-40';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleTileClick(idx)}
                    disabled={!minesGameActive || minesGameEnded || isRevealed}
                    className={`h-14 sm:h-16 rounded-xl border-2 flex flex-col items-center justify-center font-bold transition-all p-1 shadow-md relative overflow-hidden select-none ${tileStyle}`}
                  >
                    {isRevealed ? (
                      isMine ? (
                        <div className="text-center">
                          <span className="text-lg sm:text-2xl block animate-pulse">💥</span>
                          <span className="text-[8px] font-mono font-bold block">ڕوومانە</span>
                        </div>
                      ) : (
                        <div className="text-center">
                          <span className="text-lg sm:text-2xl block">💎</span>
                          <span className="text-[8px] font-mono text-emerald-300 font-bold block">ئەڵماس</span>
                        </div>
                      )
                    ) : minesGameEnded ? (
                      isMine ? (
                        <span className="text-base sm:text-xl opacity-80">💣</span>
                      ) : (
                        <span className="text-base sm:text-xl opacity-30">💎</span>
                      )
                    ) : (
                      <span className="text-xs sm:text-sm font-mono text-zinc-500">
                        #{idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ACTION BUTTONS (START GAME OR CASH OUT) */}
            <div className="w-full max-w-sm space-y-2">
              {!minesGameActive ? (
                <button
                  onClick={startMinesGame}
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 hover:opacity-95 text-white border-2 border-rose-400 shadow-rose-950/80 active:scale-95"
                >
                  <Crosshair className="w-5 h-5" />
                  <span>دەستپێکردنی یاری ({betAmount.toLocaleString()} IQD)</span>
                </button>
              ) : (
                <button
                  onClick={cashOutMines}
                  disabled={revealedTiles.size === 0}
                  className={`w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex flex-col items-center justify-center gap-0.5 shadow-2xl transition-all cursor-pointer ${
                    revealedTiles.size === 0
                      ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:opacity-95 text-white border-2 border-emerald-300 shadow-emerald-950/90 active:scale-95 animate-pulse'
                  }`}
                >
                  <span className="flex items-center gap-2 text-base">
                    <span>💰</span>
                    <span>وەرگرتنەوەی قازانج (Cash Out)</span>
                  </span>
                  <span className="text-xs font-mono font-normal opacity-90">
                    +{Math.max(0, Math.floor(betAmount * calculateMinesMultiplier(mineCount, revealedTiles.size)) - betAmount).toLocaleString()} IQD ({calculateMinesMultiplier(mineCount, revealedTiles.size).toFixed(2)}x)
                  </span>
                </button>
              )}

              <p className="text-[11px] text-zinc-400 text-center font-mono">
                💡 تێبینی: هه‌تاوەکو ژمارەی ڕوومانەکان زیاتر بێت، ڕێژەی ضڕب (Multiplier) ی کەرەستەکان بەرزتر دەبێتەوە!
              </p>
            </div>
          </div>
        )}

        {/* 6. PLINKO GAME PANEL (تۆپی بەخت - CASINO STYLE STAKE / BC.GAME) */}
        {activeGame === 'plinko' && (
          <div className="flex flex-col items-center justify-center space-y-5 py-2">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Flame className="w-5 h-5 text-indigo-400 animate-pulse" />
                <span className="text-base font-black text-indigo-300">یاریی تۆپی بەخت (Plinko Casino):</span>
              </h3>
              <p className="text-xs text-zinc-300 max-w-md mx-auto">
                ئاستی مەترسی دیاریبکە و تۆپەکە فڕێبدە! تۆپەکە لە نێوان بزوانەکان دەکەوێتە خوارەوە بۆ سەر ڕێژەی قازانجەکەت.
              </p>
            </div>

            {/* RISK LEVEL SELECTOR & LIVE HISTORY */}
            <div className="w-full max-w-md flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[#09090b] border border-[#27272a] p-3 rounded-2xl">
              {/* Risk selector */}
              <div className="flex items-center gap-1 w-full sm:w-auto justify-center">
                <span className="text-[11px] font-bold text-zinc-400 ml-1">مەترسی:</span>
                <button
                  onClick={() => !plinkoDropping && setPlinkoRisk('low')}
                  disabled={plinkoDropping}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    plinkoRisk === 'low'
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg scale-105'
                      : 'bg-[#121215] text-zinc-400 border-[#27272a] hover:border-emerald-500/50'
                  }`}
                >
                  🟢 نزم (Low)
                </button>
                <button
                  onClick={() => !plinkoDropping && setPlinkoRisk('medium')}
                  disabled={plinkoDropping}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    plinkoRisk === 'medium'
                      ? 'bg-amber-500 text-zinc-950 font-black border-amber-300 shadow-lg scale-105'
                      : 'bg-[#121215] text-zinc-400 border-[#27272a] hover:border-amber-500/50'
                  }`}
                >
                  🟡 ناوەڕاست (Med)
                </button>
                <button
                  onClick={() => !plinkoDropping && setPlinkoRisk('high')}
                  disabled={plinkoDropping}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    plinkoRisk === 'high'
                      ? 'bg-rose-600 text-white border-rose-400 shadow-lg scale-105'
                      : 'bg-[#121215] text-zinc-400 border-[#27272a] hover:border-rose-500/50'
                  }`}
                >
                  🔴 بەرز (High)
                </button>
              </div>

              {/* History Pills */}
              {plinkoHistory.length > 0 && (
                <div className="flex items-center gap-1 overflow-x-auto max-w-full py-1 dir-ltr">
                  {plinkoHistory.slice(0, 5).map((h) => (
                    <span
                      key={h.id}
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border shrink-0 ${
                        h.mult >= 5
                          ? 'bg-rose-950/80 border-rose-500 text-rose-300'
                          : h.mult >= 1.2
                          ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      {h.mult}x
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* CASINO PLINKO PYRAMID BOARD */}
            <div className="bg-[#09090b] border-2 border-indigo-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-md flex flex-col items-center justify-center relative shadow-2xl space-y-3 overflow-hidden select-none">
              {/* Top Spawner Header */}
              <div className="w-full flex justify-center pb-1">
                <div className="w-10 h-3 bg-indigo-900/60 border border-indigo-500/50 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                </div>
              </div>

              {/* Pegs Pyramid Rows (Rows 0 to 7) */}
              <div className="space-y-3 py-1 w-full flex flex-col items-center">
                {[3, 4, 5, 6, 7, 8, 9, 10].map((pinCount, rIdx) => {
                  const isBallInThisRow = plinkoCurrentStep === rIdx;
                  // Compute active pin column offset for the ball in this row
                  const currentOffset = isBallInThisRow && plinkoBallPath[rIdx] !== undefined ? plinkoBallPath[rIdx] : 0;
                  const activePinIdx = Math.round(currentOffset + (pinCount - 1) / 2);

                  return (
                    <div key={rIdx} className="flex justify-center items-center gap-3 sm:gap-4 relative">
                      {Array.from({ length: pinCount }).map((_, pIdx) => {
                        const isBallHere = isBallInThisRow && pIdx === activePinIdx;

                        return (
                          <div key={pIdx} className="relative flex items-center justify-center">
                            {/* Peg Pin */}
                            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-indigo-300/60 border border-indigo-200/80 shadow-indigo-500/50 shadow-md" />

                            {/* Animated Ball overlay */}
                            {isBallHere && (
                              <div className="absolute -top-3 w-7 h-7 rounded-full bg-gradient-to-r from-amber-300 via-rose-500 to-amber-400 border-2 border-white text-white font-black flex items-center justify-center text-xs shadow-2xl shadow-rose-500/80 animate-bounce z-20 scale-125">
                                🟡
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* 9 MULTIPLIER BUCKETS AT THE BOTTOM */}
              <div className="grid grid-cols-9 gap-1 w-full pt-3 border-t border-[#27272a]/80">
                {PLINKO_MULTIPLIERS[plinkoRisk].map((m, bIdx) => {
                  const isHit = plinkoSlot === bIdx;

                  let bucketBg = 'bg-[#18181b] border-[#27272a] text-zinc-400';
                  if (m >= 10) {
                    bucketBg = 'bg-gradient-to-b from-rose-600 via-rose-500 to-pink-700 border-rose-300 text-white font-black shadow-rose-900/60';
                  } else if (m >= 3) {
                    bucketBg = 'bg-gradient-to-b from-amber-600 via-orange-500 to-amber-700 border-amber-300 text-white font-black shadow-amber-900/60';
                  } else if (m >= 1.2) {
                    bucketBg = 'bg-gradient-to-b from-yellow-500 to-amber-600 border-yellow-200 text-zinc-950 font-black shadow-yellow-900/50';
                  } else if (m >= 1.0) {
                    bucketBg = 'bg-gradient-to-b from-lime-600 to-emerald-700 border-lime-300 text-lime-100 font-bold';
                  } else {
                    bucketBg = 'bg-[#18181b] border-[#27272a] text-zinc-400 font-bold';
                  }

                  if (isHit) {
                    bucketBg = 'bg-amber-400 text-zinc-950 border-white scale-125 ring-4 ring-amber-300 shadow-2xl shadow-amber-400 z-10 animate-bounce font-black';
                  }

                  return (
                    <div
                      key={bIdx}
                      className={`py-2 px-0.5 rounded-xl text-center border text-[10px] sm:text-xs font-mono transition-all flex flex-col items-center justify-center shadow-md ${bucketBg}`}
                    >
                      <span>{m}x</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* DROP BUTTON */}
            <button
              onClick={playPlinko}
              disabled={plinkoDropping}
              className={`w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer ${
                plinkoDropping
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white border-2 border-indigo-300 shadow-indigo-950/90 active:scale-95'
              }`}
            >
              <Flame className={`w-5 h-5 text-amber-300 ${plinkoDropping ? 'animate-spin' : ''}`} />
              <span>
                {plinkoDropping
                  ? 'تۆپەکە لە ڕێگادایە...'
                  : `فڕێدانی تۆپ (${betAmount.toLocaleString()} IQD)`}
              </span>
            </button>
          </div>
        )}

        {/* 7. CRASH ROCKET GAME PANEL (ڕاکێتی خێرا) */}
        {activeGame === 'crash' && (
          <div className="flex flex-col items-center justify-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>یاریی ڕاکێتی خێرا (Crash Rocket)</span>
              </h3>
              <p className="text-xs text-zinc-400">
                پێش تەقینەوەی ڕاکێتەکە قازانجەکەت وەرگرەرەوە تاوەکو باڵانست زیاد بکات!
              </p>
            </div>

            {/* Launch Canvas Visual */}
            <div className="bg-[#09090b] border border-emerald-500/40 rounded-2xl p-8 w-full max-w-md flex flex-col items-center justify-center relative shadow-2xl space-y-4 overflow-hidden">
              <div className="absolute top-2 left-3 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                LIVE MULTIPLIER
              </div>

              {/* Rocket Flight Area */}
              <div className="h-28 flex flex-col items-center justify-center">
                {crashState === 'running' ? (
                  <div className="text-center space-y-1 animate-pulse">
                    <span className="text-5xl block animate-bounce">🚀</span>
                    <span className="text-xs font-mono text-emerald-400 font-bold">بەرزدەبێتەوە...</span>
                  </div>
                ) : crashState === 'crashed' ? (
                  <div className="text-center space-y-1">
                    <span className="text-5xl block animate-ping">💥</span>
                    <span className="text-xs font-mono text-rose-400 font-bold">تەقییەوە! (Crashed)</span>
                  </div>
                ) : crashState === 'cashed_out' ? (
                  <div className="text-center space-y-1">
                    <span className="text-5xl block">💰</span>
                    <span className="text-xs font-mono text-amber-300 font-bold">قازانج وەرگیرا!</span>
                  </div>
                ) : (
                  <div className="text-center space-y-1">
                    <span className="text-5xl block">🚀</span>
                    <span className="text-xs font-mono text-zinc-500">ئامادەیە بۆ فڕین</span>
                  </div>
                )}
              </div>

              {/* Giant Live Multiplier Display */}
              <div className="text-3xl sm:text-5xl font-mono font-black tracking-tight text-emerald-400">
                {crashMult.toFixed(2)}x
              </div>
            </div>

            {/* Crash Controls */}
            <div className="w-full max-w-sm">
              {crashState === 'running' ? (
                <button
                  onClick={cashOutCrash}
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:opacity-95 text-white border-2 border-emerald-300 shadow-2xl shadow-emerald-950/90 active:scale-95 animate-pulse flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                >
                  <span className="text-base font-bold">💰 وەرگرتنەوەی قازانج (Cash Out)</span>
                  <span className="text-xs font-mono font-normal opacity-90">
                    +{Math.floor(betAmount * crashMult - betAmount).toLocaleString()} IQD ({crashMult.toFixed(2)}x)
                  </span>
                </button>
              ) : (
                <button
                  onClick={startCrashGame}
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:opacity-95 text-white border-2 border-emerald-400 shadow-2xl active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <TrendingUp className="w-5 h-5 text-amber-300" />
                  <span>دەستپێکردنی ڕاکێت ({betAmount.toLocaleString()} IQD)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 8. SLOT MACHINE GAME PANEL (سڵۆت ماچین) */}
        {activeGame === 'slot' && (
          <div className="flex flex-col items-center justify-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>یاریی سڵۆت ماچین (Casino Slot)</span>
              </h3>
              <p className="text-xs text-zinc-400">
                سێ هێمای وەک یەک بەدەستبهێنە بۆ بردنەوەی ۲٥ بەرامبەری گرەوەکەت!
              </p>
            </div>

            {/* Casino Slot Reel Box */}
            <div className="bg-[#09090b] border-2 border-amber-500/50 rounded-3xl p-6 w-full max-w-md flex items-center justify-center gap-3 relative shadow-2xl bg-gradient-to-b from-[#18181b] to-[#09090b]">
              {slotReels.map((sym, rIdx) => (
                <div
                  key={rIdx}
                  className={`w-20 h-24 sm:w-24 sm:h-28 rounded-2xl border-2 bg-[#121215] flex items-center justify-center text-4xl sm:text-5xl shadow-inner transition-all ${
                    slotSpinning ? 'border-amber-400 animate-pulse scale-95' : 'border-amber-500/40'
                  }`}
                >
                  {sym}
                </div>
              ))}
            </div>

            {/* Slot Payout Rules */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-300 w-full max-w-md">
              <div className="bg-[#09090b] border border-[#27272a] p-2 rounded-xl text-center">
                <strong className="text-amber-400 block">🌟 ۳ هێمای هاوشێوە:</strong>
                <span>۲٥x قازانج (Jackpot)</span>
              </div>
              <div className="bg-[#09090b] border border-[#27272a] p-2 rounded-xl text-center">
                <strong className="text-indigo-400 block">💎 ۲ هێمای هاوشێوە:</strong>
                <span>۱.٥x قازانج</span>
              </div>
            </div>

            <button
              onClick={spinSlot}
              disabled={slotSpinning}
              className={`w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer ${
                slotSpinning
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:opacity-95 text-zinc-950 border-2 border-amber-200 shadow-amber-950/90 active:scale-95'
              }`}
            >
              <Trophy className="w-5 h-5 text-zinc-950 fill-zinc-950" />
              <span>سوڕاندنی چەرخی سڵۆت ({betAmount.toLocaleString()} IQD)</span>
            </button>
          </div>
        )}

        {/* RESULT SUMMARY BANNER */}
        {gameResult && (
          <div className={`w-full mt-6 p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-mono animate-fade-in ${
            gameResult.isWin
              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
              : gameResult.profit === 0
              ? 'bg-amber-950/80 border-amber-500 text-amber-300'
              : 'bg-rose-950/80 border-rose-500 text-rose-300'
          }`}>
            <div className="flex items-center gap-2">
              {gameResult.isWin ? (
                <TrendingUp className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <TrendingDown className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              <div>
                <span className="font-bold text-sm block">
                  ئەنجامی {gameResult.gameName}: {gameResult.isWin ? 'سەرکەوتوو (قازانج)' : gameResult.profit === 0 ? 'یەکسان' : 'دۆڕاو (زەرەر)'}
                </span>
                <span className="text-[11px] opacity-90">
                  ضڕب: {gameResult.multiplier}x | بڕی بردنەوە: {gameResult.winAmount.toLocaleString()} IQD
                </span>
              </div>
            </div>

            <div className="text-left font-black text-base shrink-0">
              {gameResult.profit >= 0 ? `+${gameResult.profit.toLocaleString()} IQD` : `${gameResult.profit.toLocaleString()} IQD`}
            </div>
          </div>
        )}
      </div>

      {/* USER ACCOUNT BALANCE DISPLAY Directly Under Games Area */}
      <div className="bg-gradient-to-r from-[#0d1c15] via-[#09090b] to-[#121215] border border-emerald-500/40 rounded-xl p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-400">
            <Wallet className="w-6 h-6 animate-pulse" />
          </div>
          <div className="text-right">
            <div className="text-xs text-zinc-400 font-medium">باڵانسی ڕاستەوخۆی ئەکاونتەکەت:</div>
            <div className="text-xl font-mono font-black text-emerald-400">
              {user.balance.toLocaleString()} IQD
            </div>
          </div>
        </div>

        {onRequestDeposit && (
          <button
            onClick={onRequestDeposit}
            className="w-full sm:w-auto py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors border border-emerald-400/40 shadow-lg shadow-emerald-950/60 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-emerald-200" />
            <span>داخلکردنی پارە (FIB)</span>
          </button>
        )}
      </div>
    </div>
  );
};
