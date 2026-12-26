import { type Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Gynae Spotlight',
  robots: { index: false, follow: false },
};

// Archived: GynaeShowcase component remains intact in src/components/gynae-showcase.tsx.
export default function GynaeSpotlightPage(): never {
  redirect('/home');
}
