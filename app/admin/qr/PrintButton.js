'use client';

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-forest text-cream px-5 py-2.5 text-xs uppercase tracking-widest hover:bg-forest-dark"
    >
      Print
    </button>
  );
}
