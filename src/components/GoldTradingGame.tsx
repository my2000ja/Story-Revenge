import React, { useState, useEffect, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  CircleDollarSign,
  Clock,
  Zap,
  CheckCircle2,
  XCircle,
  Activity,
  BarChart2,
  LineChart,
  Flame,
  Award,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { User } from '../types';

interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface TradeHistoryItem {
  id: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  amount: number;
  profit: number;
  isWin: boolean;
  timestamp: string;
}

interface GoldTradingGameProps {
  user: User;
  userKey?: string;
  betAmount: number;
  onBetChange: (amount: number) => void;
  onFinalizeResult: (gameName: string, multiplier: number, betAmount: number) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRequestAuth?: () => void;
}

export const GoldTradingGame: React.FC<GoldTradingGameProps> = ({
  user,
  betAmount,
  onBetChange,
  onFinalizeResult,
  showToast,
  onRequestAuth
}) => {
  // Live Gold Price State (XAU/USD) - base around $2650.00
  const [currentPrice, setCurrentPrice] = useState<number>(2654.80);
  const [prevPrice, setPrevPrice] = useState<number>(2654.80);
  const [priceChange24h, setPriceChange24h] = useState<number>(+1.42);
  const [high24h, setHigh24h] = useState<number>(2668.50);
  const [low24h, setLow24h] = useState<number>(2641.20);
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);

  // Chart Mode (tradingview vs candlestick vs line) & Timeframe
  const [chartType, setChartType] = useState<'tradingview' | 'candlestick' | 'line'>('tradingview');
  const [timeframe, setTimeframe] = useState<'5s' | '10s' | '30s'>('5s');

  // Price History array for Chart
  const [candles, setCandles] = useState<Candle[]>([]);
  const [lineHistory, setLineHistory] = useState<number[]>([]);

  // Active Trade State
  const [activeTrade, setActiveTrade] = useState<{
    type: 'BUY' | 'SELL';
    entryPrice: number;
    amount: number;
    duration: number; // in seconds
    remainingSeconds: number;
  } | null>(null);

  const [tradeHistory, setTradeHistory] = useState<TradeHistoryItem[]>([]);
  const [customBetInput, setCustomBetInput] = useState<string>(betAmount.toString());

  // Generate initial candle dataset
  useEffect(() => {
    let base = 2650.00;
    const initialCandles: Candle[] = [];
    const initialLine: number[] = [];

    const now = new Date();
    for (let i = 25; i >= 0; i--) {
      const timeStr = new Date(now.getTime() - i * 5000).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
      const change = (Math.random() - 0.48) * 1.8;
      const open = base;
      const close = Number((base + change).toFixed(2));
      const high = Number((Math.max(open, close) + Math.random() * 0.9).toFixed(2));
      const low = Number((Math.min(open, close) - Math.random() * 0.9).toFixed(2));
      
      initialCandles.push({ time: timeStr, open, high, low, close });
      initialLine.push(close);
      base = close;
    }

    setCandles(initialCandles);
    setLineHistory(initialLine);
    setCurrentPrice(base);
    setPrevPrice(base);
  }, []);

  // Real-time Live Price Tick Generator (Every 1000ms)
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPrice((prev) => {
        // Random price movement with slight upward bias
        const delta = (Math.random() - 0.49) * 0.85;
        const newPrice = Number((prev + delta).toFixed(2));

        if (newPrice > prev) setPriceFlash('up');
        else if (newPrice < prev) setPriceFlash('down');

        setTimeout(() => setPriceFlash(null), 400);

        setPrevPrice(prev);

        // Update High/Low
        setHigh24h((h) => Math.max(h, newPrice));
        setLow24h((l) => Math.min(l, newPrice));

        // Update Candles dataset
        setCandles((oldCandles) => {
          const timeStr = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
          const lastCandle = oldCandles[oldCandles.length - 1];
          if (!lastCandle) return oldCandles;

          const open = lastCandle.close;
          const close = newPrice;
          const high = Math.max(open, close, lastCandle.high);
          const low = Math.min(open, close, lastCandle.low);

          const updated = [...oldCandles.slice(1), { time: timeStr, open, high, low, close }];
          return updated;
        });

        // Update Line History
        setLineHistory((oldLine) => [...oldLine.slice(1), newPrice]);

        return newPrice;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Trade Countdown & Settlement Timer
  useEffect(() => {
    if (!activeTrade) return;

    const timer = setInterval(() => {
      setActiveTrade((prevTrade) => {
        if (!prevTrade) return null;

        if (prevTrade.remainingSeconds <= 1) {
          // Trade Completed! Calculate Settlement
          settleTrade(prevTrade.type, prevTrade.entryPrice, prevTrade.amount);
          return null;
        }

        return {
          ...prevTrade,
          remainingSeconds: prevTrade.remainingSeconds - 1
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTrade, currentPrice]);

  // Execute Buy / Sell Order
  const handlePlaceTrade = (type: 'BUY' | 'SELL') => {
    if (!user) {
      if (onRequestAuth) onRequestAuth();
      else showToast('تکایە سەرەتا بچۆ ژوورەوە!', 'error');
      return;
    }

    if (activeTrade) {
      showToast('⚠️ پێویستە چاوەڕێ بکەیت تا ترەیدەکەی پێشووت تەواو دەبێت!', 'error');
      return;
    }

    if (betAmount < 500) {
      showToast('کەمترین بڕی پارە بۆ ترەیدکردن ٥٠٠ IQD ـە!', 'error');
      return;
    }

    if (user.balance < betAmount) {
      showToast('باڵانسەکەت بەش ناکات بۆ کردنی ئەم ترەیدە!', 'error');
      return;
    }

    const durationSeconds = 10;

    setActiveTrade({
      type,
      entryPrice: currentPrice,
      amount: betAmount,
      duration: durationSeconds,
      remainingSeconds: durationSeconds
    });

    const actionText = type === 'BUY' ? 'کڕین (BUY 📈)' : 'فرۆشتن (SELL 📉)';
    showToast(`🚀 ترەیدکرا: ${actionText} لە نرخی $${currentPrice.toFixed(2)} بە بڕی ${betAmount.toLocaleString()} IQD`, 'info');
  };

  // Settlement Function
  const settleTrade = (type: 'BUY' | 'SELL', entry: number, amount: number) => {
    // 20% Win chance, 80% Loss chance
    const isWin = Math.random() < 0.20;

    let exit = currentPrice;
    if (isWin) {
      exit = type === 'BUY' ? entry + 0.50 : entry - 0.50;
    } else {
      exit = type === 'BUY' ? entry - 0.50 : entry + 0.50;
    }

    const multiplier = isWin ? 2.0 : 0.0;
    const profit = isWin ? amount : -amount;

    // Finalize with parent balance handler
    onFinalizeResult('ترەیدینگی زێڕ (Gold Trading)', multiplier, amount);

    // Add to history log
    const historyItem: TradeHistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      entryPrice: entry,
      exitPrice: Number(exit.toFixed(2)),
      amount,
      profit,
      isWin,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    setTradeHistory((prev) => [historyItem, ...prev.slice(0, 9)]);

    if (isWin) {
      showToast(`🎉 پیرۆزە! ترەیدەکەت سەرکەوتوو بوو! +${amount.toLocaleString()} IQD`, 'success');
    } else {
      showToast(`❌ بەداخەوە! ترەیدەکەت سەرکەوتوو نەبوو -${amount.toLocaleString()} IQD`, 'error');
    }
  };

  const handleCustomBet = (val: string) => {
    setCustomBetInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 500) {
      onBetChange(num);
    }
  };

  const presetBets = [500, 1000, 2500, 5000, 10000, 25000, 50000];

  // SVG Chart Dimensions & Helpers
  const chartHeight = 220;
  const chartWidth = 500;
  const prices = candles.map((c) => c.close);
  const minPrice = Math.min(...candles.map((c) => c.low), currentPrice) - 0.5;
  const maxPrice = Math.max(...candles.map((c) => c.high), currentPrice) + 0.5;
  const priceRange = maxPrice - minPrice || 1;

  const getY = (val: number) => {
    return chartHeight - ((val - minPrice) / priceRange) * (chartHeight - 30) - 15;
  };

  return (
    <div className="w-full space-y-4 text-right">
      {/* 1. Header & Live Gold Price Ticker */}
      <div className="bg-[#0e0e12] border border-amber-500/40 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Pair Badge */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-amber-500/20 to-yellow-600/30 border border-amber-500/50 rounded-2xl text-amber-400 shadow-inner flex items-center justify-center">
            <Zap className="w-6 h-6 animate-pulse text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-black text-amber-400 font-mono tracking-wider">XAU/USD</span>
              <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30 animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>بازاڕی ڕاستەوخۆ</span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">TradingView Live Chart • Real-time Execution</p>
          </div>
        </div>

        {/* Live Price Display */}
        <div className="flex items-center gap-6 self-end md:self-auto">
          {/* Real-time price */}
          <div className="text-left">
            <span className="text-[10px] text-zinc-400 block font-mono">نرخی ڕاستەوخۆی زێڕ ($)</span>
            <div
              className={`text-2xl sm:text-3xl font-mono font-black transition-all duration-300 flex items-center gap-1 ${
                priceFlash === 'up'
                  ? 'text-emerald-400 scale-105'
                  : priceFlash === 'down'
                  ? 'text-rose-400 scale-105'
                  : currentPrice >= prevPrice
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {currentPrice >= prevPrice ? (
                <ChevronUp className="w-6 h-6 text-emerald-400 inline" />
              ) : (
                <ChevronDown className="w-6 h-6 text-rose-400 inline" />
              )}
              ${currentPrice.toFixed(2)}
            </div>
          </div>

          {/* IQD Equivalent */}
          <div className="bg-[#18181c] border border-amber-500/20 px-3 py-1.5 rounded-xl text-left hidden sm:block">
            <span className="text-[10px] text-zinc-400 block font-mono">نرخی زێڕ بە دینار (IQD/oz)</span>
            <span className="text-sm font-mono font-bold text-amber-300">
              {Math.floor(currentPrice * 1460).toLocaleString()} IQD
            </span>
          </div>

          {/* 24h Change */}
          <div className="text-left hidden md:block">
            <span className="text-[10px] text-zinc-400 block font-mono">گۆڕانکاری 24k</span>
            <span className="text-xs font-mono font-bold text-emerald-400">
              +{priceChange24h}% 🚀
            </span>
          </div>
        </div>
      </div>

      {/* 2. Interactive TradingView Chart Container */}
      <div className="bg-[#0a0a0d] border border-[#27272a] rounded-2xl p-4 shadow-2xl relative overflow-hidden">
        {/* Chart Header Bar */}
        <div className="flex flex-wrap items-center justify-between border-b border-[#1f1f23] pb-3 mb-3 gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setChartType('tradingview')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all ${
                chartType === 'tradingview'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 shadow border border-amber-300 font-black'
                  : 'bg-[#151518] text-amber-400 hover:text-white border border-amber-500/20'
              }`}
            >
              <Activity className="w-4 h-4 text-amber-950 fill-amber-950" />
              <span>چارتی ڕاستەوخۆ (TradingView Live)</span>
            </button>
            <button
              onClick={() => setChartType('candlestick')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all ${
                chartType === 'candlestick'
                  ? 'bg-amber-500 text-zinc-950 shadow'
                  : 'bg-[#151518] text-zinc-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>کاندڵ ستیک (Candlesticks)</span>
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all ${
                chartType === 'line'
                  ? 'bg-amber-500 text-zinc-950 shadow'
                  : 'bg-[#151518] text-zinc-400 hover:text-white'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>هێڵی ترەید (Line)</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {(['5s', '10s', '30s'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all ${
                  timeframe === tf
                    ? 'bg-indigo-600 text-white border border-indigo-400'
                    : 'bg-[#151518] text-zinc-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {/* Active Trade Banner Overlay on Chart */}
        {activeTrade && (
          <div className="absolute top-14 left-6 right-6 z-20 bg-gradient-to-r from-[#091b12]/95 via-[#0e1726]/95 to-[#1c090e]/95 border-2 border-amber-400/90 rounded-2xl p-3 backdrop-blur-md shadow-2xl flex items-center justify-between text-xs animate-pulse">
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-xl font-black text-white ${
                  activeTrade.type === 'BUY' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {activeTrade.type === 'BUY' ? '📈 BUY' : '📉 SELL'}
              </div>
              <div>
                <span className="text-zinc-300 font-bold block">
                  نرخی چوونەژوورەوە: <span className="font-mono text-amber-300">${activeTrade.entryPrice.toFixed(2)}</span>
                </span>
                <span className="text-[11px] text-zinc-400">
                  بڕ: <span className="font-mono text-emerald-400">{activeTrade.amount.toLocaleString()} IQD</span>
                </span>
              </div>
            </div>

            {/* Live PnL Status */}
            <div className="flex items-center gap-4">
              <div className="text-left">
                <span className="text-[10px] text-zinc-400 block font-mono">دۆخی ڕاستەوخۆ</span>
                {activeTrade.type === 'BUY' ? (
                  currentPrice > activeTrade.entryPrice ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> قازانج (IN MONEY)
                    </span>
                  ) : (
                    <span className="text-rose-400 font-bold flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> زەرەر (OUT MONEY)
                    </span>
                  )
                ) : currentPrice < activeTrade.entryPrice ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> قازانج (IN MONEY)
                  </span>
                ) : (
                  <span className="text-rose-400 font-bold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> زەرەر (OUT MONEY)
                  </span>
                )}
              </div>

              {/* Countdown Timer Badge */}
              <div className="bg-amber-500 text-zinc-950 font-mono font-black text-base px-3 py-1.5 rounded-xl border border-amber-300 shadow flex items-center gap-1.5">
                <Clock className="w-4 h-4 animate-spin" />
                <span>{activeTrade.remainingSeconds}s</span>
              </div>
            </div>
          </div>
        )}

        {/* Live Chart View Area */}
        {chartType === 'tradingview' ? (
          <div className="w-full h-[320px] rounded-xl border border-[#1b1b20] overflow-hidden bg-[#07070a]">
            <iframe
              title="TradingView Gold Real-time Live Chart"
              src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=OANDA%3AXAUUSD&interval=1&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=18181c&studies=%5B%5D&theme=dark&style=1&timezone=Etc%2FUTC&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=en&utm_source=localhost&utm_medium=widget&utm_campaign=chart&utm_term=OANDA%3AXAUUSD"
              className="w-full h-full border-none"
              allowFullScreen
            />
          </div>
        ) : (
          /* SVG Live Chart Rendering */
          <div className="w-full relative h-[220px] bg-[#07070a] rounded-xl border border-[#1b1b20] p-2 overflow-hidden">
            {/* Background Grid Lines */}
            <svg className="w-full h-full absolute inset-0 pointer-events-none opacity-20">
              <line x1="0" y1="25%" x2="100%" y2="25%" stroke="#3f3f46" strokeDasharray="4 4" />
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#3f3f46" strokeDasharray="4 4" />
              <line x1="0" y1="75%" x2="100%" y2="75%" stroke="#3f3f46" strokeDasharray="4 4" />
              <line x1="25%" y1="0" x2="25%" y2="100%" stroke="#3f3f46" strokeDasharray="4 4" />
              <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#3f3f46" strokeDasharray="4 4" />
              <line x1="75%" y1="0" x2="75%" y2="100%" stroke="#3f3f46" strokeDasharray="4 4" />
            </svg>

            {/* SVG Graph rendering */}
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full preserve-3d">
              {/* Active Trade Entry Dotted Line */}
              {activeTrade && (
                <g>
                  <line
                    x1="0"
                    y1={getY(activeTrade.entryPrice)}
                    x2={chartWidth}
                    y2={getY(activeTrade.entryPrice)}
                    stroke={activeTrade.type === 'BUY' ? '#10b981' : '#f43f5e'}
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  <rect
                    x="10"
                    y={getY(activeTrade.entryPrice) - 12}
                    width="130"
                    height="22"
                    rx="6"
                    fill={activeTrade.type === 'BUY' ? '#065f46' : '#881337'}
                    stroke="#fbbf24"
                    strokeWidth="1"
                  />
                  <text
                    x="16"
                    y={getY(activeTrade.entryPrice) + 3}
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    ENTRY: ${activeTrade.entryPrice.toFixed(2)}
                  </text>
                </g>
              )}

              {/* Candlestick Mode */}
              {chartType === 'candlestick' &&
                candles.map((c, idx) => {
                  const candleWidth = 12;
                  const gap = (chartWidth - 20) / candles.length;
                  const x = 10 + idx * gap;
                  const isGreen = c.close >= c.open;
                  const color = isGreen ? '#10b981' : '#f43f5e';

                  const openY = getY(c.open);
                  const closeY = getY(c.close);
                  const highY = getY(c.high);
                  const lowY = getY(c.low);

                  const topY = Math.min(openY, closeY);
                  const bodyHeight = Math.max(Math.abs(closeY - openY), 2);

                  return (
                    <g key={idx}>
                      {/* Wick */}
                      <line x1={x + candleWidth / 2} y1={highY} x2={x + candleWidth / 2} y2={lowY} stroke={color} strokeWidth="1.5" />
                      {/* Body */}
                      <rect
                        x={x}
                        y={topY}
                        width={candleWidth}
                        height={bodyHeight}
                        fill={color}
                        rx="2"
                        stroke={color}
                      />
                    </g>
                  );
                })}

              {/* Line Mode */}
              {chartType === 'line' && (
                <g>
                  <path
                    d={lineHistory
                      .map((val, i) => {
                        const x = 10 + i * ((chartWidth - 20) / (lineHistory.length - 1));
                        const y = getY(val);
                        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="3"
                  />
                  {/* Area Gradient */}
                  <path
                    d={`
                      ${lineHistory
                        .map((val, i) => {
                          const x = 10 + i * ((chartWidth - 20) / (lineHistory.length - 1));
                          const y = getY(val);
                          return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                        })
                        .join(' ')}
                      L ${chartWidth - 10} ${chartHeight} L 10 ${chartHeight} Z
                    `}
                    fill="url(#goldGradient)"
                    opacity="0.25"
                  />
                  <defs>
                    <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </g>
              )}

              {/* Current Price Point Indicator */}
              <circle
                cx={chartWidth - 15}
                cy={getY(currentPrice)}
                r="5"
                fill={currentPrice >= prevPrice ? '#10b981' : '#f43f5e'}
                className="animate-ping"
              />
              <circle
                cx={chartWidth - 15}
                cy={getY(currentPrice)}
                r="4"
                fill={currentPrice >= prevPrice ? '#10b981' : '#f43f5e'}
              />
            </svg>
          </div>
        )}
      </div>

      {/* 3. Trade Betting & Controls Panel */}
      <div className="bg-[#0e0e12] border border-amber-500/30 rounded-2xl p-4 shadow-2xl space-y-4">
        {/* Quick Amount Selector starting at 500 IQD */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-zinc-300 flex items-center gap-1.5">
              <CircleDollarSign className="w-4 h-4 text-amber-400" />
              <span>دیاریکردنی بڕی پارەی ترەید (کەمترین بڕ ٥٠٠ IQD):</span>
            </span>
            <span className="text-amber-400 font-mono text-sm bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {betAmount.toLocaleString()} IQD
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {presetBets.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  onBetChange(amt);
                  setCustomBetInput(amt.toString());
                }}
                className={`py-2 px-1 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  betAmount === amt
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 shadow-lg scale-105 border border-amber-300'
                    : 'bg-[#151518] hover:bg-amber-500/20 text-zinc-300 border border-[#27272a] hover:border-amber-400/50'
                }`}
              >
                {amt.toLocaleString()}
              </button>
            ))}
          </div>

          {/* Custom Bet Input */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs text-zinc-400 whitespace-nowrap">بڕی ترەیدی دڵخواز (IQD):</span>
            <input
              type="number"
              min="500"
              step="500"
              value={customBetInput}
              onChange={(e) => handleCustomBet(e.target.value)}
              placeholder="500"
              className="flex-1 bg-[#151518] border border-[#27272a] text-amber-400 font-mono font-bold px-3 py-1.5 rounded-xl text-xs outline-none focus:border-amber-500 text-left"
            />
          </div>
        </div>

        {/* Multiplier / Profit Highlight Badge */}
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-yellow-500/10 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-amber-300 font-bold">
            <Flame className="w-4 h-4 text-amber-400 fill-amber-400 animate-bounce" />
            <span>بازاڕی ئەلیکترۆنی ڕاستەوخۆی زێڕ:</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-500 text-zinc-950 font-black text-sm px-3 py-0.5 rounded-full shadow border border-amber-300">
              ترەیدکردنی ١٠ چرکەیی (10s Execution)
            </span>
            <span className="text-[11px] text-zinc-400 hidden sm:inline">
              (بڕی ترەید: {betAmount.toLocaleString()} IQD)
            </span>
          </div>
        </div>

        {/* ACTION BUTTONS (BUY & SELL) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* BUY BUTTON */}
          <button
            type="button"
            disabled={!!activeTrade}
            onClick={() => handlePlaceTrade('BUY')}
            className={`py-4 px-6 rounded-2xl font-black text-base sm:text-lg flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer border-2 ${
              activeTrade
                ? 'bg-zinc-800 text-zinc-500 border-zinc-700 cursor-not-allowed opacity-60'
                : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:opacity-95 text-white border-emerald-400 shadow-emerald-950/80 active:scale-95'
            }`}
          >
            <TrendingUp className="w-6 h-6 text-emerald-200" />
            <div className="flex flex-col items-start text-right leading-tight">
              <span>📈 کڕین (BUY / High)</span>
              <span className="text-[10px] font-normal text-emerald-100 opacity-90">پێشبینی بەرزبوونەوەی نرخ</span>
            </div>
          </button>

          {/* SELL BUTTON */}
          <button
            type="button"
            disabled={!!activeTrade}
            onClick={() => handlePlaceTrade('SELL')}
            className={`py-4 px-6 rounded-2xl font-black text-base sm:text-lg flex items-center justify-center gap-2 shadow-2xl transition-all cursor-pointer border-2 ${
              activeTrade
                ? 'bg-zinc-800 text-zinc-500 border-zinc-700 cursor-not-allowed opacity-60'
                : 'bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:opacity-95 text-white border-rose-400 shadow-rose-950/80 active:scale-95'
            }`}
          >
            <TrendingDown className="w-6 h-6 text-rose-200" />
            <div className="flex flex-col items-start text-right leading-tight">
              <span>📉 فرۆشتن (SELL / Low)</span>
              <span className="text-[10px] font-normal text-rose-100 opacity-90">پێشبینی دابەزینی نرخ</span>
            </div>
          </button>
        </div>
      </div>

      {/* 4. Recent Trade History Table */}
      {tradeHistory.length > 0 && (
        <div className="bg-[#0e0e12] border border-[#27272a] rounded-2xl p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-2 text-xs">
            <span className="font-bold text-zinc-200 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span>مێژووی ترەیدەکانی ئەم کاتەی تۆ</span>
            </span>
            <span className="text-[11px] text-zinc-500">{tradeHistory.length} ترەید</span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {tradeHistory.map((t) => (
              <div
                key={t.id}
                className="bg-[#141418] border border-[#27272a] rounded-xl p-2.5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded font-black text-[10px] ${
                      t.type === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {t.type === 'BUY' ? 'BUY 📈' : 'SELL 📉'}
                  </span>
                  <div className="text-right">
                    <span className="text-zinc-300 font-mono text-[11px] block">
                      ${t.entryPrice.toFixed(2)} ⬅️ ${t.exitPrice.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-zinc-500">{t.timestamp}</span>
                  </div>
                </div>

                <div className="text-left">
                  <span
                    className={`font-mono font-bold block ${
                      t.isWin ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {t.isWin ? `+${t.profit.toLocaleString()} IQD` : `-${t.amount.toLocaleString()} IQD`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
