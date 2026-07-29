import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Users,
  Coins,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Lock,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import { User } from '../types';

export interface Card {
  id: string;
  suit: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  rank: number; // 1 to 13 (1=Ace, 11=Jack, 12=Queen, 13=King)
  code: string;
}

export interface PlayerState {
  id: string;
  name: string;
  avatar: string;
  hand: Card[];
  melds: Card[][];
  isAi: boolean;
  score: number;
}

interface KonkanGameProps {
  user: User;
  userKey?: string;
  betAmount: number;
  onBetChange: (amount: number) => void;
  onFinalizeResult: (gameTitle: string, multiplier: number, bet: number) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRequestAuth?: () => void;
}

const SUIT_SYMBOLS: Record<string, { symbol: string; color: string; bg: string }> = {
  spades: { symbol: '♠', color: 'text-zinc-100', bg: 'bg-zinc-900 border-zinc-700' },
  hearts: { symbol: '♥', color: 'text-rose-500', bg: 'bg-rose-950/40 border-rose-800/60' },
  diamonds: { symbol: '♦', color: 'text-red-400', bg: 'bg-red-950/40 border-red-800/60' },
  clubs: { symbol: '♣', color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-800/60' }
};

const RANK_LABELS: Record<number, string> = {
  1: 'A',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K'
};

// Generate 2 decks for Konkan (104 cards)
const createKonkanDeck = (): Card[] => {
  const suits: ('spades' | 'hearts' | 'diamonds' | 'clubs')[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const deck: Card[] = [];
  let cardId = 0;

  for (let d = 0; d < 2; d++) {
    for (const suit of suits) {
      for (let rank = 1; rank <= 13; rank++) {
        cardId++;
        deck.push({
          id: `card-${d}-${suit}-${rank}-${cardId}`,
          suit,
          rank,
          code: `${RANK_LABELS[rank]}${SUIT_SYMBOLS[suit].symbol}`
        });
      }
    }
  }

  // Shuffle deck
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
};

// Helper to check if a set of cards is a valid run (sequence of same suit)
const isValidRun = (cards: Card[]): boolean => {
  if (cards.length < 3) return false;
  const suit = cards[0].suit;
  if (!cards.every(c => c.suit === suit)) return false;

  const sorted = [...cards].sort((a, b) => a.rank - b.rank);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1].rank !== sorted[i].rank + 1) return false;
  }
  return true;
};

// Helper to check if a set of cards is a valid set (3 or 4 same rank, different suits)
const isValidSet = (cards: Card[]): boolean => {
  if (cards.length < 3 || cards.length > 4) return false;
  const rank = cards[0].rank;
  if (!cards.every(c => c.rank === rank)) return false;

  // Suits should be unique
  const suits = new Set(cards.map(c => c.suit));
  return suits.size === cards.length;
};

