import { ReactNode } from 'react';

interface ModalFooterProps {
  children: ReactNode;
}

export function ModalFooter({ children }: ModalFooterProps) {
  return <footer className="modal-footer">{children}</footer>;
}
