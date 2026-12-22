import { ReactNode } from 'react';
import { CloseButton } from './CloseButton';

interface ModalHeaderProps {
  onClose: () => void;
  children: ReactNode;
}

export function ModalHeader({ onClose, children }: ModalHeaderProps) {
  return (
    <header className="modal-header">
      {children}
      <CloseButton onClick={onClose} />
    </header>
  );
}
