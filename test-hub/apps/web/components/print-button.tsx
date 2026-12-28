'use client';
import { Printer } from 'lucide-react';
import { btnGhost } from './ui';
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${btnGhost} no-print`}>
      <Printer size={16} aria-hidden /> Print / Save PDF
    </button>
  );
}
