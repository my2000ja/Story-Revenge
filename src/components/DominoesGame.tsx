import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Users,
  Coins,
  Play,
  RotateCcw,
  Sparkles,
  HelpCircle,
  Lock,
  Volume2,
  VolumeX,
  Grid
} from 'lucide-react';
import { User } from '../types';

export interface DominoTile {
  id: string;
  left: number; // 0 to 6
  right: number; // 0 to 6
}

export interface DominoPlayer {
  id: string;
  name: string;
  avatar: string;
  hand: DominoTile[];
  isAi: boolean;
  score: number;
}

export interface PlacedTile {
  tile: DominoTile;
  orientation: 'horizontal' | 'vertical';
  isDouble: boolean;
}

interface DominoesGameProps {
  user: User;
  userKey?: string;
  betAmount: number;
  onBetChange: (amount: number) => void;
  onFinalizeResult: (gameTitle: string, multiplier: number, bet: number) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRequestAuth?: () => void;
}

// Create 28 standard domino tiles (0-0 to 6-6)
const createDominoSet = (): DominoTile[] => {
  const set: DominoTile[] = [];
  let id = 0;
  for (let l = 0; l <= 6; l++) {
    for (let r = l; r <= 6; r++) {
      id++;
      set.push({
        id: `tile-${l}-${r}-${id}`,
        left: l,
        right: r
      });
    }
  }

  // Shuffle
  for (let i = set.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [set[i], set[j]] = [set[j], set[i]];
  }

  return set;
};

