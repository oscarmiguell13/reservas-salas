// A "placa da porta" da sala: o número em destaque, como na entrada da sala
export default function RoomPlaque({ name, size = 'md' }) {
  const number = name.replace(/^sala\s*/i, '');
  return (
    <div className={`plaque plaque-${size}`} aria-hidden="true">
      <span className="plaque-number">{number}</span>
    </div>
  );
}
