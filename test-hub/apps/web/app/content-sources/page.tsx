import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
export const metadata: Metadata = { title: "Content Sources Policy", description: "Where Test Hub content comes from, and how to judge it.", alternates: { canonical: '/content-sources' } };
export default function Page() {
  return <LegalPage title="Content Sources Policy" intro="Where Test Hub content comes from, and how to judge it." sections={[["Official sources first", "Syllabus, eligibility and exam-pattern information should always be confirmed against the official advertisement of PPSC, FPSC, NTS or the relevant department. Job pages say so explicitly."], ["Question bank", "Questions are original, editor-reviewed, or imported with a recorded source. Each MCQ stores its origin (original, import, AI-draft or demonstration) and verification status."], ["Current affairs", "Published by editors with a source link and date. We do not auto-generate news or present AI output as reporting."]]} />;
}
