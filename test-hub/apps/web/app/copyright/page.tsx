import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
export const metadata: Metadata = { title: "Copyright Policy", description: "We respect the intellectual property of testing authorities, authors and publishers.", alternates: { canonical: '/copyright' } };
export default function Page() {
  return <LegalPage title="Copyright Policy" intro="We respect the intellectual property of testing authorities, authors and publishers." sections={[["Past papers", "Historical papers belong to their respective authorities. We share them for educational preparation with attribution and a source link, and remove material promptly on a valid rights-holder request."], ["Original content", "Our MCQs, explanations, articles and design are original or licensed. Do not scrape or republish them commercially without written permission."], ["Takedown requests", "Send the URL, proof of rights and the material concerned via the Contact page. Valid requests are actioned without delay."]]} />;
}
