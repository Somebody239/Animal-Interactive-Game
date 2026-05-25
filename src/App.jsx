import React, { useState, useEffect } from 'react';
import { useGameState } from './hooks/useGameState.js';
import { usePlayer } from './hooks/usePlayer.js';
import { useGroups } from './hooks/useGroups.js';
import { usePlayers } from './hooks/usePlayers.js';
import { ROUNDS } from './config/rounds.js';
import { db, ref, set } from './config/firebase.js';

// Components
import { ToastProvider } from './components/Toast.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';

// Student Pages
import JoinScreen from './pages/student/JoinScreen.jsx';
import WaitingLobby from './pages/student/WaitingLobby.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import ScoreUpdate from './pages/student/ScoreUpdate.jsx';
import EndGame from './pages/student/EndGame.jsx';
import StudentLeaderboard from './pages/student/StudentLeaderboard.jsx';

// Teacher Pages
import AuthGate from './pages/teacher/AuthGate.jsx';
import Lobby from './pages/teacher/Lobby.jsx';
import RoundControl from './pages/teacher/RoundControl.jsx';
import ScorePublication from './pages/teacher/ScorePublication.jsx';
import EndGameControl from './pages/teacher/EndGameControl.jsx';

export default function App() {
  const isTeacherPath = 
    window.location.pathname.startsWith('/teacher') || 
    window.location.search.includes('teacher=true');

  return (
    <ToastProvider>
      <OfflineBanner />
      {isTeacherPath ? <TeacherFlow /> : <StudentFlow />}
    </ToastProvider>
  );
}

/* ============================================
   TEACHER FLOW
   ============================================ */
function TeacherFlow() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    sessionStorage.getItem('isTeacher') === 'true'
  );
  
  const { gameState, loading: gameLoading } = useGameState();
  const { players, loading: playersLoading } = usePlayers();
  const { groups, loading: groupsLoading } = useGroups();

  // Auto-initialize game state in Firebase to 'lobby' if empty
  useEffect(() => {
    if (!gameLoading && gameState === null && isAuthenticated) {
      const gameRef = ref(db, 'game');
      set(gameRef, {
        state: 'lobby',
        currentRound: 1,
        timerRunning: false,
        timerEnd: 0,
        leaderboardVisible: false,
        animalsRevealed: false,
        testMode: false
      }).catch(err => console.error("Failed to initialize game:", err));
    }
  }, [gameState, gameLoading, isAuthenticated]);

  if (!isAuthenticated) {
    return <AuthGate onAuthSuccess={() => setIsAuthenticated(true)} />;
  }

  if (gameLoading || playersLoading || groupsLoading || gameState === null) {
    return (
      <div className="page" style={{ justifyContent: 'center', minHeight: '100vh' }}>
        <span className="spinner"></span>
        <p style={{ marginTop: 'var(--space-md)' }}>Syncing game database...</p>
      </div>
    );
  }

  const currentRound = gameState?.currentRound || 1;

  const currentRoundConfig = ROUNDS[currentRound - 1];

  // Render teacher sub-dashboard based on current game state
  switch (gameState?.state) {
    case 'lobby':
      return <Lobby players={players} gameState={gameState} />;
    case 'round':
      return (
        <RoundControl
          gameState={gameState}
          players={players}
          groups={groups}
          currentRoundConfig={currentRoundConfig}
        />
      );
    case 'scoring':
      return (
        <ScorePublication
          gameState={gameState}
          players={players}
          groups={groups}
        />
      );
    case 'endgame':
      return <EndGameControl gameState={gameState} players={players} />;
    default:
      return (
        <div className="page" style={{ justifyContent: 'center' }}>
          <h2>Unknown Game State</h2>
          <button 
            onClick={() => window.location.reload()}
            className="btn btn--primary"
            style={{ marginTop: 'var(--space-md)' }}
          >
            Reload Dashboard
          </button>
        </div>
      );
  }
}

/* ============================================
   STUDENT FLOW
   ============================================ */
function StudentFlow() {
  const [playerId, setPlayerId] = useState(
    localStorage.getItem('animalGamePlayerId') || null
  );

  const { gameState, loading: gameLoading } = useGameState();
  const { player, loading: playerLoading } = usePlayer(playerId);
  const { groups, loading: groupsLoading } = useGroups();
  const { players } = usePlayers();

  const [locallyDismissed, setLocallyDismissed] = useState(false);

  // Reset player storage if player was deleted from database
  useEffect(() => {
    if (playerId && !playerLoading && !player) {
      localStorage.removeItem('animalGamePlayerId');
      localStorage.removeItem('animalGamePlayerName');
      setPlayerId(null);
    }
  }, [playerId, playerLoading, player]);

  // Reset local dismissal state when teacher hides the leaderboard
  const isLeaderboardVisible = gameState?.leaderboardVisible;
  useEffect(() => {
    if (!isLeaderboardVisible) {
      setLocallyDismissed(false);
    }
  }, [isLeaderboardVisible]);

  if (gameLoading || (playerId && playerLoading) || groupsLoading) {
    return (
      <div className="page" style={{ justifyContent: 'center', minHeight: '100vh' }}>
        <span className="spinner"></span>
        <p style={{ marginTop: 'var(--space-md)' }}>Connecting to server...</p>
      </div>
    );
  }

  // S1: Join Screen
  if (!playerId || !player) {
    return <JoinScreen onJoinSuccess={(id) => setPlayerId(id)} />;
  }

  // Intercept and show Leaderboard overlay during round/scoring if visible and not dismissed
  if (gameState?.state !== 'endgame' && isLeaderboardVisible && !locallyDismissed) {
    return (
      <StudentLeaderboard
        currentPlayerId={player.id}
        playerAnimal={player.animal}
        onClose={() => setLocallyDismissed(true)}
      />
    );
  }

  const currentRound = gameState?.currentRound || 1;
  const currentRoundConfig = ROUNDS[currentRound - 1];

  // Render student page based on current game state
  switch (gameState?.state) {
    case 'lobby':
      // S2: Waiting Lobby
      return <WaitingLobby playerName={player.name} />;
      
    case 'round':
      // S3 & S4 & S6 inside Dashboard
      return (
        <StudentDashboard
          player={player}
          players={players}
          groups={groups}
          gameState={gameState}
          currentRoundConfig={currentRoundConfig}
        />
      );
      
    case 'scoring':
      // S5: Score reveal / calculations review
      return <ScoreUpdate player={player} currentRound={currentRound} />;
      
    case 'endgame':
      // S7: End game / revealed leaderboard card flip
      return <EndGame player={player} />;
      
    default:
      return (
        <div className="page" style={{ justifyContent: 'center' }}>
          <h2>Connection lost</h2>
          <p>Please wait for game coordinator to start.</p>
        </div>
      );
  }
}
