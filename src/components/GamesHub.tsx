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
  Grid,
  Play,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { User } from '../types';
import { addActivityLog } from '../utils/storage';
import { GoldTradingGame } from './GoldTradingGame';

// Game Cover Images (App Style)
import goldTradingImg from '../assets/images/gold_trading_cover_1785511663021.jpg';
import konkanCardsImg from '../assets/images/konkan_cards_cover_1785511675783.jpg';
import fortuneWheelImg from '../assets/images/fortune_wheel_cover_1785511701728.jpg';
import coinFlipImg from '../assets/images/coin_flip_cover_1785511774082.jpg';
import diceRollImg from '../assets/images/dice_roll_cover_1785511788311.jpg';
import crashRocketImg from '../assets/images/crash_rocket_cover_1785511715302.jpg';
import slotMachineImg from '../assets/images/slot_machine_cover_1785511728171.jpg';
import minesGameImg from '../assets/images/mines_game_cover_1785511744219.jpg';
import plinkoGameImg from '../assets/images/plinko_game_cover_1785511756979.jpg';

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
  const [activeGame, setActiveGame] = useState<'wheel' | 'coin' | 'dice' | 'card' | 'roulette' | 'plinko' | 'crash' | 'slot' | 'trading'>('trading');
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

    // 99% chance to convert tile to mine for loss
    if (Math.random() < 0.99 && !mineLocations.has(tileIdx)) {
      mineLocations.add(tileIdx);
    }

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

  const presetBets = [500, 1000, 2000, 3000, 5000, 10000];

  const handleBetChange = (amount: number) => {
    setBetAmount(amount);
    setCustomBetInput(amount.toString());
  };

  const handleCustomBetChange = (val: string) => {
    setCustomBetInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num)) {
      setBetAmount(Math.min(15000, Math.max(500, num)));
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

  // Helper to apply win/loss and update user state with strict profit limit
  const finalizeGameResult = (
    gameTitle: string,
    multiplier: number,
    bet: number
  ) => {
    const MAX_PROFIT_CAP = 25000; // Profit cap strictly below 30,000 IQD

    let rawWinAmount = Math.floor(bet * multiplier);
    let rawProfit = rawWinAmount - bet;

    let profit = rawProfit;
    let winAmount = rawWinAmount;

    if (profit > MAX_PROFIT_CAP) {
      profit = MAX_PROFIT_CAP;
      winAmount = bet + profit;
    }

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

    // 1% Profit Win Rate / 99% Loss Rate
    if (rand < 0.01) {
      // 1% chance of profit win (1.5x, 2x, 3x, 5x)
      const profitSegments = [2, 3, 5, 7];
      randomIndex = profitSegments[Math.floor(Math.random() * profitSegments.length)];
    } else {
      // 99% Loss / Partial (0x, 0.5x)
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

      // 1% Profit Win (2x) / 99% Complete Loss (0x)
      if (rand < 0.01) {
        isWin = true;
        mult = 2;
      } else {
        isWin = false;
        mult = 0;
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

      // 1% Profit Win / 99% Complete Loss (0x)
      if (rand < 0.01) {
        mult = diceChoice === 'six' ? 5 : 1.8;
        if (diceChoice === 'high') finalValue = Math.floor(Math.random() * 3) + 4;
        else if (diceChoice === 'low') finalValue = Math.floor(Math.random() * 3) + 1;
        else finalValue = 6;
      } else {
        mult = 0;
        if (diceChoice === 'high') finalValue = Math.floor(Math.random() * 3) + 1;
        else if (diceChoice === 'low') finalValue = Math.floor(Math.random() * 3) + 4;
        else finalValue = Math.floor(Math.random() * 5) + 1;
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

    // 1% Profit Win / 99% Complete Loss (0x)
    if (rand < 0.01) {
      const winPool = [1.5, 2, 3, 5];
      pickedMult = winPool[Math.floor(Math.random() * winPool.length)];
    } else {
      pickedMult = 0;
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

    const isWinPlinko = Math.random() < 0.01;
    const finalSlot = isWinPlinko ? (Math.random() < 0.5 ? 0 : 8) : 4;
    const path = [0, 0.5, 0, -0.5, 0, 0.5, 0, -0.5, finalSlot - 4];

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
    let target = 1.01;
    if (rand < 0.01) {
      target = 2.0 + Math.random() * 4.0;
    } else {
      target = 1.01 + Math.random() * 0.03;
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

      if (rand < 0.01) {
        const sym = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        finalReels = [sym, sym, sym];
        mult = 10.0;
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

      {/* APP-STYLE GAME CATALOG HEADER */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
          <div className="flex items-center gap-2 text-zinc-100">
            <Gamepad2 className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h2 className="text-base sm:text-lg font-black tracking-tight">کاتەلۆگی ڕەسمیی یارییەکان (App Games Catalog)</h2>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold">
            ٩ یاریی ئۆنلاین
          </span>
        </div>

        {/* APP STORE STYLE VISUAL GAME CARDS GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              id: 'trading',
              name: 'ترەیدینگی زێڕ',
              category: '📈 XAU/USD LIVE',
              tag: '👑 نوێترینی بازار',
              multiplier: 'تا 10x',
              image: goldTradingImg,
              color: 'from-amber-600 via-yellow-600 to-amber-700',
              border: 'border-amber-500/60',
              desc: 'بازاڕی ڕاستەوخۆی کندڵی زێڕ'
            },
            {
              id: 'wheel',
              name: 'چرخی بەخت',
              category: '🎡 FORTUNE WHEEL',
              tag: '💎 قازانجی خێرا',
              multiplier: 'تا 5.0x',
              image: fortuneWheelImg,
              color: 'from-purple-600 to-pink-600',
              border: 'border-purple-500/60',
              desc: 'چرخەکە بخولێنەوە تا 5x'
            },
            {
              id: 'coin',
              name: 'شێر و خەت',
              category: '🪙 GOLDEN COIN',
              tag: '⚡ ٥٠ / ٥٠',
              multiplier: '2.0x',
              image: coinFlipImg,
              color: 'from-yellow-600 to-amber-700',
              border: 'border-yellow-500/60',
              desc: 'شێر یان خەت بۆ دووبەرامبەر'
            },
            {
              id: 'dice',
              name: 'زار و شانس',
              category: '🎲 3D DICE ROLL',
              tag: '🎯 دەقیک',
              multiplier: 'تا 5.0x',
              image: diceRollImg,
              color: 'from-red-600 to-rose-700',
              border: 'border-red-500/60',
              desc: 'فڕێدانی زاری بەخت'
            },
            {
              id: 'roulette',
              name: 'یاریی ڕوومانە (Mines)',
              category: '💣 TACTICAL MINES',
              tag: '🚨 پڕ قازانج',
              multiplier: 'تا 29.0x',
              image: minesGameImg,
              color: 'from-rose-600 to-red-800',
              border: 'border-rose-500/60',
              desc: 'کردنەوەی سندوقی سەلامەت'
            },
            {
              id: 'plinko',
              name: 'تۆپی بەخت (Plinko)',
              category: '🔴 NEON PLINKO',
              tag: '✨ شێوازی کازیۆنۆ',
              multiplier: 'تا 29.0x',
              image: plinkoGameImg,
              color: 'from-indigo-600 to-purple-700',
              border: 'border-indigo-500/60',
              desc: 'خستنەخوارەوەی تۆپەکە'
            },
            {
              id: 'crash',
              name: 'ڕاکێت و ئاسمان',
              category: '🚀 MULTIPLIER',
              tag: '📈 بەرزبوونەوە',
              multiplier: 'تا 100x+',
              image: crashRocketImg,
              color: 'from-cyan-600 to-emerald-600',
              border: 'border-cyan-500/60',
              desc: 'ڕاکێشانی پارە پێش تەقینەوە'
            },
            {
              id: 'slot',
              name: 'سڵۆتی بەخت (777)',
              category: '🎰 CASINO JACKPOT',
              tag: '👑 JACKPOT',
              multiplier: 'تا 50x',
              image: slotMachineImg,
              color: 'from-amber-500 to-rose-600',
              border: 'border-amber-400/60',
              desc: 'ڕێکخستنی ۳ هێمای 777'
            },
            {
              id: 'card',
              name: 'کارتی شانس',
              category: '🃏 MYSTERY CARDS',
              tag: '🎁 شاراوە',
              multiplier: 'تا 5.0x',
              image: konkanCardsImg,
              color: 'from-blue-600 to-indigo-700',
              border: 'border-blue-500/60',
              desc: 'هەڵبژاردنی کارتی نهێنی'
            }
          ].map((game) => {
            const isSelected = activeGame === game.id;
            return (
              <div
                key={game.id}
                onClick={() => {
                  setActiveGame(game.id as any);
                  const arenaElem = document.getElementById('game-arena-section');
                  if (arenaElem) arenaElem.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`group relative rounded-2xl overflow-hidden border bg-[#0b0c10] cursor-pointer transition-all duration-300 flex flex-col justify-between shadow-xl ${
                  isSelected
                    ? `${game.border} ring-2 ring-emerald-400/80 scale-[1.02] shadow-2xl shadow-emerald-950/80`
                    : 'border-[#27272a] hover:border-zinc-500 hover:scale-[1.01]'
                }`}
              >
                {/* Visual Cover Header */}
                <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-zinc-900">
                  <img
                    src={game.image}
                    alt={game.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-transparent to-black/40" />

                  {/* Top Category Badge */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10 text-[9px] font-mono font-bold text-amber-300 shadow">
                    <span>{game.category}</span>
                  </div>

                  {/* Top Left Tag */}
                  <div className="absolute top-2 left-2 bg-emerald-950/85 border border-emerald-500/40 px-2 py-0.5 rounded-md text-[9px] font-bold text-emerald-300 shadow">
                    <span>{game.tag}</span>
                  </div>

                  {/* Multiplier Tag */}
                  <div className="absolute bottom-2 right-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 px-2 py-0.5 rounded-md text-[10px] font-black font-mono shadow">
                    {game.multiplier}
                  </div>
                </div>

                {/* Card Bottom Body */}
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-white group-hover:text-amber-400 transition-colors flex items-center justify-between">
                      <span>{game.name}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </h3>
                    <p className="text-[10px] text-zinc-400 line-clamp-1 font-normal mt-0.5">
                      {game.desc}
                    </p>
                  </div>

                  <button
                    className={`w-full py-1.5 px-3 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-gradient-to-r from-emerald-500 to-blue-600 text-white shadow-lg shadow-emerald-950'
                        : 'bg-[#18181c] hover:bg-emerald-600 text-zinc-300 hover:text-white border border-[#27272a]'
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{isSelected ? 'یاری دەکەیت ▶' : 'دەستپێکردن'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GAME DISPLAY PANELS */}
      <div id="game-arena-section" className="scroll-mt-6 bg-[#0c0d12] border border-[#1f222e] rounded-3xl p-2 sm:p-4 min-h-[360px] flex flex-col items-center justify-center relative w-full shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-xl">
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

        {/* GAME 1: WHEEL OF FORTUNE */}
        {activeGame === 'wheel' && (
          <div className="w-full flex flex-col items-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-base sm:text-lg font-black text-amber-400 tracking-wide flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 animate-spin" />
                <span>چەرخی بەخت و شانس (Fortune Wheel)</span>
              </h3>
              <p className="text-xs text-zinc-400">چەرخەکە بڕولێنە و شانسی بەدەستهێنانی تا ٥ بەرامبەری گرەوەکەت تاقیبکەوە!</p>
            </div>

            <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center p-3">
              {/* Outer Glowing Neon Ring & LED Dots */}
              <div className="absolute inset-0 rounded-full border-4 border-amber-500/30 shadow-[0_0_40px_rgba(245,158,11,0.2)] animate-pulse" />
              
              {/* Top Pointer Arrow */}
              <div className="absolute -top-5 z-30 text-rose-500 font-black text-4xl drop-shadow-[0_4px_15px_rgba(244,63,94,0.9)] animate-bounce pointer-events-none">
                ▼
              </div>

              {/* Wheel Graphic */}
              <div
                className="w-full h-full rounded-full border-4 border-amber-400 shadow-[0_0_50px_rgba(0,0,0,0.9)] relative overflow-hidden transition-transform duration-[3500ms] cubic-bezier(0.15, 0.9, 0.25, 1) bg-[#121217]"
                style={{
                  transform: `rotate(${wheelRotation}deg)`
                }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {[
                    { mult: '0x ❌', bg: '#dc2626' },
                    { mult: '0.5x', bg: '#d97706' },
                    { mult: '1.5x', bg: '#0284c7' },
                    { mult: '2x 💰', bg: '#059669' },
                    { mult: '0x ❌', bg: '#991b1b' },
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
                          strokeWidth="2.5"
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
                  <circle cx="100" cy="100" r="28" fill="#09090b" stroke="#fbbf24" strokeWidth="3" />
                  <circle cx="100" cy="100" r="24" fill="url(#hubGrad)" />
                  <defs>
                    <radialGradient id="hubGrad">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#78350f" />
                    </radialGradient>
                  </defs>
                  <text x="100" y="95" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">💰</text>
                  <text x="100" y="108" fill="#fbbf24" fontSize="8" fontWeight="black" textAnchor="middle">SPIN</text>
                </svg>
              </div>
            </div>

            <button
              onClick={playWheel}
              disabled={isSpinning}
              className={`w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer ${
                isSpinning
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 hover:opacity-95 text-zinc-950 border-2 border-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.5)] active:scale-95'
              }`}
            >
              <RefreshCw className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'خولانەوەی چەرخ...' : `سوڕاندنەوەی چەرخ (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 2: COIN FLIP (شێر و خەت) */}
        {activeGame === 'coin' && (
          <div className="w-full flex flex-col items-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-amber-400">دەستنیشانی لایەنی دراوەکە بکە:</h3>
              <p className="text-xs text-zinc-400">شێر (Head) / خەت (Tail) - کاتێک ڕاست دەربچێت 2x وەردەگریت!</p>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setCoinSide('head')}
                className={`py-3.5 px-6 rounded-2xl font-black text-xs flex items-center gap-2.5 transition-all cursor-pointer border ${
                  coinSide === 'head'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-zinc-950 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.5)] scale-105'
                    : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-amber-500/50'
                }`}
              >
                <span className="text-xl">🦁</span>
                <span>شێر (Head)</span>
              </button>

              <button
                onClick={() => setCoinSide('tail')}
                className={`py-3.5 px-6 rounded-2xl font-black text-xs flex items-center gap-2.5 transition-all cursor-pointer border ${
                  coinSide === 'tail'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-zinc-950 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.5)] scale-105'
                    : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-amber-500/50'
                }`}
              >
                <span className="text-xl">🪙</span>
                <span>خەت (Tail)</span>
              </button>
            </div>

            <div className={`w-32 h-32 rounded-full border-4 border-amber-300 bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-200 flex items-center justify-center text-zinc-950 font-black text-2xl shadow-[0_0_40px_rgba(245,158,11,0.4)] transition-all duration-500 ${
              coinFlipping ? 'animate-spin scale-110' : ''
            }`}>
              {coinVisual === 'head' ? '🦁 شێر' : '🪙 خەت'}
            </div>

            <button
              onClick={playCoinFlip}
              disabled={coinFlipping}
              className={`w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer ${
                coinFlipping
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:opacity-95 text-zinc-950 border-2 border-amber-200 shadow-[0_0_25px_rgba(245,158,11,0.5)] active:scale-95'
              }`}
            >
              <CircleDollarSign className={`w-5 h-5 ${coinFlipping ? 'animate-spin' : ''}`} />
              <span>{coinFlipping ? 'فڕێدانی دراو...' : `هەڵدانی دراو (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 3: DICE ROLL (زار و شانس) */}
        {activeGame === 'dice' && (
          <div className="w-full flex flex-col items-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-amber-400">پێشبینی ژمارەی زار بکە:</h3>
              <p className="text-xs text-zinc-400">کەم (١-٣) یان بەرز (٤-٦) یان ژمارە ٦ بە ڕاستەوخۆ (5x)</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
              <button
                onClick={() => setDiceChoice('low')}
                className={`py-3 px-3 rounded-2xl font-black text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'low'
                    ? 'bg-amber-500 text-zinc-950 border-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                    : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-amber-500/50'
                }`}
              >
                <span>کەم (١, ٢, ٣)</span>
                <span className="text-[10px] opacity-80 font-mono">1.8x</span>
              </button>

              <button
                onClick={() => setDiceChoice('high')}
                className={`py-3 px-3 rounded-2xl font-black text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'high'
                    ? 'bg-amber-500 text-zinc-950 border-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                    : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-amber-500/50'
                }`}
              >
                <span>بەرز (٤, ٥, ٦)</span>
                <span className="text-[10px] opacity-80 font-mono">1.8x</span>
              </button>

              <button
                onClick={() => setDiceChoice('six')}
                className={`py-3 px-3 rounded-2xl font-black text-xs flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                  diceChoice === 'six'
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                    : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-emerald-500/50'
                }`}
              >
                <span>تەنها ژمارە ٦ 🎯</span>
                <span className="text-[10px] opacity-90 font-mono font-black">5.0x</span>
              </button>
            </div>

            <div className={`w-28 h-28 rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 border-4 border-amber-200 shadow-[0_0_40px_rgba(245,158,11,0.5)] flex items-center justify-center text-zinc-950 font-black text-5xl font-mono ${
              diceRolling ? 'animate-bounce scale-110' : ''
            }`}>
              {diceValue}
            </div>

            <button
              onClick={playDice}
              disabled={diceRolling}
              className={`w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer ${
                diceRolling
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:opacity-95 text-zinc-950 border-2 border-amber-200 shadow-[0_0_25px_rgba(245,158,11,0.5)] active:scale-95'
              }`}
            >
              <Dices className={`w-5 h-5 ${diceRolling ? 'animate-spin' : ''}`} />
              <span>{diceRolling ? 'خولانەوەی زار...' : `فڕێدانی زار (${betAmount.toLocaleString()} IQD)`}</span>
            </button>
          </div>
        )}

        {/* GAME 4: MYSTERY CARDS (کارتی شانس) */}
        {activeGame === 'card' && (
          <div className="w-full flex flex-col items-center space-y-6 py-4">
            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-amber-400">کارتێک هەڵبژێرە بۆ ئاشکراکردنی قازانج:</h3>
              <p className="text-xs text-zinc-400">کارتەکان جاکپۆتی تا 5x لەخۆدەگرن!</p>
            </div>

            <div className="grid grid-cols-3 gap-3.5 w-full max-w-md">
              {[0, 1, 2].map((idx) => {
                const isThisSelected = selectedCard === idx;
                const multValue = cardsMultipliers[idx];

                return (
                  <button
                    key={idx}
                    onClick={() => playCardPick(idx)}
                    className={`h-40 rounded-2xl border-2 font-bold flex flex-col items-center justify-center transition-all cursor-pointer p-2 shadow-2xl ${
                      cardRevealed
                        ? isThisSelected
                          ? multValue > 1
                            ? 'bg-emerald-950 border-emerald-400 text-emerald-300 scale-105 ring-4 ring-emerald-500/50'
                            : 'bg-rose-950 border-rose-500 text-rose-300'
                          : 'bg-[#121215] border-[#222533] text-zinc-600 opacity-50'
                        : 'bg-gradient-to-b from-indigo-900 via-slate-900 to-indigo-950 border-indigo-500/80 hover:border-amber-400 text-amber-400 hover:scale-105 shadow-[0_0_20px_rgba(99,102,241,0.3)]'
                    }`}
                  >
                    {cardRevealed ? (
                      <div className="text-center space-y-1">
                        <span className="text-2xl font-mono font-black">{multValue}x</span>
                        <span className="text-[10px] block font-mono">
                          {multValue > 1 ? 'قازانج ✅' : multValue === 1 ? 'یەکسان' : 'زەرەر ❌'}
                        </span>
                      </div>
                    ) : (
                      <div className="text-center space-y-2">
                        <Award className="w-10 h-10 text-amber-400 mx-auto animate-pulse" />
                        <span className="text-xs text-zinc-200 block font-mono font-black">کارت #{idx + 1}</span>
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
                className="py-3 px-8 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs rounded-2xl transition-all shadow-[0_0_20px_rgba(245,158,11,0.4)] cursor-pointer"
              >
                دوبارە یاریکردنەوە 🔄
              </button>
            )}
          </div>
        )}

        {/* GAME 5: TACTICAL MINES / GRENADES (یاریی ڕوومانەی تاکتیکی 💣) */}
        {activeGame === 'roulette' && (
          <div className="w-full flex flex-col items-center space-y-5 py-2">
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
              <div className="w-full max-w-xl bg-[#0d0e15] border border-[#1f2230] rounded-2xl p-3.5 space-y-3 shadow-xl">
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
                          ? 'bg-rose-600 text-white border-rose-400 shadow-[0_0_15px_rgba(225,29,72,0.5)] scale-105'
                          : 'bg-[#13141c] text-zinc-300 border-[#222533] hover:border-rose-500/50'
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
                <div className="bg-[#0d0e15] border border-rose-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">ڕوومانەکان 💣</span>
                  <span className="text-rose-400 font-bold">{mineCount} / 25</span>
                </div>
                <div className="bg-[#0d0e15] border border-emerald-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">سندوقی بەتاڵ 💎</span>
                  <span className="text-emerald-400 font-bold">{revealedTiles.size} / {25 - mineCount}</span>
                </div>
                <div className="bg-[#0d0e15] border border-amber-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">ضڕبی ئێستا</span>
                  <span className="text-amber-400 font-bold">{calculateMinesMultiplier(mineCount, revealedTiles.size).toFixed(2)}x</span>
                </div>
                <div className="bg-[#0d0e15] border border-indigo-500/40 rounded-xl p-2">
                  <span className="text-[10px] text-zinc-400 block font-sans font-bold">قازانجی ڕاستەوخۆ</span>
                  <span className="text-indigo-300 font-bold">
                    +{(Math.floor(betAmount * calculateMinesMultiplier(mineCount, revealedTiles.size)) - betAmount).toLocaleString()} IQD
                  </span>
                </div>
              </div>
            )}

            {/* 5x5 MINES TACTICAL GRID (25 TILES) */}
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5 w-full max-w-md bg-[#0d0e15] p-3.5 rounded-3xl border border-[#1f2230] shadow-[0_0_40px_rgba(0,0,0,0.8)]">
              {Array.from({ length: 25 }).map((_, idx) => {
                const isRevealed = revealedTiles.has(idx);
                const isMine = mineLocations.has(idx);

                let tileStyle = 'bg-[#151722] border-[#222536] hover:border-rose-500/80 hover:bg-[#1a1c2b] cursor-pointer hover:scale-105 active:scale-95 text-zinc-400';

                if (isRevealed) {
                  if (isMine) {
                    tileStyle = 'bg-rose-600 border-rose-300 text-white scale-110 shadow-[0_0_25px_rgba(225,29,72,0.8)] animate-bounce';
                  } else {
                    tileStyle = 'bg-emerald-950/90 border-emerald-400 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)] scale-100 ring-2 ring-emerald-500/40';
                  }
                } else if (minesGameEnded) {
                  if (isMine) {
                    tileStyle = 'bg-rose-950/40 border-rose-900/60 text-rose-400 opacity-80';
                  } else {
                    tileStyle = 'bg-[#0d0e15] border-[#18181b] text-zinc-600 opacity-40';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleTileClick(idx)}
                    disabled={!minesGameActive || minesGameEnded || isRevealed}
                    className={`h-14 sm:h-16 rounded-2xl border-2 flex flex-col items-center justify-center font-bold transition-all p-1 shadow-md relative overflow-hidden select-none ${tileStyle}`}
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
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 hover:opacity-95 text-white border-2 border-rose-400 shadow-[0_0_25px_rgba(225,29,72,0.5)] active:scale-95"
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
                      : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:opacity-95 text-white border-2 border-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95 animate-pulse'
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
            <div className="w-full max-w-md flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[#0d0e15] border border-[#1f2230] p-3 rounded-2xl">
              {/* Risk selector */}
              <div className="flex items-center gap-1 w-full sm:w-auto justify-center">
                <span className="text-[11px] font-bold text-zinc-400 ml-1">مەترسی:</span>
                <button
                  onClick={() => !plinkoDropping && setPlinkoRisk('low')}
                  disabled={plinkoDropping}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    plinkoRisk === 'low'
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg scale-105'
                      : 'bg-[#13141c] text-zinc-400 border-[#222533] hover:border-emerald-500/50'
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
                      : 'bg-[#13141c] text-zinc-400 border-[#222533] hover:border-amber-500/50'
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
                      : 'bg-[#13141c] text-zinc-400 border-[#222533] hover:border-rose-500/50'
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
            <div className="bg-[#0d0e15] border-2 border-indigo-500/40 rounded-3xl p-5 sm:p-6 w-full max-w-md flex flex-col items-center justify-center relative shadow-[0_0_50px_rgba(99,102,241,0.2)] space-y-3 overflow-hidden select-none">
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
                  const currentOffset = isBallInThisRow && plinkoBallPath[rIdx] !== undefined ? plinkoBallPath[rIdx] : 0;
                  const activePinIdx = Math.round(currentOffset + (pinCount - 1) / 2);

                  return (
                    <div key={rIdx} className="flex justify-center items-center gap-3 sm:gap-4 relative">
                      {Array.from({ length: pinCount }).map((_, pIdx) => {
                        const isBallHere = isBallInThisRow && pIdx === activePinIdx;

                        return (
                          <div key={pIdx} className="relative flex items-center justify-center">
                            {/* Peg Pin */}
                            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-indigo-300/60 border border-indigo-200/80 shadow-[0_0_10px_rgba(165,180,252,0.8)]" />

                            {/* Animated Ball overlay */}
                            {isBallHere && (
                              <div className="absolute -top-3 w-7 h-7 rounded-full bg-gradient-to-r from-amber-300 via-rose-500 to-amber-400 border-2 border-white text-white font-black flex items-center justify-center text-xs shadow-[0_0_25px_rgba(244,63,94,0.9)] animate-bounce z-20 scale-125">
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
              <div className="grid grid-cols-9 gap-1 w-full pt-3 border-t border-[#1f2230]">
                {PLINKO_MULTIPLIERS[plinkoRisk].map((m, bIdx) => {
                  const isHit = plinkoSlot === bIdx;

                  let bucketBg = 'bg-[#151722] border-[#222536] text-zinc-400';
                  if (m >= 10) {
                    bucketBg = 'bg-gradient-to-b from-rose-600 via-rose-500 to-pink-700 border-rose-300 text-white font-black shadow-rose-900/60';
                  } else if (m >= 3) {
                    bucketBg = 'bg-gradient-to-b from-amber-600 via-orange-500 to-amber-700 border-amber-300 text-white font-black shadow-amber-900/60';
                  } else if (m >= 1.2) {
                    bucketBg = 'bg-gradient-to-b from-yellow-500 to-amber-600 border-yellow-200 text-zinc-950 font-black shadow-yellow-900/50';
                  } else if (m >= 1.0) {
                    bucketBg = 'bg-gradient-to-b from-lime-600 to-emerald-700 border-lime-300 text-lime-100 font-bold';
                  } else {
                    bucketBg = 'bg-[#151722] border-[#222536] text-zinc-400 font-bold';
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
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white border-2 border-indigo-300 shadow-[0_0_25px_rgba(99,102,241,0.5)] active:scale-95'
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
            <div className="bg-[#0d0e15] border border-emerald-500/40 rounded-3xl p-8 w-full max-w-md flex flex-col items-center justify-center relative shadow-[0_0_50px_rgba(16,185,129,0.2)] space-y-4 overflow-hidden">
              <div className="absolute top-3 left-3 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-0.5 rounded-full">
                LIVE MULTIPLIER
              </div>

              {/* Rocket Flight Area */}
              <div className="h-28 flex flex-col items-center justify-center">
                {crashState === 'running' ? (
                  <div className="text-center space-y-1 animate-pulse">
                    <span className="text-6xl block animate-bounce">🚀</span>
                    <span className="text-xs font-mono text-emerald-400 font-bold">بەرزدەبێتەوە...</span>
                  </div>
                ) : crashState === 'crashed' ? (
                  <div className="text-center space-y-1">
                    <span className="text-6xl block animate-ping">💥</span>
                    <span className="text-xs font-mono text-rose-400 font-bold">تەقییەوە! (Crashed)</span>
                  </div>
                ) : crashState === 'cashed_out' ? (
                  <div className="text-center space-y-1">
                    <span className="text-6xl block">💰</span>
                    <span className="text-xs font-mono text-amber-300 font-bold">قازانج وەرگیرا!</span>
                  </div>
                ) : (
                  <div className="text-center space-y-1">
                    <span className="text-6xl block">🚀</span>
                    <span className="text-xs font-mono text-zinc-500">ئامادەیە بۆ فڕین</span>
                  </div>
                )}
              </div>

              {/* Giant Live Multiplier Display */}
              <div className="text-4xl sm:text-6xl font-mono font-black tracking-tight text-emerald-400 drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]">
                {crashMult.toFixed(2)}x
              </div>
            </div>

            {/* Crash Controls */}
            <div className="w-full max-w-sm">
              {crashState === 'running' ? (
                <button
                  onClick={cashOutCrash}
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:opacity-95 text-white border-2 border-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95 animate-pulse flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                >
                  <span className="text-base font-bold">💰 وەرگرتنەوەی قازانج (Cash Out)</span>
                  <span className="text-xs font-mono font-normal opacity-90">
                    +{Math.floor(betAmount * crashMult - betAmount).toLocaleString()} IQD ({crashMult.toFixed(2)}x)
                  </span>
                </button>
              ) : (
                <button
                  onClick={startCrashGame}
                  className="w-full py-4 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:opacity-95 text-white border-2 border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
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
            <div className="bg-[#0d0e15] border-2 border-amber-500/50 rounded-3xl p-6 w-full max-w-md flex items-center justify-center gap-3 relative shadow-[0_0_50px_rgba(245,158,11,0.2)] bg-gradient-to-b from-[#181a26] to-[#0d0e15]">
              {slotReels.map((sym, rIdx) => (
                <div
                  key={rIdx}
                  className={`w-20 h-24 sm:w-26 sm:h-30 rounded-2xl border-2 bg-[#12131c] flex items-center justify-center text-4xl sm:text-6xl shadow-inner transition-all ${
                    slotSpinning ? 'border-amber-400 animate-pulse scale-95' : 'border-amber-500/40'
                  }`}
                >
                  {sym}
                </div>
              ))}
            </div>

            {/* Slot Payout Rules */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-300 w-full max-w-md">
              <div className="bg-[#0d0e15] border border-[#1f2230] p-2.5 rounded-2xl text-center">
                <strong className="text-amber-400 block">🌟 ۳ هێمای هاوشێوە:</strong>
                <span>۲٥x قازانج (Jackpot)</span>
              </div>
              <div className="bg-[#0d0e15] border border-[#1f2230] p-2.5 rounded-2xl text-center">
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
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:opacity-95 text-zinc-950 border-2 border-amber-200 shadow-[0_0_25px_rgba(245,158,11,0.5)] active:scale-95'
              }`}
            >
              <Trophy className="w-5 h-5 text-zinc-950 fill-zinc-950" />
              <span>سوڕاندنی چەرخی سڵۆت ({betAmount.toLocaleString()} IQD)</span>
            </button>
          </div>
        )}

        {/* RESULT SUMMARY BANNER */}
        {gameResult && (
          <div className={`w-full mt-6 p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-mono animate-fade-in ${
            gameResult.isWin
              ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.3)]'
              : gameResult.profit === 0
              ? 'bg-amber-950/90 border-amber-500 text-amber-300 shadow-[0_0_30px_rgba(245,158,11,0.3)]'
              : 'bg-rose-950/90 border-rose-500 text-rose-300 shadow-[0_0_30px_rgba(225,29,72,0.3)]'
          }`}>
            <div className="flex items-center gap-2.5">
              {gameResult.isWin ? (
                <TrendingUp className="w-6 h-6 text-emerald-400 shrink-0" />
              ) : (
                <TrendingDown className="w-6 h-6 text-rose-400 shrink-0" />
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

            <div className="text-left font-black text-base sm:text-lg shrink-0">
              {gameResult.profit >= 0 ? `+${gameResult.profit.toLocaleString()} IQD` : `${gameResult.profit.toLocaleString()} IQD`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
