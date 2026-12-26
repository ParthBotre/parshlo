import { redirect } from 'next/navigation';

export default function DoctorActivityRedirectPage(): never {
  redirect('/admin/drx');
}
