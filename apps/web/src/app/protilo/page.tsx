import { type Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Protilo Protein Powders',
  robots: { index: false, follow: false },
};

// Archived: ProtiloShowcase component remains intact in src/components/protilo-showcase.tsx.
export default function ProtiloPage(): never {
  redirect('/home');
}
