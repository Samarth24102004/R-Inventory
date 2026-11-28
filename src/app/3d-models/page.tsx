import { redirect } from 'next/navigation';

export default function ThreeDModelsPage() {
  redirect('/simulation?type=model');
}
