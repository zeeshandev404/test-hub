import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
export const metadata: Metadata = { title: 'Refund Policy', description: 'When Test Hub refunds a Rs. 100 guess paper payment made with JazzCash.', alternates: { canonical: '/refund-policy' } };
export default function Page() {
  return <LegalPage title="Refund Policy" intro="A job guess paper costs Rs. 100, paid once with JazzCash after a free 5-question preview. This page explains when that payment is refunded." sections={[
    ['What you are buying', 'One unlocked guess paper for one job/post on your Test Hub account: the full predicted practice paper with answers and explanations. A guess paper is generated from the syllabus distribution, past-paper pattern and our question bank. It is a prediction for practice only — it is not a leaked paper and it does not guarantee that any question will appear in your exam.'],
    ['Refunds we always give', 'We refund the full Rs. 100 if: (1) you were charged but the paper did not unlock on your account; (2) you were charged twice for the same paper; or (3) a technical fault on our side made the unlocked paper unusable and we cannot fix it.'],
    ['Refunds we do not give', 'Because the preview shows the paper style before you pay and the full paper is delivered instantly, we do not refund simply because you changed your mind after unlocking, or because the real exam questions were different — a guess paper is a prediction, never a guarantee.'],
    ['How to request a refund', 'Use the Contact page within 7 days of payment and include your account email, the job/post name, and your JazzCash transaction reference. We verify the order in our system and reply with the outcome.'],
    ['How and when you are paid back', 'Approved refunds are sent back through JazzCash to the account that paid, where JazzCash supports it, otherwise by an agreed JazzCash transfer. We process approved refunds within 7 working days; JazzCash may take additional time to credit your account.'],
  ]} />;
}
