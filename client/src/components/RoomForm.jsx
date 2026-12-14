import { useState } from 'react';

const EMPTY = { name: '', floor: '', capacity: '', equipment: '' };

// Formulário para criar ou editar uma sala
export default function RoomForm({ initial, onSubmit, onCancel, submitLabel }) {
  const [values, setValues] = useState(
    initial
      ? {
          name: initial.name ?? '',
          floor: initial.floor ?? '',
          capacity: String(initial.capacity ?? ''),
          equipment: initial.equipment ?? '',
        }
      : EMPTY
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idPrefix = initial ? `edit-${initial.id}` : 'new';

  function update(field) {
    return (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const capacity = Number(values.capacity);
    if (!values.name.trim()) {
      setError('Dá um nome à sala, por exemplo "Sala 3.01"');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) {
      setError('A capacidade tem de ser um número entre 1 e 50');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: values.name.trim(),
        floor: values.floor.trim() || null,
        capacity,
        equipment: values.equipment.trim() || null,
      });
      if (!initial) setValues(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="room-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="room-form-grid">
        <div className="field">
          <label htmlFor={`${idPrefix}-name`}>Nome</label>
          <input
            id={`${idPrefix}-name`}
            value={values.name}
            onChange={update('name')}
            placeholder="Sala 3.01"
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-floor`}>Piso</label>
          <input
            id={`${idPrefix}-floor`}
            value={values.floor}
            onChange={update('floor')}
            placeholder="Piso 3"
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-capacity`}>Capacidade</label>
          <input
            id={`${idPrefix}-capacity`}
            type="number"
            min="1"
            max="50"
            inputMode="numeric"
            value={values.capacity}
            onChange={update('capacity')}
            placeholder="6"
            required
          />
        </div>

        <div className="field field-wide">
          <label htmlFor={`${idPrefix}-equipment`}>Equipamento</label>
          <input
            id={`${idPrefix}-equipment`}
            value={values.equipment}
            onChange={update('equipment')}
            placeholder="Quadro branco, Projetor"
            aria-describedby={`${idPrefix}-equipment-hint`}
          />
          <p id={`${idPrefix}-equipment-hint`} className="hint">
            Separa cada item com uma vírgula.
          </p>
        </div>
      </div>

      <div className="room-form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'A guardar…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-quiet" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
