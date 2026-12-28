import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
// SEO alias: /mcqs/computer-science → /subjects/computer-science (single canonical page, no duplicate content)
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { alternates: { canonical: `/subjects/${slug}` } };
}
export default async function McqsAlias({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/subjects/${slug}`);
}
