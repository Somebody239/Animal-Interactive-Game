import React from 'react';
import { db, ref, update, set } from '../../config/firebase.js';
import { useToast } from '../../components/Toast.jsx';
import { ANIMALS } from '../../config/animals.js';

export default function EndGameControl({ gameState, players }) {
  const addToast = useToast();

  const allPlayers = Object.entries(players || {}).map(([id, p]) => ({ id, ...p }));
  const overallSorted = [...allPlayers].sort((a, b) => b.score - a.score);

  // 1. Overall Awards
  const overallMaxScore = allPlayers.length > 0 ? Math.max(...allPlayers.map(p => p.score)) : 0;
  const overallMinScore = allPlayers.length > 0 ? Math.min(...allPlayers.map(p => p.score)) : 0;
  const overallWinners = allPlayers.filter(p => p.score === overallMaxScore && p.score > 0);
  const overallLastPlaces = allPlayers.filter(p => p.score === overallMinScore);

  // 2. Animal-Specific Awards
  const animalGroups = ['chicken', 'rabbit', 'cow', 'dog', 'cat'];
  const awardsByAnimal = animalGroups.map(key => {
    const groupPlayers = allPlayers.filter(p => p.animal === key);
    const anim = ANIMALS[key];
    if (groupPlayers.length === 0) {
      return { key, anim, empty: true };
    }
    const scores = groupPlayers.map(p => p.score);
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);
    const best = groupPlayers.filter(p => p.score === maxScore);
    const worst = groupPlayers.filter(p => p.score === minScore);
    const allTied = maxScore === minScore;

    return {
      key,
      anim,
      players: groupPlayers,
      maxScore,
      minScore,
      best,
      worst,
      allTied,
      empty: false
    };
  });

  const birdPlayers = allPlayers.filter(p => p.animal === 'bird');

  const handleToggleLeaderboard = async () => {
    try {
      const visible = !gameState?.leaderboardVisible;
      await update(ref(db, 'game'), { leaderboardVisible: visible });
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevealAnimals = async () => {
    try {
      await update(ref(db, 'game'), { animalsRevealed: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetGame = async () => {
    if (window.confirm('Are you sure you want to reset the game? This will clear all players and restart the lobby.')) {
      try {
        await set(ref(db, '/'), {
          game: {
            state: 'lobby',
            currentRound: 1,
            timerRunning: false,
            timerEnd: 0,
            leaderboardVisible: false,
            animalsRevealed: false
          },
          players: null,
          groups: null,
          logs: null
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handlePrintCards = () => {
    const printWindow = window.open('', '_blank');
    
    let cardsHtml = '';
    overallSorted.forEach(p => {
      const anim = ANIMALS[p.animal];
      if (!anim) return;
      
      cardsHtml += `
        <div class="print-card">
          <div class="emoji">${anim.emoji}</div>
          <div class="name">${anim.name}</div>
          <div class="assigned-to">Assigned to: ${p.name}</div>
          <hr />
          <div class="rule"><strong>Habitat:</strong> ${anim.habitat}</div>
          <div class="rule"><strong>Movement:</strong> ${anim.movement}</div>
          <div class="rule"><strong>Speech:</strong> ${anim.speech}</div>
          <div class="rule"><strong>Group Rule:</strong> ${anim.groupRule}</div>
          <div class="rule"><strong>Points:</strong> ${anim.pointRule}</div>
          <div class="footer">Do not show this card to other students.</div>
        </div>
      `;
    });

    printWindow.document.write(`
      <html>
        <head>
          <title>Print Animal Cards</title>
          <style>
            body { font-family: system-ui; display: flex; flex-wrap: wrap; gap: 20px; justify-content: center; padding: 20px; }
            .print-card { width: 300px; border: 2px solid #2D2016; border-radius: 12px; padding: 20px; box-sizing: border-box; background: #FFF8F0; page-break-inside: avoid; }
            .emoji { font-size: 3rem; text-align: center; }
            .name { font-size: 1.5rem; font-weight: 800; text-align: center; color: #2D2016; margin-bottom: 4px; }
            .assigned-to { font-size: 0.9rem; text-align: center; color: #8B7355; margin-bottom: 12px; font-weight: bold; }
            hr { border: 0; border-top: 1px solid #B8A080; margin: 12px 0; }
            .rule { font-size: 0.85rem; margin-bottom: 8px; line-height: 1.4; }
            .footer { font-size: 0.75rem; text-align: center; color: #FF7B7B; font-weight: bold; margin-top: 16px; text-transform: uppercase; }
            @media print {
              body { padding: 0; }
              .print-card { border: 1px solid #ccc; }
            }
          </style>
        </head>
        <body>
          ${cardsHtml}
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const debriefCards = [
    {
      title: "1. Speciesism & Systemic Inequality",
      desc: "Highlight how the game was rigged. Cats and Birds had huge advantages (+1/+2 start bonuses) and total freedom, while Chickens, Rabbits, and Cows were severely restricted. Ask: What parallels do you see in how society treats companion animals vs. farmed/research animals?"
    },
    {
      title: "2. Advocacy & Voicelessness (Round 2)",
      desc: "Look at the Rabbits. They were completely silent and couldn't create groups. Ask: How hard was it to advocate for them? Did Cats and Birds notice their signals, or did they only group with other talkative/free animals?"
    },
    {
      title: "3. Solidarity & Sacrifice (Round 4)",
      desc: "Ask the Cats and Birds who volunteered to forfeit their start bonus to include Chickens or Rabbits: Why did you do it? To those who didn't: What stopped you? Did you prioritize your own score over the survival of others?"
    },
    {
      title: "4. CST & Human Solidarity Connection",
      desc: "Catholic Social Teaching emphasizes solidarity and the preferential option for the vulnerable. Ask: How does this game reflect our moral duty to speak up for those without a voice in our society?"
    }
  ];

  return (
    <div className="page page--wide animate-fadeIn" style={{ gap: 'var(--space-lg)', paddingBottom: 'var(--space-2xl)' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderBottom: '2px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900 }}>
            End Game Dashboard
          </h1>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
            Debrief the simulation, print cards, or reset lobby.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <button onClick={handlePrintCards} className="btn btn--secondary">
            Print Assigned Cards
          </button>
          <button onClick={handleResetGame} className="btn btn--danger">
            Reset Game
          </button>
        </div>
      </div>

      {/* Control panel buttons */}
      <div className="card" style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={handleToggleLeaderboard}
          className={`btn ${gameState?.leaderboardVisible ? 'btn--success' : 'btn--secondary'}`}
          style={{ flex: 1, minWidth: '240px' }}
        >
          {gameState?.leaderboardVisible ? 'Student Leaderboard: Visible' : 'Student Leaderboard: Hidden'}
        </button>
        
        <button
          onClick={handleRevealAnimals}
          className={`btn ${gameState?.animalsRevealed ? 'btn--success' : 'btn--primary'}`}
          style={{ flex: 1, minWidth: '240px' }}
        >
          {gameState?.animalsRevealed ? 'Animal Identities: Flipped & Revealed' : 'Reveal & Flip All Animals'}
        </button>
      </div>

      {/* Overall Class Awards Banner */}
      {allPlayers.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)', width: '100%' }}>
          {/* Overall Winner Card */}
          <div className="card card--glass animate-scaleIn" style={{ borderLeft: '5px solid var(--accent-gold)', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
              <span style={{ fontSize: '2rem' }}>🏆</span>
              <div>
                <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 900, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Overall Winner</h3>
                <p style={{ fontSize: 'var(--font-size-md)', fontWeight: 800 }}>
                  {overallWinners.length > 0
                    ? overallWinners.map(w => `${w.name} (${ANIMALS[w.animal]?.emoji} ${ANIMALS[w.animal]?.name})`).join(', ')
                    : 'N/A'}
                </p>
              </div>
            </div>
            <div style={{ alignSelf: 'flex-end', fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--accent-coral)' }}>
              Score: {overallMaxScore} pts
            </div>
          </div>

          {/* Overall Last Place Card */}
          <div className="card card--glass animate-scaleIn" style={{ borderLeft: '5px solid var(--accent-coral)', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
              <span style={{ fontSize: '2rem' }}>📉</span>
              <div>
                <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 900, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Overall Last Place</h3>
                <p style={{ fontSize: 'var(--font-size-md)', fontWeight: 800 }}>
                  {overallLastPlaces.length > 0
                    ? overallLastPlaces.map(w => `${w.name} (${ANIMALS[w.animal]?.emoji} ${ANIMALS[w.animal]?.name})`).join(', ')
                    : 'N/A'}
                </p>
              </div>
            </div>
            <div style={{ alignSelf: 'flex-end', fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--accent-coral)' }}>
              Score: {overallMinScore} pts
            </div>
          </div>
        </div>
      )}

      {/* Animal-Specific Performance Awards */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 900, borderBottom: '2px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-xs)' }}>
          🐾 Animal Group Performance & Recognitions
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
          {awardsByAnimal.map(group => {
            if (group.empty) return null;
            return (
              <div 
                key={group.key} 
                className="card card--animal animate-scaleIn"
                style={{ 
                  '--animal-color': group.anim.color,
                  background: 'var(--bg-cream)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-sm)',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', borderBottom: '1px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-xs)' }}>
                  <span style={{ fontSize: '1.5rem' }}>{group.anim.emoji}</span>
                  <span style={{ fontWeight: 900, fontSize: 'var(--font-size-md)' }}>{group.anim.name} Group</span>
                </div>
                
                {group.allTied ? (
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                    🤝 <strong>All Tied:</strong> Everyone scored <strong>{group.maxScore} pts</strong> ({group.players.map(p => p.name).join(', ')})
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', fontSize: 'var(--font-size-sm)' }}>
                    <div>
                      🥇 <strong>Best:</strong> {group.best.map(p => p.name).join(', ')} <span style={{ color: 'var(--accent-mint-hover)', fontWeight: 800 }}>({group.maxScore} pts)</span>
                    </div>
                    <div>
                      📉 <strong>Worst:</strong> {group.worst.map(p => p.name).join(', ')} <span style={{ color: 'var(--accent-coral)', fontWeight: 800 }}>({group.minScore} pts)</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Bird(s) Card */}
          {birdPlayers.length > 0 && (
            <div 
              className="card card--animal animate-scaleIn"
              style={{ 
                '--animal-color': ANIMALS.bird.color,
                background: 'var(--bg-cream)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', borderBottom: '1px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-xs)' }}>
                <span style={{ fontSize: '1.5rem' }}>🐦</span>
                <span style={{ fontWeight: 900, fontSize: 'var(--font-size-md)' }}>Wild Bird Performer(s)</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', fontSize: 'var(--font-size-sm)' }}>
                {birdPlayers.map(p => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{p.name}</span>
                    <strong style={{ color: 'var(--text-secondary)' }}>{p.score} pts</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 'var(--space-lg)', width: '100%' }}>
        
        {/* Left Column: Final Leaderboard */}
        <div className="card" style={{ padding: 'var(--space-sm)' }}>
          <h2 style={{ padding: 'var(--space-md) var(--space-md) var(--space-xs)', fontSize: 'var(--font-size-lg)', fontWeight: 900 }}>
            Final Class Standings (Revealed)
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {overallSorted.map((p, index) => {
              const rank = index + 1;
              const anim = ANIMALS[p.animal];

              return (
                <div
                  key={p.id}
                  className="leaderboard-row"
                  style={{ justifyContent: 'space-between' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                    <span className={`leaderboard-rank leaderboard-rank--${rank <= 3 ? rank : 'other'}`}>
                      {rank}
                    </span>
                    <span style={{ fontSize: '1.5rem' }}>{anim?.emoji || '❓'}</span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className="leaderboard-name">{p.name}</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                        {anim?.name || 'Spectator'}
                      </span>
                    </div>
                  </div>
                  <span className="leaderboard-score">{p.score} pts</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Discussion Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 900 }}>
            Classroom Debrief Guide
          </h2>
          {debriefCards.map((card, i) => (
            <div key={i} className="card card--warm animate-scaleIn" style={{ borderLeft: '4px solid var(--accent-lavender)' }}>
              <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, marginBottom: 'var(--space-xs)', color: 'var(--text-primary)' }}>
                {card.title}
              </h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {card.desc}
              </p>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
