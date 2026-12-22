import { ReactNode } from 'react';

interface ModalBodyProps {
  children: ReactNode;
}

export function ModalBody({ children }: ModalBodyProps) {
  return <div className="modal-body">{children}</div>;
}
