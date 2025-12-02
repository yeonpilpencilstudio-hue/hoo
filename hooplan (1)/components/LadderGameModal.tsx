import React, { useState, useEffect, useRef } from 'react';
import { Icons } from './Icons';

interface LadderGameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Bridge {
  col: number; // The vertical line index (0 to N-2) this bridge connects to the right
  row: number; // Percentage height (0-100)
}

const COLORS = [
  '#EF4444', // Red
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#3B82F6', // Blue
  '#8B5CF6', // Violet
  '#EC4899'  // Pink
];

export const LadderGameModal: React.FC<LadderGameModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState<'setup' | 'game'>('setup');
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState<string[]>(['A', 'B', 'C', 'D']);
  const [results, setResults] = useState<string[]>(['꽝', '당첨', '꽝', '간식']);
  
  const [bridges, setBridges] = useState<Bridge[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number | null>(null);
  const [finishedPlayers, setFinishedPlayers] = useState<number[]>([]);

  // Initialize arrays when count changes
  useEffect(() => {
    setNames(prev => {
      const newArr = [...prev];
      if (newArr.length < playerCount) {
        return [...newArr, ...Array(playerCount - newArr.length).fill('').map((_, i) => String.fromCharCode(65 + newArr.length + i))];
      }
      return newArr.slice(0, playerCount);
    });
    setResults(prev => {
      const newArr = [...prev];
      if (newArr.length < playerCount) {
        return [...newArr, ...Array(playerCount - newArr.length).fill('꽝')];
      }
      return newArr.slice(0, playerCount);
    });
  }, [playerCount]);

  const generateLadder = () => {
    const newBridges: Bridge[] = [];
    const rows = 12; // Potential bridge positions
    
    for (let i = 0; i < playerCount - 1; i++) {
      for (let r = 1; r < rows; r++) {
        // Randomly decide if a bridge exists here (40% chance), but avoid overlapping
        // Simplified check: ensure we didn't just place one to the immediate left
        const hasLeftBridge = newBridges.some(b => b.col === i - 1 && b.row === (r / rows) * 100);
        
        if (!hasLeftBridge && Math.random() > 0.6) {
          newBridges.push({
            col: i,
            row: (r / rows) * 100
          });
        }
      }
    }
    setBridges(newBridges);
    setStep('game');
    setFinishedPlayers([]);
    setActivePath(null);
    setActivePlayerIndex(null);
  };

  const handleStart = (playerIndex: number) => {
    if (activePlayerIndex !== null) return; // Wait for current animation
    if (finishedPlayers.includes(playerIndex)) return;

    setActivePlayerIndex(playerIndex);
    
    // Calculate path points
    // 0 to 100 coordinate system for height
    // 0 to playerCount - 1 for width
    let currentCol = playerIndex;
    let currentRow = 0;
    
    // Collect path points [x, y] in percentage
    const pathPoints: [number, number][] = [[currentCol, 0]];
    
    // Sort bridges by row (height)
    const relevantBridges = [...bridges].sort((a, b) => a.row - b.row);
    
    for (const bridge of relevantBridges) {
      if (bridge.row < currentRow) continue;

      // Check if this bridge connects to current column
      if (bridge.col === currentCol) {
        // Bridge to the right
        pathPoints.push([currentCol, bridge.row]); // Down to bridge
        pathPoints.push([currentCol + 1, bridge.row]); // Across
        currentCol++;
        currentRow = bridge.row;
      } else if (bridge.col === currentCol - 1) {
        // Bridge to the left
        pathPoints.push([currentCol, bridge.row]); // Down to bridge
        pathPoints.push([currentCol - 1, bridge.row]); // Across
        currentCol--;
        currentRow = bridge.row;
      }
    }
    
    // Final vertical segment
    pathPoints.push([currentCol, 100]);
    
    // Convert to SVG path string
    // X is mapped to % later: (index / (count-1)) * 100
    // Y is % directly
    const pathD = pathPoints.map((p, i) => {
      const x = (p[0] / (playerCount - 1)) * 100;
      const y = p[1];
      return `${i === 0 ? 'M' : 'L'} ${x}% ${y}%`;
    }).join(' ');

    setActivePath(pathD);

    // Animation duration simulation
    setTimeout(() => {
      setFinishedPlayers(prev => [...prev, playerIndex]);
      setActivePlayerIndex(null);
      setActivePath(null);
    }, 2000); // 2 seconds animation
  };

  const reset = () => {
    setStep('setup');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden relative flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Icons.Gamepad2 className="text-[#3182F7]" size={24} />
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">사다리 게임</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors">
            <Icons.X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {step === 'setup' ? (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-4">
                 <button 
                   onClick={() => setPlayerCount(Math.max(2, playerCount - 1))}
                   className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-full hover:bg-gray-200"
                 >
                   <Icons.ChevronLeft size={20} />
                 </button>
                 <span className="text-2xl font-bold w-20 text-center dark:text-white">{playerCount}명</span>
                 <button 
                   onClick={() => setPlayerCount(Math.min(6, playerCount + 1))}
                   className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-full hover:bg-gray-200"
                 >
                   <Icons.ChevronRight size={20} />
                 </button>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-500 text-sm uppercase tracking-wide">참가자</h3>
                  {names.map((name, i) => (
                    <input
                      key={`name-${i}`}
                      value={name}
                      onChange={(e) => {
                        const newNames = [...names];
                        newNames[i] = e.target.value;
                        setNames(newNames);
                      }}
                      className="w-full bg-gray-50 dark:bg-zinc-800 p-3 rounded-xl border border-transparent focus:border-[#3182F7] outline-none transition-all dark:text-white"
                      placeholder={`참가자 ${i+1}`}
                    />
                  ))}
                </div>
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-500 text-sm uppercase tracking-wide">결과</h3>
                  {results.map((res, i) => (
                    <input
                      key={`res-${i}`}
                      value={res}
                      onChange={(e) => {
                        const newResults = [...results];
                        newResults[i] = e.target.value;
                        setResults(newResults);
                      }}
                      className="w-full bg-gray-50 dark:bg-zinc-800 p-3 rounded-xl border border-transparent focus:border-[#3182F7] outline-none transition-all dark:text-white"
                      placeholder={`결과 ${i+1}`}
                    />
                  ))}
                </div>
              </div>

              <button 
                onClick={generateLadder}
                className="w-full py-4 bg-[#3182F7] hover:bg-[#256bcf] text-white rounded-2xl font-bold shadow-lg shadow-blue-200/50 dark:shadow-none transition-all active:scale-95"
              >
                게임 시작
              </button>
            </div>
          ) : (
            <div className="relative h-[400px] flex flex-col">
               {/* Ladder Area */}
               <div className="flex-1 relative mx-4 mt-8 mb-8 select-none">
                  {/* Vertical Lines */}
                  <div className="absolute inset-0 flex justify-between">
                    {Array(playerCount).fill(0).map((_, i) => (
                      <div key={i} className="w-1 h-full bg-gray-200 dark:bg-zinc-700 rounded-full relative group">
                        {/* Start Button */}
                        <button
                          onClick={() => handleStart(i)}
                          className={`
                            absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg text-sm font-bold whitespace-nowrap transition-all
                            ${activePlayerIndex === i ? 'scale-110 ring-2 ring-offset-2 ring-blue-500' : ''}
                            ${finishedPlayers.includes(i) ? 'bg-gray-200 text-gray-400 dark:bg-zinc-800 dark:text-zinc-600' : 'bg-[#3182F7] text-white hover:bg-[#256bcf] shadow-md'}
                          `}
                        >
                          {names[i]}
                        </button>
                        
                        {/* Result Label (Bottom) */}
                        <div className={`
                          absolute -bottom-10 left-1/2 -translate-x-1/2 text-sm font-bold whitespace-nowrap px-2 py-1 rounded
                          ${finishedPlayers.includes(i) || activePlayerIndex === i ? 'text-gray-900 dark:text-white bg-gray-100 dark:bg-zinc-800' : 'text-gray-400 opacity-0'}
                          transition-all duration-500
                        `}>
                          {/* We don't know easily which result connects here without calculation, 
                              but visually the user follows the line. 
                              Actually, the result array matches the vertical columns at the BOTTOM. 
                              The path leads to a specific column index.
                          */}
                          {/* Visual placeholder, real result revealed when path ends */}
                          ?
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Horizontal Bridges */}
                  <div className="absolute inset-0 pointer-events-none">
                    {bridges.map((b, i) => (
                      <div
                        key={i}
                        className="absolute h-1 bg-gray-200 dark:bg-zinc-700 rounded-full"
                        style={{
                          left: `${(b.col / (playerCount - 1)) * 100}%`,
                          width: `${(1 / (playerCount - 1)) * 100}%`,
                          top: `${b.row}%`
                        }}
                      />
                    ))}
                  </div>
                  
                  {/* SVG Overlay for Path Animation */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                    {activePath && activePlayerIndex !== null && (
                      <path
                        d={activePath}
                        fill="none"
                        stroke={COLORS[activePlayerIndex % COLORS.length]}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="drop-shadow-md"
                      >
                         <animate 
                           attributeName="stroke-dasharray" 
                           from="0, 1000" 
                           to="1000, 0" 
                           dur="2s" 
                           fill="freeze"
                           calcMode="spline"
                           keySplines="0.4 0 0.2 1"
                         />
                      </path>
                    )}
                    {/* Persistent paths for finished players could go here if we stored their paths */}
                  </svg>
                  
                  {/* Bottom Results Row (The static list) */}
                  <div className="absolute -bottom-12 left-0 right-0 flex justify-between px-[2px]">
                     {results.map((res, i) => (
                       <div key={i} className="w-1 h-0 relative flex justify-center">
                          <span className="absolute top-0 text-sm font-medium text-gray-500 dark:text-zinc-400 whitespace-nowrap">
                            {res}
                          </span>
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          )}
        </div>
        
        {step === 'game' && (
          <div className="p-4 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/50 flex justify-end">
            <button 
              onClick={reset}
              className="px-6 py-2 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-xl font-medium transition-colors"
            >
              다시 하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
