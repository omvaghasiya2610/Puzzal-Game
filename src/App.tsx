import React, { useEffect, useMemo, useRef, useState } from "react";

function App() {
  const buttonStyle = {
    padding: "12px 18px",
    borderRadius: "16px",
    border: "1px solid rgba(255,255,255,0.15)",
    background: "linear-gradient(135deg,#111827,#374151)",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "15px",
    boxShadow: "0 6px 18px rgba(0,0,0,0.3)",
    transition: "all 0.25s ease",
  };

  const themes = {
    Space: {
      background: "linear-gradient(135deg, #0f172a, #312e81)",
      card: "rgba(255,255,255,0.08)",
    },
    Neon: {
      background: "linear-gradient(135deg, #111827, #06b6d4)",
      card: "rgba(0,255,255,0.12)",
    },
    Nature: {
      background: "linear-gradient(135deg, #14532d, #4ade80)",
      card: "rgba(255,255,255,0.12)",
    },
    Cyberpunk: {
      background: "linear-gradient(135deg, #581c87, #ec4899)",
      card: "rgba(255,255,255,0.12)",
    },
    Minimal: {
      background: "linear-gradient(135deg, #e5e7eb, #9ca3af)",
      card: "rgba(255,255,255,0.7)",
    },
    Blackout: {
      background: "linear-gradient(135deg,#000000,#111827)",
      card: "rgba(15,23,42,0.9)",
    },
  };

  const [size, setSize] = useState<number>(3);
  const [moves, setMoves] = useState<number>(0);
  const [won, setWon] = useState<boolean>(false);
  const [time, setTime] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [coins, setCoins] = useState<number>(0);
  const [hints, setHints] = useState<number>(5);
  const [level, setLevel] = useState<number>(1);
  const [theme, setTheme] = useState<keyof typeof themes>("Neon");
  const [challengeMode, setChallengeMode] = useState<boolean>(false);
  const [particles, setParticles] = useState<number[]>([]);
  const [streak, setStreak] = useState<number>(1);
  const [achievement, setAchievement] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const createBoard = (boardSize: number): number[] => {
    const numbers = [...Array(boardSize * boardSize).keys()];
    numbers.sort(() => Math.random() - 0.5);
    return numbers;
  };

  const [board, setBoard] = useState<number[]>(createBoard(size));

  useEffect(() => {
    const saved = localStorage.getItem("puzzle-save");

    if (saved) {
      const data = JSON.parse(saved);
      setScore(data.score || 0);
      setCoins(data.coins || 0);
      setLevel(data.level || 1);
      setHints(data.hints || 5);
      setTheme(data.theme || "Neon");
      setStreak(data.streak || 1);
    }

    const today = new Date().toDateString();
    const lastReward = localStorage.getItem("daily-reward");

    if (lastReward !== today) {
      setCoins((prev) => prev + 50);
      setHints((prev) => prev + 2);
      localStorage.setItem("daily-reward", today);
      alert("🎁 Daily reward claimed! +50 coins +2 hints");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "puzzle-save",
      JSON.stringify({
        score,
        coins,
        level,
        hints,
        theme,
        streak,
      })
    );
  }, [score, coins, level, hints, theme, streak]);

  useEffect(() => {
    if (!won) {
      const interval = setInterval(() => {
        setTime((prev) => prev + 1);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [won]);

  const playBeep = (frequency = 400) => {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.frequency.value = frequency;
    oscillator.start();

    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.2);

    oscillator.stop(context.currentTime + 0.2);
  };

  const triggerParticles = () => {
    setParticles(Array.from({ length: 20 }, (_, i) => i));

    setTimeout(() => {
      setParticles([]);
    }, 1500);
  };

  const handleClick = (index: number) => {
    const emptyIndex = board.indexOf(0);

    const validMoves = [
      emptyIndex - 1,
      emptyIndex + 1,
      emptyIndex - size,
      emptyIndex + size,
    ];

    if (validMoves.includes(index)) {
      const newBoard = [...board];

      [newBoard[index], newBoard[emptyIndex]] = [
        newBoard[emptyIndex],
        newBoard[index],
      ];

      setBoard(newBoard);
      setMoves((prev) => prev + 1);

      playBeep(450);
      triggerParticles();

      if (navigator.vibrate) {
        navigator.vibrate(50);
      }

      const solved = [...Array(size * size).keys()];

      if (JSON.stringify(newBoard) === JSON.stringify(solved)) {
        setWon(true);
        setCoins((prev) => prev + 100);
        setScore((prev) => prev + 500);
        playBeep(800);
        triggerParticles();

        if (time < 60) {
          setAchievement("🏅 Solved under 1 minute!");
        }
      }
    }
  };

  const useHint = () => {
    if (hints <= 0) {
      alert("No hints left");
      return;
    }

    setHints((prev) => prev - 1);

    const emptyIndex = board.indexOf(0);

    const possibleMoves = [
      emptyIndex - 1,
      emptyIndex + 1,
      emptyIndex - size,
      emptyIndex + size,
    ].filter((i) => i >= 0 && i < board.length);

    if (possibleMoves.length > 0) {
      handleClick(possibleMoves[0]);
    }
  };

  const watchRewardAd = () => {
    const watched = window.confirm("📺 Watch reward ad for bonuses?");

    if (watched) {
      setCoins((prev) => prev + 50);
      setHints((prev) => prev + 5);
      playBeep(700);
      triggerParticles();
      alert("🎁 Reward received!");
    }
  };

  const nextLevel = () => {
    setLevel((prev) => prev + 1);
    setWon(false);
    setMoves(0);
    setTime(0);
    setBoard(createBoard(size));
  };

  const resetGame = () => {
    setWon(false);
    setMoves(0);
    setTime(0);
    setBoard(createBoard(size));
  };

  const formattedTime = useMemo(() => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, [time]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: themes[theme].background,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
        fontFamily: "Arial",
        overflow: "hidden",
        transition: "all 0.6s ease",
      }}
    >
      {particles.map((p) => (
        <div
          key={p}
          style={{
            position: "absolute",
            width: "12px",
            height: "12px",
            borderRadius: "50%",
            background: "white",
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            opacity: 0.7,
            animation: "float 1.5s ease-out",
          }}
        />
      ))}

      <div
        style={{
          width: "380px",
          padding: "24px",
          borderRadius: "28px",
          backdropFilter: "blur(14px)",
          background: themes[theme].card,
          color: "white",
          boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
        }}
      >
        <h1
          style={{
            textAlign: "center",
            fontSize: "54px",
            fontWeight: 900,
            letterSpacing: "2px",
            marginBottom: "20px",
            background: "linear-gradient(135deg,#ffffff,#38bdf8,#a855f7)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            textShadow: "0 0 25px rgba(56,189,248,0.4)",
          }}
        >
          🧩 Pro Puzzle
        </h1>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "15px",
            fontWeight: "bold",
            fontSize: "18px",
            textShadow: "0 0 10px rgba(255,255,255,0.3)",
          }}
        >
          <span>⭐ {score}</span>
          <span>🪙 {coins}</span>
          <span>💡 {hints}</span>
          <span>🏆 Lv {level}</span>
          <span>🔥 {streak}</span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "15px",
          }}
        >
          <span>⏱️ {formattedTime}</span>
          <span>🎯 {moves} moves</span>
        </div>

        <div style={{ marginBottom: "12px" }}>
          <label>Difficulty: </label>
          <select
            value={size}
            onChange={(e) => {
              const newSize = Number(e.target.value);
              setSize(newSize);
              setBoard(createBoard(newSize));
            }}
          >
            <option value={3}>Easy 3×3</option>
            <option value={4}>Medium 4×4</option>
            <option value={5}>Hard 5×5</option>
          </select>
        </div>

        <div style={{ marginBottom: "12px" }}>
          <label>Theme: </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as keyof typeof themes)}
          >
            {Object.keys(themes).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setChallengeMode((prev) => !prev)}
          style={{
            ...buttonStyle,
            marginBottom: "14px",
            background: challengeMode
              ? "linear-gradient(135deg,#f97316,#ef4444)"
              : "linear-gradient(135deg,#1e293b,#334155)",
            transform: challengeMode ? "scale(1.05)" : "scale(1)",
          }}
        >
          {challengeMode ? "🔥 Challenge ON" : "🎮 Challenge OFF"}
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${size}, 1fr)`,
            gap: "10px",
          }}
        >
          {board.map((num, index) => (
            <button
              key={index}
              onClick={() => handleClick(index)}
              style={{
                height: size === 5 ? "55px" : size === 4 ? "70px" : "85px",
                borderRadius: "16px",
                border: "none",
                fontSize: size === 5 ? "18px" : "24px",
                fontWeight: "bold",
                color: "white",
                cursor: "pointer",
                background:
                  num === 0
                    ? "rgba(255,255,255,0.1)"
                    : "linear-gradient(135deg,#3b82f6,#8b5cf6)",
                transition: "all 0.25s ease",
                transform: num !== 0 ? "scale(1)" : "scale(0.92)",
                boxShadow: num !== 0 ? "0 0 18px rgba(59,130,246,0.7)" : "none",
              }}
            >
              {num !== 0 ? num : ""}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
            marginTop: "18px",
          }}
        >
          <button
            onClick={resetGame}
            style={{
              ...buttonStyle,
              background: "linear-gradient(135deg,#2563eb,#7c3aed)",
            }}
          >
            🔄 Restart
          </button>
          <button
            onClick={useHint}
            style={{
              ...buttonStyle,
              background: "linear-gradient(135deg,#f59e0b,#f97316)",
            }}
          >
            💡 Hint
          </button>
          <button
            onClick={watchRewardAd}
            style={{
              ...buttonStyle,
              background: "linear-gradient(135deg,#8b5cf6,#ec4899)",
            }}
          >
            📺 Reward Ad
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`I scored ${score} in Pro Puzzle!`);
              alert("📤 Score copied to clipboard!");
            }}
            style={{
              ...buttonStyle,
              background: "linear-gradient(135deg,#06b6d4,#3b82f6)",
            }}
          >
            📤 Share Score
          </button>
        </div>

        {achievement && (
          <div style={{ marginTop: "14px", color: "#facc15" }}>
            {achievement}
          </div>
        )}

        <div
          style={{
            marginTop: "18px",
            padding: "12px",
            borderRadius: "14px",
            background: "rgba(255,255,255,0.08)",
          }}
        >
          <h3>🏅 Leaderboard (Demo)</h3>
          <p>1. You - {score}</p>
          <p>2. PuzzleMaster - 1200</p>
          <p>3. NeonPlayer - 950</p>
        </div>

        {won && (
          <div
            style={{
              marginTop: "18px",
              padding: "14px",
              borderRadius: "16px",
              background: "rgba(34,197,94,0.2)",
            }}
          >
            <h2>🎉 Puzzle Solved!</h2>
            <p>+100 Coins</p>
            <button onClick={nextLevel}>Next Level</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