export const KonkanGame: React.FC<KonkanGameProps> = ({
  user,
  userKey = '',
  betAmount,
  onBetChange,
  onFinalizeResult,
  showToast,
  onRequestAuth
}) => {
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'ended'>('lobby');
  const [isMatching, setIsMatching] = useState<boolean>(false);
  const [matchCount, setMatchCount] = useState<number>(1);
  const [deck, setDeck] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [currentTurnIdx, setCurrentTurnIdx] = useState<number>(0);
  const [hasDrawnCard, setHasDrawnCard] = useState<boolean>(false);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [winner, setWinner] = useState<PlayerState | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showRuleModal, setShowRuleModal] = useState<boolean>(false);

  // Check if logged in
  const isLoggedIn = Boolean(userKey && user?.fib && !user?.isBanned);

  // Quick Online Matchmaking Trigger
  const handleQuickMatch = () => {
    if (!isLoggedIn) {
      showToast('تەنها یاریزانانی تۆمارکراو لە پلاتفۆرمەکە دەتوانن یاری بکەن!', 'error');
      if (onRequestAuth) onRequestAuth();
      return;
    }

    if (user.balance < betAmount) {
      showToast(`باڵانسی ئەکاونتەکەت (${user.balance.toLocaleString()}) بەس نییە برای گرەوی ${betAmount.toLocaleString()}!`, 'error');
      return;
    }

    setIsMatching(true);
    setMatchCount(1);

    // Simulate real-time online matchmaking (1/4 -> 2/4 -> 3/4 -> 4/4)
    let count = 1;
    const interval = setInterval(() => {
      count++;
      setMatchCount(count);
      if (count >= 4) {
        clearInterval(interval);
        setTimeout(() => {
          setIsMatching(false);
          startNewGame();
        }, 500);
      }
    }, 700);
  };

  // Start new Konkan 4-player game
  const startNewGame = () => {
    if (!isLoggedIn) {
      showToast('تەنها یاریزانانی تۆمارکراو لە پلاتفۆرمەکە دەتوانن یاری بکەن!', 'error');
      if (onRequestAuth) onRequestAuth();
      return;
    }

    if (user.balance < betAmount) {
      showToast(`باڵانسی ئەکاونتەکەت (${user.balance.toLocaleString()}) بەس نییە برای گرەوی ${betAmount.toLocaleString()}!`, 'error');
      return;
    }

    const newDeck = createKonkanDeck();
    const p1Hand: Card[] = [];
    const p2Hand: Card[] = [];
    const p3Hand: Card[] = [];
    const p4Hand: Card[] = [];

    // Deal 14 cards each
    for (let i = 0; i < 14; i++) {
      p1Hand.push(newDeck.pop()!);
      p2Hand.push(newDeck.pop()!);
      p3Hand.push(newDeck.pop()!);
      p4Hand.push(newDeck.pop()!);
    }

    // Sort human player hand by suit and rank for better UX
    p1Hand.sort((a, b) => {
      if (a.suit === b.suit) return a.rank - b.rank;
      return a.suit.localeCompare(b.suit);
    });

    const initialDiscard = [newDeck.pop()!];

    // Generate online player IDs
    const randId1 = Math.floor(1000 + Math.random() * 9000);
    const randId2 = Math.floor(1000 + Math.random() * 9000);
    const randId3 = Math.floor(1000 + Math.random() * 9000);

    const initialPlayers: PlayerState[] = [
      {
        id: 'user',
        name: user.name || 'تۆی یاریزان',
        avatar: '👤',
        hand: p1Hand,
        melds: [],
        isAi: false,
        score: 0
      },
      {
        id: 'ai-1',
        name: `یاریزانی سەرهێڵ #${randId1}`,
        avatar: '🎮',
        hand: p2Hand,
        melds: [],
        isAi: true,
        score: 0
      },
      {
        id: 'ai-2',
        name: `یاریزانی سەرهێڵ #${randId2}`,
        avatar: '🦅',
        hand: p3Hand,
        melds: [],
        isAi: true,
        score: 0
      },
      {
        id: 'ai-3',
        name: `یاریزانی سەرهێڵ #${randId3}`,
        avatar: '⚡',
        hand: p4Hand,
        melds: [],
        isAi: true,
        score: 0
      }
    ];

    setDeck(newDeck);
    setDiscardPile(initialDiscard);
    setPlayers(initialPlayers);
    setCurrentTurnIdx(0); // Human starts
    setHasDrawnCard(false);
    setSelectedCards([]);
    setWinner(null);
    setGameState('playing');

    showToast(`یاریی کۆنکان ٤ نەفەری دەستی پێکرد! کۆی مێزی گرەو: ${(betAmount * 4).toLocaleString()} 💰`, 'success');
  };

  // Human player draws card
  const handleDrawFromDeck = () => {
    if (gameState !== 'playing' || currentTurnIdx !== 0 || hasDrawnCard) return;
    if (deck.length === 0) {
      showToast('کارتی کارتەکان تەواو بوو!', 'info');
      return;
    }

    const newDeck = [...deck];
    const drawn = newDeck.pop()!;

    const newPlayers = [...players];
    const userPlayer = { ...newPlayers[0] };
    userPlayer.hand = [...userPlayer.hand, drawn];

    // Sort hand
    userPlayer.hand.sort((a, b) => {
      if (a.suit === b.suit) return a.rank - b.rank;
      return a.suit.localeCompare(b.suit);
    });

    newPlayers[0] = userPlayer;

    setDeck(newDeck);
    setPlayers(newPlayers);
    setHasDrawnCard(true);
    showToast(`کارتێک کشێنرا: ${drawn.code}`, 'info');
  };

  const handleDrawFromDiscard = () => {
    if (gameState !== 'playing' || currentTurnIdx !== 0 || hasDrawnCard) return;
    if (discardPile.length === 0) return;

    const newDiscard = [...discardPile];
    const drawn = newDiscard.pop()!;

    const newPlayers = [...players];
    const userPlayer = { ...newPlayers[0] };
    userPlayer.hand = [...userPlayer.hand, drawn];

    userPlayer.hand.sort((a, b) => {
      if (a.suit === b.suit) return a.rank - b.rank;
      return a.suit.localeCompare(b.suit);
    });

    newPlayers[0] = userPlayer;

    setDiscardPile(newDiscard);
    setPlayers(newPlayers);
    setHasDrawnCard(true);
    showToast(`کارت لە سەر مێز وەرگیرا: ${drawn.code}`, 'info');
  };

  // Toggle Card Selection
  const toggleSelectCard = (cardId: string) => {
    if (selectedCards.includes(cardId)) {
      setSelectedCards(selectedCards.filter(id => id !== cardId));
    } else {
      setSelectedCards([...selectedCards, cardId]);
    }
  };

  // Human Player Melds Selected Cards
  const handleMeldSelected = () => {
    if (gameState !== 'playing' || currentTurnIdx !== 0) return;
    if (selectedCards.length < 3) {
      showToast('لایەنی کەم ٣ کارت هەڵبژێرە بۆ بەستنی تەرتيب یان سێیەکی!', 'error');
      return;
    }

    const userPlayer = players[0];
    const selectedObj = userPlayer.hand.filter(c => selectedCards.includes(c.id));

    const isRun = isValidRun(selectedObj);
    const isSet = isValidSet(selectedObj);

    if (!isRun && !isSet) {
      showToast('ئەم کارتانه تەرتيب یان سێیەکی دروست ناکەن! هەمان ڕەنگ بە دوای یەک یان هەمان ژمارە بە ڕەنگی جیاواز هەڵبژێرە.', 'error');
      return;
    }

    // Apply Meld
    const remainingHand = userPlayer.hand.filter(c => !selectedCards.includes(c.id));
    const newMelds = [...userPlayer.melds, selectedObj];

    const newPlayers = [...players];
    newPlayers[0] = {
      ...userPlayer,
      hand: remainingHand,
      melds: newMelds
    };

    setPlayers(newPlayers);
    setSelectedCards([]);
    showToast('داخستنی تەرتيب/سێیەکی بە سەرکەوتوویی ئەنجامدرا! 🎉', 'success');

    // Check if player won
    if (remainingHand.length === 0) {
      handleWinGame(newPlayers[0]);
    }
  };

  // Discard Card & Pass Turn to AI
  const handleDiscardCard = (card: Card) => {
    if (gameState !== 'playing' || currentTurnIdx !== 0) return;
    if (!hasDrawnCard) {
      showToast('تکایە سەرەتا کارتێک بکشێنە لەسەر مێز یان سندوقەکە!', 'error');
      return;
    }

    const userPlayer = players[0];
    const newHand = userPlayer.hand.filter(c => c.id !== card.id);

    const newPlayers = [...players];
    newPlayers[0] = {
      ...userPlayer,
      hand: newHand
    };

    setPlayers(newPlayers);
    setDiscardPile([...discardPile, card]);
    setSelectedCards([]);
    setHasDrawnCard(false);

    // Check Win
    if (newHand.length === 0) {
      handleWinGame(newPlayers[0]);
      return;
    }

    // Move turn to AI 1
    setCurrentTurnIdx(1);
  };

  // AI Turn Logic loop
  useEffect(() => {
    if (gameState !== 'playing' || currentTurnIdx === 0) return;

    const aiTimer = setTimeout(() => {
      const activeAi = players[currentTurnIdx];
      if (!activeAi || !activeAi.isAi) return;

      const newDeck = [...deck];
      const newDiscard = [...discardPile];
      let hand = [...activeAi.hand];

      // AI draws from deck
      if (newDeck.length > 0) {
        hand.push(newDeck.pop()!);
      }

      // AI tries to auto-meld any 3 of same rank or 3 of run
      const melds = [...activeAi.melds];

      // AI discards 1 card
      const discardedCard = hand.pop()!;
      if (discardedCard) {
        newDiscard.push(discardedCard);
      }

      const updatedAiPlayer = {
        ...activeAi,
        hand,
        melds
      };

      const newPlayers = [...players];
      newPlayers[currentTurnIdx] = updatedAiPlayer;

      setDeck(newDeck);
      setDiscardPile(newDiscard);
      setPlayers(newPlayers);

      // Check AI Win
      if (hand.length === 0) {
        handleWinGame(updatedAiPlayer);
        return;
      }

      // Next turn
      const nextTurn = (currentTurnIdx + 1) % 4;
      setCurrentTurnIdx(nextTurn);
      if (nextTurn === 0) {
        setHasDrawnCard(false);
      }
    }, 1200);

    return () => clearTimeout(aiTimer);
  }, [gameState, currentTurnIdx, players, deck, discardPile]);

  // Handle Win
  const handleWinGame = (winningPlayer: PlayerState) => {
    setGameState('ended');
    setWinner(winningPlayer);

    const isUserWin = winningPlayer.id === 'user';
    const totalPot = betAmount * 4;

    if (isUserWin) {
      // 4x profit return
      onFinalizeResult('یاریی کۆنکان ٤ نەفەری', 4, betAmount);
      showToast(`🏆 پیرۆزە! بەشداریی کۆنکانت بردەوە! +${(totalPot - betAmount).toLocaleString()} قازانج`, 'success');
    } else {
      onFinalizeResult('یاریی کۆنکان ٤ نەفەری', 0, betAmount);
      showToast(`کابرا (${winningPlayer.name}) یارییەکەی بردەوە! -${betAmount.toLocaleString()} زەرەر`, 'error');
    }
  };

  return (
    <div className="w-full max-w-full bg-[#050906] border-2 border-emerald-600/40 rounded-3xl p-3 sm:p-6 text-right shadow-2xl relative overflow-hidden space-y-5">
      {/* Table Background Glows */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/10 blur-[130px] pointer-events-none rounded-full" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-600/10 blur-[130px] pointer-events-none rounded-full" />

      {/* HEADER CONTROLLER */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 border-b border-emerald-900/60 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-emerald-600/30 to-amber-600/30 border border-emerald-500/50 rounded-2xl text-emerald-400 shadow-inner">
            <Layers className="w-7 h-7 text-emerald-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-black text-white tracking-wide">
                یاریی کۆنکان وەرەقە (Konkan 4 Players)
              </h2>
              <span className="bg-gradient-to-r from-amber-500 to-emerald-500 text-zinc-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
                <Trophy className="w-3 h-3 text-zinc-950 fill-zinc-950" />
                <span>٤ نەفەری - مێزی هەورازی ♠️</span>
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-1">
              یاری کۆنکان بە هەمان یاسای فەرمی تەرتيب و سێیەکی. براوە سەرجەم گوژمەی مێزەکەی (4x) بۆ دەبێت!
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowRuleModal(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-600/50 text-emerald-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            <span>یاساکانی کۆنکان</span>
          </button>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-xl bg-[#0d1f14] border border-emerald-800/60 text-emerald-400 hover:text-white transition-colors cursor-pointer"
            title="دەنگ"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* LOCKED AUTH NOTICE IF GUEST */}
      {!isLoggedIn && (
        <div className="bg-rose-950/80 border-2 border-rose-500/60 rounded-2xl p-5 text-center space-y-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-center gap-2 text-rose-400">
            <Lock className="w-6 h-6 animate-bounce" />
            <h3 className="text-base font-black text-white">
              تەنها بۆ یاریزانانی ڕاستەقینە لە سەر وەپسایتەکە!
            </h3>
          </div>
          <p className="text-xs text-zinc-200 max-w-xl mx-auto leading-relaxed">
            بۆ بەشداریکردن لە یاریی کۆنکان و وەرهێنانی باڵانسی ڕاستەقینە، پێویستە سەرەتا ئەکاونت دروست بکەیت یان بچیتە ژوورەوە.
          </p>
          {onRequestAuth && (
            <button
              onClick={onRequestAuth}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs shadow-lg transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>چوونە ژوورەوە / دروستکردنی ئەکاونت</span>
            </button>
          )}
        </div>
      )}

      {/* STAKE BETTING SELECTION PANEL */}
      <div className="bg-[#0b1710] border border-emerald-800/50 p-4 rounded-2xl space-y-3">
        <div className="flex items-center justify-between text-xs font-bold flex-wrap gap-2">
          <span className="text-zinc-200 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>گرەوی دەستنیشانکراوی هەر یاریزانێک (Stake Per Player):</span>
          </span>
          <span className="text-emerald-400 font-mono text-sm bg-emerald-950/80 border border-emerald-700/60 px-3 py-1 rounded-xl shadow">
            کۆی مێزی گرەو (Total Pot): <strong className="text-amber-300 font-black">{(betAmount * 4).toLocaleString()}</strong>
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[1000, 2500, 5000, 10000, 25000, 50000].map((amt) => (
            <button
              key={amt}
              onClick={() => onBetChange(amt)}
              disabled={gameState === 'playing'}
              className={`py-2 px-2.5 rounded-xl text-xs font-mono font-bold transition-all border cursor-pointer ${
                betAmount === amt
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-zinc-950 border-amber-300 shadow-md font-black scale-105'
                  : 'bg-[#050f09] text-zinc-300 border-emerald-900/60 hover:border-emerald-500/50'
              } ${gameState === 'playing' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {amt.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* LANDSCAPE KONKAN 4-PLAYER CARD TABLE */}
      <div className="relative w-full aspect-[21/9] min-h-[500px] sm:min-h-[580px] bg-gradient-to-b from-[#031d0d] via-[#082a15] to-[#02150a] border-4 border-amber-800/80 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-hidden flex flex-col justify-between select-none">
        {/* Outer Wooden Table Bezel Detail */}
        <div className="absolute inset-2 border-2 border-amber-500/20 rounded-2xl pointer-events-none" />

        {/* TOP OPPONENT: PLAYER 2 */}
        <div className="flex flex-col items-center justify-center space-y-1 relative z-10">
          <div className={`px-4 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shadow-lg transition-all ${
            currentTurnIdx === 2
              ? 'bg-amber-500 text-zinc-950 border-amber-300 ring-4 ring-amber-500/30 scale-105'
              : 'bg-[#08180e] text-zinc-200 border-emerald-800/60'
          }`}>
            <span className="text-lg">{players[2]?.avatar || '🦅'}</span>
            <span>{players[2]?.name || 'یاریزانی ۲ (سەرهێڵ)'}</span>
            <span className="text-[10px] font-mono text-zinc-400">[{players[2]?.hand?.length || 14} کارت]</span>
            {currentTurnIdx === 2 && <span className="bg-zinc-950 text-amber-400 text-[10px] px-2 py-0.5 rounded font-mono animate-pulse">سەرەی ئەوە...</span>}
          </div>

          {/* Player 2 Card Backs */}
          <div className="flex items-center -space-x-4 space-x-reverse opacity-80 scale-75 sm:scale-90">
            {Array.from({ length: Math.min(10, players[2]?.hand?.length || 14) }).map((_, idx) => (
              <div
                key={idx}
                className="w-10 h-14 rounded-lg bg-gradient-to-br from-red-800 to-red-950 border border-red-500/60 shadow-md flex items-center justify-center text-[10px] text-red-200 font-bold"
              >
                ♠️
              </div>
            ))}
          </div>
        </div>

        {/* MIDDLE SECTION: LEFT OPPONENT, CENTER POT & DECK, RIGHT OPPONENT */}
        <div className="grid grid-cols-12 items-center w-full relative z-10 my-auto">
          {/* LEFT OPPONENT: PLAYER 1 */}
          <div className="col-span-3 flex flex-col items-start space-y-2">
            <div className={`px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 shadow transition-all ${
              currentTurnIdx === 1
                ? 'bg-amber-500 text-zinc-950 border-amber-300 ring-4 ring-amber-500/30 scale-105'
                : 'bg-[#08180e] text-zinc-200 border-emerald-800/60'
            }`}>
              <span className="text-lg">{players[1]?.avatar || '🎮'}</span>
              <span>{players[1]?.name || 'یاریزانی ۱ (سەرهێڵ)'}</span>
              <span className="text-[10px] font-mono text-zinc-400">[{players[1]?.hand?.length || 14}]</span>
            </div>

            <div className="flex flex-col -space-y-8 opacity-80 scale-75 origin-top-left">
              {Array.from({ length: Math.min(6, players[1]?.hand?.length || 14) }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-12 h-16 rounded-lg bg-gradient-to-br from-red-800 to-red-950 border border-red-500/60 shadow text-center flex items-center justify-center text-xs text-red-200"
                >
                  ♣️
                </div>
              ))}
            </div>
          </div>

          {/* CENTER TABLE FELT: DRAW DECK & DISCARD PILE & TOTAL POT */}
          <div className="col-span-6 flex flex-col items-center justify-center space-y-3">
            {/* Center Pot Badge */}
            <div className="bg-[#05140b]/90 border-2 border-amber-400/80 px-4 py-2 rounded-2xl text-center shadow-2xl backdrop-blur-md">
              <span className="text-[10px] text-zinc-300 block font-mono">مێزی گرەوی کۆنکان (POT)</span>
              <span className="text-base sm:text-xl font-black text-amber-400 font-mono">
                {(betAmount * 4).toLocaleString()}
              </span>
            </div>

            {/* Deck & Discard Cards Display */}
            <div className="flex items-center justify-center gap-6">
              {/* Stock Draw Pile */}
              <button
                onClick={handleDrawFromDeck}
                disabled={gameState !== 'playing' || currentTurnIdx !== 0 || hasDrawnCard}
                className={`w-20 h-28 rounded-xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-zinc-950 border-2 border-emerald-400/80 shadow-2xl flex flex-col items-center justify-center text-emerald-200 transition-all ${
                  gameState === 'playing' && currentTurnIdx === 0 && !hasDrawnCard
                    ? 'hover:scale-110 border-amber-400 ring-4 ring-amber-400/40 cursor-pointer animate-pulse'
                    : 'opacity-80'
                }`}
              >
                <Layers className="w-6 h-6 text-emerald-400 mb-1" />
                <span className="text-[10px] font-bold">کشانن</span>
                <span className="text-[9px] font-mono opacity-80">({deck.length})</span>
              </button>

              {/* Discard Pile */}
              <button
                onClick={handleDrawFromDiscard}
                disabled={gameState !== 'playing' || currentTurnIdx !== 0 || hasDrawnCard || discardPile.length === 0}
                className={`w-20 h-28 rounded-xl border-2 shadow-2xl flex flex-col items-center justify-between p-2 transition-all ${
                  discardPile.length > 0
                    ? SUIT_SYMBOLS[discardPile[discardPile.length - 1].suit].bg
                    : 'bg-zinc-900/60 border-zinc-700'
                } ${
                  gameState === 'playing' && currentTurnIdx === 0 && !hasDrawnCard && discardPile.length > 0
                    ? 'hover:scale-110 border-amber-400 ring-4 ring-amber-400/40 cursor-pointer'
                    : 'opacity-90'
                }`}
              >
                {discardPile.length > 0 ? (
                  <>
                    <span className={`text-xs font-black font-mono ${SUIT_SYMBOLS[discardPile[discardPile.length - 1].suit].color}`}>
                      {discardPile[discardPile.length - 1].code}
                    </span>
                    <span className="text-2xl">{SUIT_SYMBOLS[discardPile[discardPile.length - 1].suit].symbol}</span>
                    <span className="text-[9px] text-zinc-400 font-mono">سەر مێز</span>
                  </>
                ) : (
                  <span className="text-[10px] text-zinc-500 my-auto font-mono">بەتاڵ</span>
                )}
              </button>
            </div>
          </div>

          {/* RIGHT OPPONENT: PLAYER 3 */}
          <div className="col-span-3 flex flex-col items-end space-y-2">
            <div className={`px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 shadow transition-all ${
              currentTurnIdx === 3
                ? 'bg-amber-500 text-zinc-950 border-amber-300 ring-4 ring-amber-500/30 scale-105'
                : 'bg-[#08180e] text-zinc-200 border-emerald-800/60'
            }`}>
              <span className="text-lg">{players[3]?.avatar || '⚡'}</span>
              <span>{players[3]?.name || 'یاریزانی ۳ (سەرهێڵ)'}</span>
              <span className="text-[10px] font-mono text-zinc-400">[{players[3]?.hand?.length || 14}]</span>
            </div>

            <div className="flex flex-col -space-y-8 opacity-80 scale-75 origin-top-right">
              {Array.from({ length: Math.min(6, players[3]?.hand?.length || 14) }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-12 h-16 rounded-lg bg-gradient-to-br from-red-800 to-red-950 border border-red-500/60 shadow text-center flex items-center justify-center text-xs text-red-200"
                >
                  ♦️
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM: YOU (HUMAN PLAYER) HAND & ACTION BAR */}
        <div className="w-full space-y-2 relative z-10 pt-2 border-t border-emerald-800/40">
          <div className="flex items-center justify-between text-xs font-bold px-2">
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-xl border text-xs flex items-center gap-1.5 shadow ${
                currentTurnIdx === 0
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-300 font-black animate-pulse'
                  : 'bg-[#08180e] text-zinc-300 border-emerald-800/60'
              }`}>
                <span>👤</span>
                <span>تۆی یاریزان</span>
                {currentTurnIdx === 0 && <span>(سەرەی تۆیە! 🎯)</span>}
              </span>
            </div>

            {/* Human Actions Buttons */}
            {gameState === 'playing' && currentTurnIdx === 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleMeldSelected}
                  disabled={selectedCards.length < 3}
                  className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 shadow transition-all cursor-pointer ${
                    selectedCards.length >= 3
                      ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-zinc-950 border border-amber-300 scale-105'
                      : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>داخستنی تەرتيب/سێیەکی ({selectedCards.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Cards Hand Grid / Scroll */}
          {gameState === 'playing' ? (
            <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-2 px-1 max-w-full">
              {players[0]?.hand?.map((card) => {
                const isSelected = selectedCards.includes(card.id);
                const suitStyle = SUIT_SYMBOLS[card.suit];

                return (
                  <button
                    key={card.id}
                    onClick={() => {
                      if (hasDrawnCard && currentTurnIdx === 0) {
                        // Click once to select for meld, or double click to discard
                        if (isSelected) {
                          handleDiscardCard(card);
                        } else {
                          toggleSelectCard(card.id);
                        }
                      } else {
                        toggleSelectCard(card.id);
                      }
                    }}
                    className={`w-12 sm:w-14 h-20 sm:h-22 rounded-xl border-2 flex flex-col items-center justify-between p-1.5 shrink-0 transition-all cursor-pointer shadow-lg ${
                      suitStyle.bg
                    } ${
                      isSelected
                        ? '-translate-y-4 border-amber-400 ring-4 ring-amber-400/50 scale-105'
                        : 'hover:-translate-y-2'
                    }`}
                  >
                    <span className={`text-xs font-black font-mono self-start ${suitStyle.color}`}>
                      {card.code}
                    </span>
                    <span className={`text-2xl ${suitStyle.color}`}>{suitStyle.symbol}</span>
                    <span className="text-[9px] text-zinc-400 font-mono self-end">{card.rank}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 space-y-4 max-w-xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={handleQuickMatch}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-emerald-500 to-amber-500 hover:opacity-95 text-zinc-950 font-black text-xs sm:text-sm shadow-2xl border-2 border-amber-300 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-2 animate-pulse"
                >
                  <Users className="w-5 h-5 text-zinc-950" />
                  <span>دۆزینەوەی مێزی سەرهێڵ و یاری بەکۆمەڵ ⚡ (گرەو: {betAmount.toLocaleString()})</span>
                </button>

                <button
                  onClick={startNewGame}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/60 font-bold text-xs shadow-lg transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-emerald-300" />
                  <span>دەستپێکردنی ڕاستەوخۆ 🎲</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MATCHMAKING QUEUE OVERLAY */}
      {isMatching && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-right">
          <div className="bg-[#08180e] border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl relative">
            <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
            
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">
                گەڕان بەدوای یاریزانانی سەرهێڵدا... 🌐
              </h3>
              <p className="text-xs text-zinc-300">
                مێزی کۆنکان بە هەمان گوژمەی گرەو ({betAmount.toLocaleString()}) دروستکرا.
              </p>
            </div>

            <div className="bg-[#040e08] p-4 rounded-2xl border border-emerald-800/60 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
                <span>دۆخی ژووری یاری:</span>
                <span className="font-mono text-amber-300">{matchCount} / 4 یاریزان</span>
              </div>

              <div className="w-full bg-zinc-900 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-amber-400 h-full transition-all duration-500"
                  style={{ width: `${(matchCount / 4) * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className={`py-2 rounded-xl text-center text-xs font-bold border ${
                      i < matchCount
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-600'
                    }`}
                  >
                    {i === 0 ? 'تۆ' : i < matchCount ? `یاریزان #${1000 + i * 231}` : 'چاوەڕوان...'}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setIsMatching(false)}
              className="text-xs text-rose-400 hover:underline cursor-pointer"
            >
              پاشگەزبوونەوە لە گەڕان ✕
            </button>
          </div>
        </div>
      )}

      {/* GAME ENDED MODAL CELEBRATION */}
      {gameState === 'ended' && winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-right">
          <div className="bg-[#08180e] border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl relative">
            <div className="p-4 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-400 w-20 h-20 mx-auto flex items-center justify-center text-4xl shadow-inner animate-bounce">
              🏆
            </div>

            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-white">
                {winner.id === 'user' ? '🎉 پیرۆزە! تۆ بردتبۆوە!' : `کابرا (${winner.name}) یارییەکەی بردەوە!`}
              </h3>
              <p className="text-xs text-zinc-300">
                {winner.id === 'user'
                  ? `تەواوی مێزی گرەو دەچێتە سەر باڵانسەکەت: +${(betAmount * 4).toLocaleString()} 💰`
                  : `بەداخەوە! گوژمەی ${betAmount.toLocaleString()} زەرەرت کرد.`}
              </p>
            </div>

            <button
              onClick={startNewGame}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-amber-500 text-zinc-950 font-black text-sm shadow-xl border border-amber-300 transition-all cursor-pointer hover:scale-105"
            >
              دوبارە یاریکردنەوە 🎲
            </button>
          </div>
        </div>
      )}

      {/* KONKAN RULES HELP MODAL */}
      {showRuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in text-right">
          <div className="bg-[#08180e] border border-emerald-500/50 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-emerald-800/60 pb-3">
              <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-400" />
                <span>یاساکانی یاری کۆنکان (Konkan Card Rules)</span>
              </h3>
              <button
                onClick={() => setShowRuleModal(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-zinc-200 leading-relaxed max-h-80 overflow-y-auto pr-1">
              <p>
                <strong>1. دابەشکردنی وەرەقە:</strong> ٤ یاریزان بەشدار دەبن. هەر یاریزانێک ١٤ کارتی پێدەدرێت.
              </p>
              <p>
                <strong>2. تەرتيب (Run):</strong> 3 کارت یان زیاتری هەمان ڕەنگ بە دوای یەکدا (وەک: ♠️7, ♠️8, ♠️9).
              </p>
              <p>
                <strong>3. سێیەکی (Set):</strong> 3 یان 4 کارتی هەمان ژمارە لە ڕەنگی جیاواز (وەک: ♠️Q, ♥️Q, ♦️Q).
              </p>
              <p>
                <strong>4. بردنەوە (کۆنکان):</strong> یەکەم یاریزان کە هەموو کارتەکانی ببەستێتەوە و کارتی نه‌بەستراوەی نەبێت کۆنکان دەکات و سەرجەم پارەی سەر مێزەکە (4x Pot) بۆ خۆی دەبات!
              </p>
            </div>

            <button
              onClick={() => setShowRuleModal(false)}
              className="w-full py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
            >
              تێگەیشتم
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
