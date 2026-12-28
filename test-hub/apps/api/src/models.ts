import mongoose, { Schema } from 'mongoose';
// All 24+ domain models. `strict:false` keeps admin-defined extension fields (custom subjects,
// SEO overrides) without migrations, while the fields below are typed, indexed and validated.
const base = { id: { type: String, required: true, unique: true, index: true }, slug: { type: String, index: true }, status: { type: String, index: true, default: 'draft' } };
const mk = (name: string, fields: Record<string, any> = {}, textFields: string[] = []) => {
  if (mongoose.models[name]) return mongoose.models[name];
  const schema = new Schema({ ...base, ...fields }, { timestamps: true, strict: false });
  if (textFields.length) schema.index(Object.fromEntries(textFields.map(f => [f, 'text'])));
  return mongoose.model(name, schema);
};
export const COLLECTIONS = [
  'users','roles','subjects','topics','mcqs','authorities','departments','jobs','syllabi','pastPapers',
  'mockTests','testSessions','testAttempts','userAnswers','bookmarks','typingAttempts','currentAffairs',
  'files','aiUsage','adSettings','websiteSettings','notifications','contentSources','auditLogs','articles',
  'guessPapers','analyticsEvents','refreshTokens','orders','payments','entitlements',
] as const;
export type Collection = typeof COLLECTIONS[number];
const modelName = (c: string) => c.replace(/s$/, '').replace(/^\w/, ch => ch.toUpperCase()) + (c === 'mcqs' ? 'Q' : '');
export const MODELS: Record<string, mongoose.Model<any>> = {
  users: mk('User', { email: { type: String, unique: true, index: true }, role: { type: String, index: true, default: 'student' }, name: String }),
  roles: mk('Role', { name: String, permissions: [String] }),
  subjects: mk('Subject', { name: String, topics: [String] }, ['name', 'description']),
  topics: mk('Topic', { subjectSlug: { type: String, index: true }, name: String }),
  mcqs: mk('MCQ', { subjectSlug: { type: String, index: true }, topic: { type: String, index: true }, difficulty: { type: String, index: true }, question: String, verificationStatus: String }, ['question', 'explanation']),
  authorities: mk('TestingAuthority', { name: String, shortName: String }, ['name', 'shortName']),
  departments: mk('Department', { name: String }, ['name', 'description']),
  jobs: mk('Job', { title: String, authoritySlug: { type: String, index: true }, departmentSlug: { type: String, index: true } }, ['title', 'overview']),
  syllabi: mk('Syllabus', { jobSlug: { type: String, index: true } }),
  pastPapers: mk('PastPaper', { title: String, authoritySlug: { type: String, index: true }, departmentSlug: { type: String, index: true }, jobSlug: String, year: { type: Number, index: true }, solved: Boolean, verified: Boolean }, ['title', 'description']),
  mockTests: mk('MockTest', { title: String, jobSlug: String }),
  testSessions: mk('TestSession', { userId: { type: String, index: true }, expiresAt: Date }),
  testAttempts: mk('TestAttempt', { userId: { type: String, index: true }, percentage: Number }),
  userAnswers: mk('UserAnswer', { attemptId: { type: String, index: true }, questionId: String }),
  bookmarks: mk('Bookmark', { userId: { type: String, index: true }, mcqId: String }),
  typingAttempts: mk('TypingAttempt', { userId: { type: String, index: true }, language: String, wpm: Number }),
  currentAffairs: mk('CurrentAffair', { title: String, publishedAt: Date }, ['title', 'body']),
  files: mk('UploadedFile', { filename: String, url: String, mimeType: String, size: Number }),
  aiUsage: mk('AIUsage', { userId: String, feature: String, tokens: Number }),
  adSettings: mk('AdvertisementSettings', {}),
  websiteSettings: mk('WebsiteSettings', {}),
  notifications: mk('Notification', { userId: { type: String, index: true }, read: Boolean }),
  contentSources: mk('ContentSource', { name: String, url: String }),
  auditLogs: mk('AuditLog', { actorId: String, action: String, entity: String }),
  articles: mk('Article', { title: String, category: { type: String, index: true } }, ['title', 'body']),
  guessPapers: mk('GuessPaper', { userId: { type: String, index: true }, title: String }),
  analyticsEvents: mk('AnalyticsEvent', { type: { type: String, index: true }, path: String }),
  refreshTokens: mk('RefreshToken', { userId: { type: String, index: true }, tokenHash: String, expiresAt: Date }),
  orders: mk('Order', { userId: { type: String, index: true }, jobSlug: { type: String, index: true }, txnRefNo: { type: String, index: true }, amountPaisa: Number, currency: String, product: String }),
  payments: mk('Payment', { orderId: { type: String, index: true }, userId: { type: String, index: true }, txnRefNo: { type: String, index: true }, provider: String, amountPaisa: Number }),
  entitlements: mk('Entitlement', { userId: { type: String, index: true }, jobSlug: { type: String, index: true }, product: String, orderId: String }),
};
export { modelName };
