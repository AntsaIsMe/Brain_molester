export interface StatusBadgeProps {
  /** Texte d'etat deja localise. */
  label: string;
  active?: boolean;
  error?: boolean;
}

/**
 * Pastille d'etat combinant texte + forme (pas seulement la couleur),
 * pour rester compréhensible par un lecteur d'ecran.
 */
export function StatusBadge({ label, active = false, error = false }: StatusBadgeProps) {
  const modifier = error ? 'aureo-status--error' : active ? 'aureo-status--active' : '';
  return (
    <span className={`aureo-status ${modifier}`.trim()}>
      <span className="aureo-status-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}