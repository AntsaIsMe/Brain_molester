import { IonButton, IonIcon } from '@ionic/react';
import type { ComponentProps, ReactNode } from 'react';

type IonButtonProps = ComponentProps<typeof IonButton>;

export interface AccessibleButtonProps extends Omit<IonButtonProps, 'aria-label'> {
  /** Nom accessible lu par TalkBack / VoiceOver. Obligatoire. */
  ariaLabel: string;
  /** Visuel optionnel. L'icone est toujours masquee aux lecteurs d'ecran. */
  icon?: ReactNode;
  children?: ReactNode;
}

/**
 * Bouton accessible.
 * - `ariaLabel` est toujours fourni (meme pour un bouton avec texte visible,
 *   afin de garantir un nom explicite et stable).
 * - Les icones sont marquees `aria-hidden` pour ne pas etre annoncees.
 */
export function AccessibleButton({
  ariaLabel,
  icon,
  children,
  ...rest
}: AccessibleButtonProps) {
  return (
    <IonButton {...rest} aria-label={ariaLabel}>
      {icon ? (
        <span aria-hidden="true" className="aureo-btn-icon">
          {icon}
        </span>
      ) : null}
      {children ? <span>{children}</span> : null}
    </IonButton>
  );
}

/** Enveloppe une icone decorative pour l'ignorer des lecteurs d'ecran. */
export function DecorativeIcon({ children }: { children: ReactNode }) {
  return <span aria-hidden="true">{children}</span>;
}

export { IonIcon };