import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
export const metadata: Metadata = { title: "Contact Us", description: "We read every message. For content corrections, include the page URL and, where possible, an official source.", alternates: { canonical: '/contact' } };
export default function Page() {
  return <LegalPage title="Contact Us" intro="We read every message. For content corrections, include the page URL and, where possible, an official source." sections={[["Email", "Set your public contact email in Admin \u2192 Website Settings, then publish it here. Until then, reach the site owner through the channel where you found Test Hub."], ["Content corrections", "If an MCQ answer, explanation or past-paper detail looks wrong, tell us the exact question and the correct source. Verified corrections are applied and the item is re-marked."], ["Advertising and partnerships", "For sponsorship or educational partnerships, contact us with your organisation, audience and proposal. We do not sell exam questions, leaked papers or guaranteed results \u2014 ever."]]} />;
}