// Render Pip Dots for Domino faces (0 to 6)
const PipDots: React.FC<{ count: number }> = ({ count }) => {
  if (count === 0) return <div className="w-full h-full" />;

  const dotPos: Record<number, string[]> = {
    1: ['col-start-2 row-start-2'],
    2: ['col-start-1 row-start-1', 'col-start-3 row-start-3'],
    3: ['col-start-1 row-start-1', 'col-start-2 row-start-2', 'col-start-3 row-start-3'],
    4: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
    5: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-2 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
    6: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-2', 'col-start-3 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3']
  };

  return (
    <div className="grid grid-cols-3 grid-rows-3 gap-0.5 w-full h-full p-1 items-center justify-items-center">
      {dotPos[count]?.map((pos, idx) => (
        <div key={idx} className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-zinc-950 shadow-inner ${pos}`} />
      ))}
    </div>
  );
};

export const DominoesGame: React.FC<DominoesGameProps> = ({
  user,
  userKey = '',
  betAmount,
  onBetChange,
  onFinalizeResult,
  showToast,
  onRequestAuth
}) => {
  const [mode, setMode] = useState<2 | 4>(2); // 2 players or 4 players
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'ended'>('lobby');
  const [isMatching, setIsMatching] = useState<boolean>(false);
  const [matchCount, setMatchCount] = useState<number>(1);
  const [boneyard, setBoneyard] = useState<DominoTile[]>([]);
  const [boardChain, setBoardChain] = useState<PlacedTile[]>([]);
  const [leftOpenPip, setLeftOpenPip] = useState<number | null>(null);
  const [rightOpenPip, setRightOpenPip] = useState<number | null>(null);
  const [players, setPlayers] = useState<DominoPlayer[]>([]);
  const [currentTurnIdx, setCurrentTurnIdx] = useState<number>(0);
  const [selectedTile, setSelectedTile] = useState<DominoTile | null>(null);
  const [winner, setWinner] = useState<DominoPlayer | null>(null);
  const [showRuleModal, setShowRuleModal] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const isLoggedIn = Boolean(userKey && user?.fib && !user?.isBanned);

  // Quick Online Matchmaking Trigger
  const handleQuickMatch = () => {
    if (!isLoggedIn) {
      showToast('تەنها یاریزانانی تۆمارکراو لە پلاتفۆرمەکە دەتوانن یاری دۆمینە بکەن!', 'error');
      if (onRequestAuth) onRequestAuth();
      return;
    }

    if (user.balance < betAmount) {
      showToast(`باڵانسی ئەکاونتەکەت (${user.balance.toLocaleString()}) بەس نییە برای گرەوی ${betAmount.toLocaleString()}!`, 'error');
      return;
    }

    setIsMatching(true);
    setMatchCount(1);

    let count = 1;
    const interval = setInterval(() => {
      count++;
      setMatchCount(count);
      if (count >= mode) {
        clearInterval(interval);
        setTimeout(() => {
          setIsMatching(false);
          startNewMatch();
        }, 500);
      }
    }, 700);
  };

  // Start new Domino match
  const startNewMatch = () => {
    if (!isLoggedIn) {
      showToast('تەنها یاریزانانی تۆمارکراو لە پلاتفۆرمەکە دەتوانن یاری دۆمینە بکەن!', 'error');
      if (onRequestAuth) onRequestAuth();
      return;
    }

    if (user.balance < betAmount) {
      showToast(`باڵانسی ئەکاونتەکەت (${user.balance.toLocaleString()}) بەس نییە برای گرەوی ${betAmount.toLocaleString()}!`, 'error');
      return;
    }

    const set = createDominoSet();
    const p1Hand: DominoTile[] = [];
    const p2Hand: DominoTile[] = [];
    const p3Hand: DominoTile[] = [];
    const p4Hand: DominoTile[] = [];

    // 7 tiles each
    for (let i = 0; i < 7; i++) {
      p1Hand.push(set.pop()!);
      p2Hand.push(set.pop()!);
      if (mode === 4) {
        p3Hand.push(set.pop()!);
        p4Hand.push(set.pop()!);
      }
    }

    const r1 = Math.floor(1000 + Math.random() * 9000);
    const r2 = Math.floor(1000 + Math.random() * 9000);
    const r3 = Math.floor(1000 + Math.random() * 9000);

    const initialPlayers: DominoPlayer[] = [
      {
        id: 'user',
        name: user.name || 'تۆی یاریزان',
        avatar: '👤',
        hand: p1Hand,
        isAi: false,
        score: 0
      },
      {
        id: 'ai-1',
        name: `یاریزانی سەرهێڵ #${r1}`,
        avatar: '🎮',
        hand: p2Hand,
        isAi: true,
        score: 0
      }
    ];

    if (mode === 4) {
      initialPlayers.push(
        {
          id: 'ai-2',
          name: `یاریزانی سەرهێڵ #${r2}`,
          avatar: '🦅',
          hand: p3Hand,
          isAi: true,
          score: 0
        },
        {
          id: 'ai-3',
          name: `یاریزانی سەرهێڵ #${r3}`,
          avatar: '⚡',
          hand: p4Hand,
          isAi: true,
          score: 0
        }
      );
    }

    setBoneyard(set);
    setBoardChain([]);
    setLeftOpenPip(null);
    setRightOpenPip(null);
    setPlayers(initialPlayers);
    setCurrentTurnIdx(0);
    setSelectedTile(null);
    setWinner(null);
    setGameState('playing');

    showToast(`یاریی دۆمینە (${mode} یاریزان) دەستی پێکرد! کۆی مێزی گرەو: ${(betAmount * mode).toLocaleString()} 🀄`, 'success');
  };

  // Helper to check if a tile can be placed on left or right
  const canPlayTile = (tile: DominoTile, openLeft: number | null, openRight: number | null): { left: boolean; right: boolean } => {
    if (openLeft === null && openRight === null) {
      return { left: true, right: true }; // First tile can be placed anywhere
    }
    const leftMatch = openLeft !== null && (tile.left === openLeft || tile.right === openLeft);
    const rightMatch = openRight !== null && (tile.left === openRight || tile.right === openRight);
    return { left: leftMatch, right: rightMatch };
  };

  // Human Player places tile on Board
  const playTileOnBoard = (tile: DominoTile, side: 'left' | 'right') => {
    if (gameState !== 'playing' || currentTurnIdx !== 0) return;

    const { left: canLeft, right: canRight } = canPlayTile(tile, leftOpenPip, rightOpenPip);

    if (side === 'left' && !canLeft) {
      showToast('ئەم بەردە لەلای چەپدا ناگونجێت!', 'error');
      return;
    }
    if (side === 'right' && !canRight) {
      showToast('ئەم بەردە لەلای ڕاستدا ناگونجێت!', 'error');
      return;
    }

    // Orient tile correctly
    let placedLeftVal = tile.left;
    let placedRightVal = tile.right;

    if (leftOpenPip === null && rightOpenPip === null) {
      // First tile on empty board
      setLeftOpenPip(tile.left);
      setRightOpenPip(tile.right);
    } else if (side === 'left') {
      if (tile.right === leftOpenPip) {
        placedLeftVal = tile.left;
        placedRightVal = tile.right;
      } else {
        placedLeftVal = tile.right;
        placedRightVal = tile.left;
      }
      setLeftOpenPip(placedLeftVal);
    } else {
      // side === 'right'
      if (tile.left === rightOpenPip) {
        placedLeftVal = tile.left;
        placedRightVal = tile.right;
      } else {
        placedLeftVal = tile.right;
        placedRightVal = tile.left;
      }
      setRightOpenPip(placedRightVal);
    }

    const newTileObj: PlacedTile = {
      tile: { id: tile.id, left: placedLeftVal, right: placedRightVal },
      orientation: 'horizontal',
      isDouble: tile.left === tile.right
    };

    const newChain = side === 'left' ? [newTileObj, ...boardChain] : [...boardChain, newTileObj];

    const userPlayer = players[0];
    const newHand = userPlayer.hand.filter(t => t.id !== tile.id);

    const newPlayers = [...players];
    newPlayers[0] = {
      ...userPlayer,
      hand: newHand
    };

    setBoardChain(newChain);
    setPlayers(newPlayers);
    setSelectedTile(null);

    // Check Win
    if (newHand.length === 0) {
      handleWinMatch(newPlayers[0]);
      return;
    }

    // Pass turn to next AI
    setCurrentTurnIdx((currentTurnIdx + 1) % mode);
  };

  // Draw tile from boneyard
  const drawFromBoneyard = () => {
    if (gameState !== 'playing' || currentTurnIdx !== 0) return;
    if (boneyard.length === 0) {
      showToast('سندوقی بەردەکان بەتاڵە! ناتوانرێت بکشێنرێت.', 'info');
      // Auto pass turn if no playable tiles
      setCurrentTurnIdx((currentTurnIdx + 1) % mode);
      return;
    }

    const newBoneyard = [...boneyard];
    const drawn = newBoneyard.pop()!;

    const userPlayer = players[0];
    const newPlayers = [...players];
    newPlayers[0] = {
      ...userPlayer,
      hand: [...userPlayer.hand, drawn]
    };

    setBoneyard(newBoneyard);
    setPlayers(newPlayers);
    showToast(`بەردێک لە سندوق کشێنرا: [${drawn.left}|${drawn.right}]`, 'info');
  };

  // AI Turn Logic loop
  useEffect(() => {
    if (gameState !== 'playing' || currentTurnIdx === 0) return;

    const aiTimer = setTimeout(() => {
      const activeAi = players[currentTurnIdx];
      if (!activeAi || !activeAi.isAi) return;

      let hand = [...activeAi.hand];
      let currentBoneyard = [...boneyard];
      let playableTile: DominoTile | null = null;
      let playSide: 'left' | 'right' = 'left';

      // Check if AI has playable tile
      for (const t of hand) {
        const { left: canL, right: canR } = canPlayTile(t, leftOpenPip, rightOpenPip);
        if (canL) {
          playableTile = t;
          playSide = 'left';
          break;
        } else if (canR) {
          playableTile = t;
          playSide = 'right';
          break;
        }
      }

      // If no playable tile, draw from boneyard until found or empty
      if (!playableTile && currentBoneyard.length > 0) {
        while (currentBoneyard.length > 0 && !playableTile) {
          const drawn = currentBoneyard.pop()!;
          hand.push(drawn);
          const { left: canL, right: canR } = canPlayTile(drawn, leftOpenPip, rightOpenPip);
          if (canL) {
            playableTile = drawn;
            playSide = 'left';
          } else if (canR) {
            playableTile = drawn;
            playSide = 'right';
          }
        }
      }

      const newPlayers = [...players];

      if (playableTile) {
        // Play tile
        let placedLeftVal = playableTile.left;
        let placedRightVal = playableTile.right;

        if (leftOpenPip === null && rightOpenPip === null) {
          setLeftOpenPip(playableTile.left);
          setRightOpenPip(playableTile.right);
        } else if (playSide === 'left') {
          if (playableTile.right === leftOpenPip) {
            placedLeftVal = playableTile.left;
            placedRightVal = playableTile.right;
          } else {
            placedLeftVal = playableTile.right;
            placedRightVal = playableTile.left;
          }
          setLeftOpenPip(placedLeftVal);
        } else {
          if (playableTile.left === rightOpenPip) {
            placedLeftVal = playableTile.left;
            placedRightVal = playableTile.right;
          } else {
            placedLeftVal = playableTile.right;
            placedRightVal = playableTile.left;
          }
          setRightOpenPip(placedRightVal);
        }

        const newTileObj: PlacedTile = {
          tile: { id: playableTile.id, left: placedLeftVal, right: placedRightVal },
          orientation: 'horizontal',
          isDouble: playableTile.left === playableTile.right
        };

        const newChain = playSide === 'left' ? [newTileObj, ...boardChain] : [...boardChain, newTileObj];

        const updatedHand = hand.filter(t => t.id !== playableTile!.id);
        newPlayers[currentTurnIdx] = {
          ...activeAi,
          hand: updatedHand
        };

        setBoardChain(newChain);
        setBoneyard(currentBoneyard);
        setPlayers(newPlayers);

        if (updatedHand.length === 0) {
          handleWinMatch(newPlayers[currentTurnIdx]);
          return;
        }
      } else {
        // AI Passes
        setBoneyard(currentBoneyard);
        setPlayers(newPlayers);
        showToast(`${activeAi.name} بەردی نەبوو و سەرەکەی تێپەڕاند!`, 'info');
      }

      // Next Turn
      setCurrentTurnIdx((currentTurnIdx + 1) % mode);
    }, 1300);

    return () => clearTimeout(aiTimer);
  }, [gameState, currentTurnIdx, players, boneyard, leftOpenPip, rightOpenPip, boardChain, mode]);

  // Handle Match Win
  const handleWinMatch = (winningPlayer: DominoPlayer) => {
    setGameState('ended');
    setWinner(winningPlayer);

    const isUserWin = winningPlayer.id === 'user';
    const totalPot = betAmount * mode;

    if (isUserWin) {
      onFinalizeResult('یاریی دۆمینە', mode, betAmount);
      showToast(`🏆 پیرۆزە! یاریی دۆمینەت بردەوە! +${(totalPot - betAmount).toLocaleString()} قازانج`, 'success');
    } else {
      onFinalizeResult('یاریی دۆمینە', 0, betAmount);
      showToast(`کابرا (${winningPlayer.name}) یاریی دۆمینەکەی بردەوە! -${betAmount.toLocaleString()} زەرەر`, 'error');
    }
  };

  return (
    <div className="w-full max-w-full bg-[#080d1a] border-2 border-indigo-600/40 rounded-3xl p-3 sm:p-6 text-right shadow-2xl relative overflow-hidden space-y-5">
      {/* Background Glows */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 blur-[130px] pointer-events-none rounded-full" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-600/10 blur-[130px] pointer-events-none rounded-full" />

      {/* HEADER CONTROLLER */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 border-b border-indigo-900/60 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-indigo-600/30 to-blue-600/30 border border-indigo-500/50 rounded-2xl text-indigo-400 shadow-inner">
            <Grid className="w-7 h-7 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-black text-white tracking-wide">
                یاریی دۆمینە (Dominoes Board Game)
              </h2>
              <span className="bg-gradient-to-r from-amber-500 to-indigo-500 text-zinc-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
                <Trophy className="w-3 h-3 text-zinc-950 fill-zinc-950" />
                <span>لەسەر پانی - {mode} یاریزان 🀄</span>
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-1">
              بەردەکان دانێ و بە شێوازی یاسایی یاری بکە. براوە سەرجەم گوژمەی مێزەکە ({mode}x) دەبات!
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Mode Selector */}
          <div className="flex items-center gap-1 bg-[#0f182e] p-1 rounded-xl border border-indigo-800/60">
            <button
              onClick={() => setMode(2)}
              disabled={gameState === 'playing'}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 2 ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              ٢ یاریزان
            </button>
            <button
              onClick={() => setMode(4)}
              disabled={gameState === 'playing'}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 4 ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              ٤ یاریزان
            </button>
          </div>

          <button
            onClick={() => setShowRuleModal(true)}
            className="px-3 py-1.5 rounded-xl bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-600/50 text-indigo-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            <span>یاساکانی دۆمینە</span>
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
            بۆ بەشداریکردن لە یاریی دۆمینە و بەدەستهێنانی باڵانسی ڕاستەقینە، پێویستە سەرەتا ئەکاونت دروست بکەیت یان بچیتە ژوورەوە.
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
      <div className="bg-[#0b1426] border border-indigo-800/50 p-4 rounded-2xl space-y-3">
        <div className="flex items-center justify-between text-xs font-bold flex-wrap gap-2">
          <span className="text-zinc-200 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>گرەوی دەستنیشانکراوی هەر یاریزانێک (Stake Per Player):</span>
          </span>
          <span className="text-indigo-300 font-mono text-sm bg-indigo-950/80 border border-indigo-700/60 px-3 py-1 rounded-xl shadow">
            کۆی مێزی گرەو (Total Pot): <strong className="text-amber-300 font-black">{(betAmount * mode).toLocaleString()}</strong>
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
                  ? 'bg-gradient-to-r from-amber-500 to-indigo-500 text-zinc-950 border-amber-300 shadow-md font-black scale-105'
                  : 'bg-[#050c1a] text-zinc-300 border-indigo-900/60 hover:border-indigo-500/50'
              } ${gameState === 'playing' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {amt.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* LANDSCAPE DOMINOES BOARD CONTAINER */}
      <div className="relative w-full aspect-[21/9] min-h-[500px] sm:min-h-[580px] bg-gradient-to-b from-[#061126] via-[#091a38] to-[#040a17] border-4 border-indigo-900/80 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-hidden flex flex-col justify-between select-none">
        {/* Table Felt Bezel */}
        <div className="absolute inset-2 border-2 border-indigo-500/20 rounded-2xl pointer-events-none" />

        {/* TOP OPPONENT PLAYER */}
        <div className="flex flex-col items-center justify-center space-y-1 relative z-10">
          <div className={`px-4 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shadow-lg transition-all ${
            currentTurnIdx === 1
              ? 'bg-amber-500 text-zinc-950 border-amber-300 ring-4 ring-amber-500/30 scale-105'
              : 'bg-[#0a162e] text-zinc-200 border-indigo-800/60'
          }`}>
            <span className="text-lg">🦅</span>
            <span>{players[1]?.name || 'ئاراس'}</span>
            <span className="text-[10px] font-mono text-zinc-400">[{players[1]?.hand?.length || 7} بەرد]</span>
            {currentTurnIdx === 1 && <span className="bg-zinc-950 text-amber-400 text-[10px] px-2 py-0.5 rounded font-mono animate-pulse">سەرەی ئەوە...</span>}
          </div>

          {/* AI 1 Tile Backs */}
          <div className="flex items-center -space-x-2 space-x-reverse opacity-80 scale-75">
            {Array.from({ length: players[1]?.hand?.length || 7 }).map((_, idx) => (
              <div
                key={idx}
                className="w-8 h-12 rounded-lg bg-gradient-to-br from-[#122347] to-[#081226] border border-indigo-500/60 shadow flex items-center justify-center text-[10px] text-indigo-300 font-bold"
              >
                🀄
              </div>
            ))}
          </div>
        </div>

        {/* CENTER DOMINOES CHAIN TABLE */}
        <div className="relative w-full flex-1 flex flex-col items-center justify-center my-auto p-2">
          {/* Pot Badge */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-[#0a1836]/90 border border-amber-400/80 px-4 py-1 rounded-xl text-center shadow-xl backdrop-blur-md z-20">
            <span className="text-[10px] text-zinc-300 block font-mono">مێزی دۆمینە (POT)</span>
            <span className="text-sm sm:text-base font-black text-amber-400 font-mono">
              {(betAmount * mode).toLocaleString()}
            </span>
          </div>

          {/* Board Domino Chain Horizontal Scroll */}
          <div className="w-full overflow-x-auto py-6 px-4 flex items-center justify-center gap-2 min-h-[140px] rounded-2xl bg-[#050f24]/60 border border-indigo-900/40">
            {boardChain.length === 0 ? (
              <div className="text-center text-xs text-indigo-400 font-mono space-y-1">
                <Grid className="w-8 h-8 mx-auto text-indigo-500 animate-pulse" />
                <p>مێزەکە بەتاڵە! یەکەم بەرد دابنێ بۆ دەستپێکردن.</p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Left Placement Drop Button */}
                {selectedTile && (
                  <button
                    onClick={() => playTileOnBoard(selectedTile, 'left')}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs shadow-lg animate-bounce border border-amber-300 cursor-pointer"
                  >
                    ◀️ بەردەکە دابنێ (لای چەپ: {leftOpenPip})
                  </button>
                )}

                {boardChain.map((item, idx) => (
                  <div
                    key={idx}
                    className="w-10 sm:w-12 h-20 sm:h-22 rounded-xl bg-gradient-to-b from-amber-50 via-zinc-100 to-amber-100 border-2 border-zinc-900 shadow-xl flex flex-col items-center justify-between p-1 shrink-0 text-zinc-950"
                  >
                    <div className="w-full h-1/2 border-b border-zinc-400 flex items-center justify-center">
                      <PipDots count={item.tile.left} />
                    </div>
                    <div className="w-full h-1/2 flex items-center justify-center">
                      <PipDots count={item.tile.right} />
                    </div>
                  </div>
                ))}

                {/* Right Placement Drop Button */}
                {selectedTile && (
                  <button
                    onClick={() => playTileOnBoard(selectedTile, 'right')}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs shadow-lg animate-bounce border border-amber-300 cursor-pointer"
                  >
                    بەردەکە دابنێ (لای ڕاست: {rightOpenPip}) ▶️
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM: YOU (HUMAN PLAYER) HAND & TILES BAR */}
        <div className="w-full space-y-2 relative z-10 pt-2 border-t border-indigo-800/40">
          <div className="flex items-center justify-between text-xs font-bold px-2 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-xl border text-xs flex items-center gap-1.5 shadow ${
                currentTurnIdx === 0
                  ? 'bg-indigo-500 text-white border-indigo-300 font-black animate-pulse'
                  : 'bg-[#0a162e] text-zinc-300 border-indigo-800/60'
              }`}>
                <span>👤</span>
                <span>تۆی یاریزان</span>
                {currentTurnIdx === 0 && <span>(سەرەی تۆیە! 🎯)</span>}
              </span>
            </div>

            {/* Human Actions: Draw from Boneyard */}
            {gameState === 'playing' && currentTurnIdx === 0 && (
              <button
                onClick={drawFromBoneyard}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-500 text-zinc-950 font-black text-xs shadow-lg border border-amber-300 cursor-pointer hover:scale-105"
              >
                کشانن لە سندوق ({boneyard.length}) 📦
              </button>
            )}
          </div>

          {/* Player Hand Tiles */}
          {gameState === 'playing' ? (
            <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 px-1 max-w-full">
              {players[0]?.hand?.map((tile) => {
                const isSelected = selectedTile?.id === tile.id;

                return (
                  <button
                    key={tile.id}
                    onClick={() => setSelectedTile(tile)}
                    className={`w-11 sm:w-13 h-20 sm:h-22 rounded-xl bg-gradient-to-b from-amber-50 via-zinc-100 to-amber-100 border-2 border-zinc-900 shadow-2xl flex flex-col items-center justify-between p-1 shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? '-translate-y-4 ring-4 ring-amber-400 border-amber-500 scale-110'
                        : 'hover:-translate-y-2'
                    }`}
                  >
                    <div className="w-full h-1/2 border-b border-zinc-400 flex items-center justify-center">
                      <PipDots count={tile.left} />
                    </div>
                    <div className="w-full h-1/2 flex items-center justify-center">
                      <PipDots count={tile.right} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 space-y-4 max-w-xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={handleQuickMatch}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-indigo-500 to-amber-500 hover:opacity-95 text-zinc-950 font-black text-xs sm:text-sm shadow-2xl border-2 border-amber-300 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-2 animate-pulse"
                >
                  <Users className="w-5 h-5 text-zinc-950" />
                  <span>دۆزینەوەی مێزی سەرهێڵ و یاری بەکۆمەڵ ⚡ ({mode} یاریزان)</span>
                </button>

                <button
                  onClick={startNewMatch}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-600/60 font-bold text-xs shadow-lg transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-indigo-300" />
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
          <div className="bg-[#0b162e] border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl relative">
            <div className="w-16 h-16 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
            
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">
                گەڕان بەدوای یاریزانانی سەرهێڵدا... 🌐
              </h3>
              <p className="text-xs text-zinc-300">
                مێزی دۆمینەی ({mode} یاریزان) بە گرەوی ({betAmount.toLocaleString()}) لە دروستبووندایە.
              </p>
            </div>

            <div className="bg-[#050f24] p-4 rounded-2xl border border-indigo-800/60 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
                <span>دۆخی ژووری یاری:</span>
                <span className="font-mono text-amber-300">{matchCount} / {mode} یاریزان</span>
              </div>

              <div className="w-full bg-zinc-900 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-amber-400 h-full transition-all duration-500"
                  style={{ width: `${(matchCount / mode) * 100}%` }}
                />
              </div>

              <div className={`grid gap-2 pt-2 ${mode === 2 ? 'grid-cols-2' : 'grid-cols-4'}`}>
                {Array.from({ length: mode }).map((_, i) => (
                  <div
                    key={i}
                    className={`py-2 rounded-xl text-center text-xs font-bold border ${
                      i < matchCount
                        ? 'bg-indigo-950 border-indigo-500 text-indigo-300'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-600'
                    }`}
                  >
                    {i === 0 ? 'تۆ' : i < matchCount ? `یاریزان #${1000 + i * 194}` : 'چاوەڕوان...'}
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

      {/* GAME ENDED CELEBRATION MODAL */}
      {gameState === 'ended' && winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-right">
          <div className="bg-[#0b162e] border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl relative">
            <div className="p-4 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-400 w-20 h-20 mx-auto flex items-center justify-center text-4xl shadow-inner animate-bounce">
              🏆
            </div>

            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-white">
                {winner.id === 'user' ? '🎉 پیرۆزە! یاریی دۆمینەت بردەوە!' : `کابرا (${winner.name}) یاریی دۆمینەکەی بردەوە!`}
              </h3>
              <p className="text-xs text-zinc-300">
                {winner.id === 'user'
                  ? `تەواوی مێزی گرەو دەچێتە سەر باڵانسەکەت: +${(betAmount * mode).toLocaleString()} 💰`
                  : `بەداخەوە! گوژمەی ${betAmount.toLocaleString()} زەرەرت کرد.`}
              </p>
            </div>

            <button
              onClick={startNewMatch}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-amber-500 text-zinc-950 font-black text-sm shadow-xl border border-amber-300 transition-all cursor-pointer hover:scale-105"
            >
              دوبارە یاریکردنەوە 🎲
            </button>
          </div>
        </div>
      )}

      {/* DOMINOES RULES MODAL */}
      {showRuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in text-right">
          <div className="bg-[#0b162e] border border-indigo-500/50 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-indigo-800/60 pb-3">
              <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-indigo-400" />
                <span>یاساکانی یاری دۆمینە (Dominoes Rules)</span>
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
                <strong>1. بەردەکان:</strong> یارییەکە ۲۸ بەردی هەیە (لە 0-0 تا 6-6). هەر یاریزانێک ٧ بەرد وەردەگرێت.
              </p>
              <p>
                <strong>2. شێوازی یاری:</strong> بەردەکان لەسەر مێز بە پێی هاوبەشی ژمارەکانیان لەلای چەپ یان ڕاستی زنجیرەکە دادەنرێت.
              </p>
              <p>
                <strong>3. کشانن:</strong> ئەگەر بەردی گونجاوت نەبوو، کارت لە سندوقەکە بکشێنە تا بەردی گونجاو دەدۆزیتەوە.
              </p>
              <p>
                <strong>4. بردنەوە:</strong> یەکەم یاریزان کە بەردەکانی تەواو بکات یان کەمترین سەرژمێری خالەکانی هەبێت براوە دەبێت و تەواوی پوولی مێزەکە دەبات!
              </p>
            </div>

            <button
              onClick={() => setShowRuleModal(false)}
              className="w-full py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
            >
              تێگەیشتم
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
