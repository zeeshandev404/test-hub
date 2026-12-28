import 'dotenv/config';
import { connectDb, count } from './store';
async function main() {
  const mode = await connectDb();
  console.log(`Seed complete (${mode}). Authorities=${await count('authorities')} Departments=${await count('departments')} Subjects=${await count('subjects')} Jobs=${await count('jobs')} DemoMCQs=${await count('mcqs')} PastPapers=${await count('pastPapers')} (intentionally 0 — upload real papers in admin).`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
