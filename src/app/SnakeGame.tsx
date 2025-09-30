'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

const GRID_SIZE = 20;

const SnakeGame = () => {
  // 游戏相关状态
  const [snake, setSnake] = useState([{ x: 10, y: 10 }]);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState({ x: 0, y: -1 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  
  const directionRef = useRef(direction);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const gridSizeRef = useRef(15); // 根据屏幕大小调整网格大小

  // 在组件挂载时根据屏幕大小设置网格尺寸
  useEffect(() => {
    const updateGridSize = () => {
      // 根据屏幕宽度调整网格大小
      const screenWidth = window.innerWidth;
      if (screenWidth < 640) { // 小于sm断点
        gridSizeRef.current = 15; // 移动端使用较小网格
      } else {
        gridSizeRef.current = 20; // 桌面端使用较大网格
      }
    };

    updateGridSize();
    window.addEventListener('resize', updateGridSize);
    return () => window.removeEventListener('resize', updateGridSize);
  }, []);

  // 生成食物位置
  const generateFood = useCallback(() => {
    const newFood = {
      x: Math.floor(Math.random() * gridSizeRef.current),
      y: Math.floor(Math.random() * gridSizeRef.current),
    };

    // 确保食物不生成在蛇身上
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (isOnSnake) {
      return generateFood();
    }

    return newFood;
  }, [snake]);

  // 初始化游戏
  const initGame = useCallback(() => {
    const startGridSize = window.innerWidth < 640 ? 15 : 20;
    setSnake([{ x: Math.floor(startGridSize / 2), y: Math.floor(startGridSize / 2) }]);
    setFood(generateFood());
    setDirection({ x: 0, y: -1 });
    directionRef.current = { x: 0, y: -1 };
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    setGameStarted(true);
  }, [generateFood]);

  // 键盘控制
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStarted && !gameOver) {
        if (e.key === ' ' || e.key === 'Enter') {
          initGame();
        }
        return;
      }

      if (e.key === ' ') {
        setIsPaused(prev => !prev);
        return;
      }

      if (isPaused || gameOver) return;

      // 方向键控制
      switch (e.key) {
        case 'ArrowUp':
          if (directionRef.current.y === 0) {
            directionRef.current = { x: 0, y: -1 };
          }
          break;
        case 'ArrowDown':
          if (directionRef.current.y === 0) {
            directionRef.current = { x: 0, y: 1 };
          }
          break;
        case 'ArrowLeft':
          if (directionRef.current.x === 0) {
            directionRef.current = { x: -1, y: 0 };
          }
          break;
        case 'ArrowRight':
          if (directionRef.current.x === 0) {
            directionRef.current = { x: 1, y: 0 };
          }
          break;
      }

      // WASD控制
      if (e.key.toLowerCase() === 'w') {
        if (directionRef.current.y === 0) {
          directionRef.current = { x: 0, y: -1 };
        }
      } else if (e.key.toLowerCase() === 's') {
        if (directionRef.current.y === 0) {
          directionRef.current = { x: 0, y: 1 };
        }
      } else if (e.key.toLowerCase() === 'a') {
        if (directionRef.current.x === 0) {
          directionRef.current = { x: -1, y: 0 };
        }
      } else if (e.key.toLowerCase() === 'd') {
        if (directionRef.current.x === 0) {
          directionRef.current = { x: 1, y: 0 };
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameStarted, gameOver, isPaused, initGame]);

  // 触摸控制（移动端）
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart({
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStart || isPaused || gameOver || !gameStarted) return;
    
    const touchEnd = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    
    const diffX = touchEnd.x - touchStart.x;
    const diffY = touchEnd.y - touchStart.y;
    
    // 判断滑动方向，避免误触
    if (Math.abs(diffX) > 30 || Math.abs(diffY) > 30) {
      if (Math.abs(diffX) > Math.abs(diffY)) {
        // 水平滑动
        if (diffX > 0 && directionRef.current.x === 0) {
          // 向右滑动
          directionRef.current = { x: 1, y: 0 };
        } else if (diffX < 0 && directionRef.current.x === 0) {
          // 向左滑动
          directionRef.current = { x: -1, y: 0 };
        }
      } else {
        // 垂直滑动
        if (diffY > 0 && directionRef.current.y === 0) {
          // 向下滑动
          directionRef.current = { x: 0, y: 1 };
        } else if (diffY < 0 && directionRef.current.y === 0) {
          // 向上滑动
          directionRef.current = { x: 0, y: -1 };
        }
      }
      
      // 重置触摸起点
      setTouchStart(touchEnd);
    }
  };

  // 游戏主循环
  useEffect(() => {
    if (!gameStarted || isPaused || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const newSnake = [...prevSnake];
        const head = { ...newSnake[0] };
        
        head.x += directionRef.current.x;
        head.y += directionRef.current.y;

        // 检查边界碰撞
        if (head.x < 0 || head.x >= gridSizeRef.current || head.y < 0 || head.y >= gridSizeRef.current) {
          setGameOver(true);
          return prevSnake;
        }

        // 检查自身碰撞
        if (newSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
          setGameOver(true);
          return prevSnake;
        }

        newSnake.unshift(head);

        // 检查是否吃到食物
        if (head.x === food.x && head.y === food.y) {
          setScore(prev => prev + 10);
          setFood(generateFood());
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    gameLoopRef.current = setInterval(moveSnake, 150);
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [food, gameStarted, generateFood, isPaused, gameOver]);

  // 渲染游戏网格
  const renderGrid = () => {
    const grid = [];
    const currentGridSize = gridSizeRef.current;
    const cellSize = Math.min(20, Math.floor(300 / currentGridSize)); // 根据屏幕调整单元格大小
    
    for (let y = 0; y < currentGridSize; y++) {
      for (let x = 0; x < currentGridSize; x++) {
        const isSnake = snake.some(segment => segment.x === x && segment.y === y);
        const isFood = food.x === x && food.y === y;
        
        let cellClass = 'border border-gray-100';
        if (isSnake) {
          cellClass += ' bg-green-500'; // 蛇的身体
        } else if (isFood) {
          cellClass += ' bg-red-500'; // 食物
        } else {
          cellClass += ' bg-gray-100'; // 网格背景
        }
        
        grid.push(
          <div
            key={`${x}-${y}`}
            className={cellClass}
            style={{
              width: `${cellSize}px`,
              height: `${cellSize}px`,
            }}
          />
        );
      }
    }
    
    return grid;
  };

  const currentGridSize = gridSizeRef.current;
  const cellSize = Math.min(20, Math.floor(300 / currentGridSize));

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100 p-4 w-full">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl p-6">
        <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-center text-indigo-700">贪吃蛇游戏</h1>
        <p className="text-center text-gray-500 mb-6">经典游戏，现代体验</p>
        
        <div className="mb-6 w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xl font-semibold text-gray-800 bg-indigo-50 px-4 py-2 rounded-lg">
            得分: <span className="font-bold text-indigo-600">{score}</span>
          </div>
          <div className="flex gap-3">
            {!gameStarted && !gameOver && (
              <button
                onClick={initGame}
                className="px-5 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all font-medium text-base shadow-md hover:shadow-lg"
              >
                开始游戏
              </button>
            )}
            {gameStarted && !gameOver && (
              <button
                onClick={() => setIsPaused(!isPaused)}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all font-medium text-base shadow-md hover:shadow-lg"
              >
                {isPaused ? '继续' : '暂停'}
              </button>
            )}
            {gameOver && (
              <button
                onClick={initGame}
                className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl hover:from-red-600 hover:to-orange-600 transition-all font-medium text-base shadow-md hover:shadow-lg"
              >
                重新开始
              </button>
            )}
          </div>
        </div>
        
        <div 
          className="relative grid bg-gradient-to-br from-gray-100 to-gray-200 border-4 border-indigo-200 rounded-xl overflow-hidden shadow-inner mx-auto"
          style={{
            gridTemplateColumns: `repeat(${currentGridSize}, ${cellSize}px)`,
            width: `${currentGridSize * cellSize}px`,
            height: `${currentGridSize * cellSize}px`,
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
        >
          {renderGrid()}
          
          {gameOver && (
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 to-black/60 flex items-center justify-center">
              <div className="text-white text-2xl font-bold text-center px-4 py-2 bg-black/50 rounded-lg">
                游戏结束! 最终得分: {score}
              </div>
            </div>
          )}
          
          {isPaused && !gameOver && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="text-white text-2xl font-bold bg-indigo-600/80 px-6 py-3 rounded-lg">
                暂停
              </div>
            </div>
          )}
          
          {!gameStarted && (
            <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/80 to-purple-500/80 flex flex-col items-center justify-center p-4">
              <div className="text-white text-xl font-bold text-center mb-4">
                欢迎来到贪吃蛇游戏
              </div>
              <div className="text-white text-center">
                <p className="mb-2">按空格键或回车键开始</p>
                <p>使用方向键或WASD控制</p>
              </div>
            </div>
          )}
        </div>
        
        <div className="mt-6 text-gray-600 text-center">
          <p className="text-sm sm:text-base">使用方向键或WASD控制蛇的移动</p>
          <p className="text-sm sm:text-base mt-1">在移动设备上可通过滑动或下方按钮控制方向</p>
          <p className="text-sm sm:text-base mt-1">按空格键暂停/继续游戏</p>
        </div>
        
        {/* 移动端控制按钮 */}
        <div className="mt-6 grid grid-cols-3 gap-3 max-w-[220px] mx-auto sm:hidden">
          <div></div>
          <button 
            className="bg-gradient-to-b from-gray-100 to-gray-300 p-4 rounded-xl text-xl font-bold shadow-md active:scale-95 transition-transform"
            onClick={() => {
              if (directionRef.current.y === 0) directionRef.current = { x: 0, y: -1 };
            }}
          >
            ↑
          </button>
          <div></div>
          <button 
            className="bg-gradient-to-b from-gray-100 to-gray-300 p-4 rounded-xl text-xl font-bold shadow-md active:scale-95 transition-transform"
            onClick={() => {
              if (directionRef.current.x === 0) directionRef.current = { x: -1, y: 0 };
            }}
          >
            ←
          </button>
          <button 
            className="bg-gradient-to-b from-indigo-500 to-purple-500 p-4 rounded-xl text-xl font-bold text-white shadow-md active:scale-95 transition-transform"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? '▶' : '⏸'}
          </button>
          <button 
            className="bg-gradient-to-b from-gray-100 to-gray-300 p-4 rounded-xl text-xl font-bold shadow-md active:scale-95 transition-transform"
            onClick={() => {
              if (directionRef.current.x === 0) directionRef.current = { x: 1, y: 0 };
            }}
          >
            →
          </button>
          <div></div>
          <button 
            className="bg-gradient-to-b from-gray-100 to-gray-300 p-4 rounded-xl text-xl font-bold shadow-md active:scale-95 transition-transform"
            onClick={() => {
              if (directionRef.current.y === 0) directionRef.current = { x: 0, y: 1 };
            }}
          >
            ↓
          </button>
          <div></div>
        </div>
      </div>
      
      <div className="mt-6 text-gray-500 text-sm text-center">
        © {new Date().getFullYear()} 贪吃蛇游戏 | 使用 Next.js 和 Tailwind CSS 构建
      </div>
    </div>
  );
};

export default SnakeGame;