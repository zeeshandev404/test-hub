import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
export const metadata: Metadata = { title: "Editorial Policy", description: "Accuracy and honesty are the product. This policy governs everything we publish.", alternates: { canonical: '/editorial-policy' } };
export default function Page() {
  return <LegalPage title="Editorial Policy" intro="Accuracy and honesty are the product. This policy governs everything we publish." sections={[["Verification", "MCQs carry source and verification fields. Unverified and demonstration content is labelled. Past papers are published only with a source reference; fabricated papers are never created."], ["No fake signals", "We do not publish fake statistics, testimonials, ratings, exam dates or user activity. Dashboard and admin figures are counted from real data."], ["Corrections", "Errors reported with a reliable source are corrected promptly and the item's verification status is updated."], ["AI use", "AI assists with syllabus extraction, categorisation and draft explanations. AI-generated material is identified, schema-validated and subject to review before it is treated as verified content."]]} />;
}
