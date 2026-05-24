import { ANIMALS } from '../config/animals.js';

/**
 * Animal profile card component — shows a student's animal details
 */
export default function AnimalCard({ animalKey, showDetails = true, flipped = false }) {
  const animal = ANIMALS[animalKey];
  if (!animal) return null;

  return (
    <div
      className={`card card--animal ${flipped ? 'animate-flip' : 'animate-fadeIn'}`}
      style={{ '--animal-color': animal.color }}
    >
      <div style={{ textAlign: 'center', marginBottom: 'var(--space-md)' }}>
        <div style={{ fontSize: '4rem', lineHeight: 1 }}>{animal.emoji}</div>
        <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginTop: 'var(--space-sm)' }}>
          {animal.name}
        </h2>
        <span className="badge badge--gold" style={{ marginTop: 'var(--space-xs)' }}>
          {animal.habitat}
        </span>
      </div>

      {showDetails && (
        <>
          <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 'var(--space-md)' }}>
            "{animal.flavour}"
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            <DetailRow icon="🚶" label="Movement" value={animal.movement} />
            <DetailRow icon="🗣️" label="Speech" value={animal.speech} />
            <DetailRow icon="👥" label="Group Rule" value={animal.groupRule} />
            <DetailRow icon="⭐" label="Points" value={animal.pointRule} />
            {animal.startBonus > 0 && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(255, 207, 86, 0.15), rgba(255, 207, 86, 0.05))',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-sm) var(--space-md)',
                fontWeight: 700,
                color: '#A07A00',
              }}>
                🏆 Start Bonus: +{animal.startBonus} point{animal.startBonus > 1 ? 's' : ''} each round
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <div style={{
      display: 'flex',
      gap: 'var(--space-sm)',
      padding: 'var(--space-sm) var(--space-md)',
      background: 'var(--bg-warm)',
      borderRadius: 'var(--radius-md)',
      fontSize: 'var(--font-size-sm)',
    }}>
      <span style={{ flexShrink: 0 }}>{icon}</span>
      <div>
        <strong>{label}:</strong> {value}
      </div>
    </div>
  );
}
