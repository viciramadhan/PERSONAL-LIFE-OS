export type DivisionId =
  | 'financial'
  | 'family'
  | 'health'
  | 'career'
  | 'income'
  | 'personal_dev'
  | 'happiness';

export type PriorityLevel = 'high' | 'medium' | 'low';
export type GoalLevel = 'annual' | 'quarterly' | 'monthly';
export type GoalStatus = 'active' | 'postponed' | 'completed' | 'cancelled';
export type ActionHorizon = 'daily' | 'weekly' | 'monthly';
export type ActionStatus = 'todo' | 'in_progress' | 'done' | 'deferred';
export type TransactionType = 'income' | 'expense' | 'saving' | 'debt_payment';
export type AlertSeverity = 'high' | 'medium' | 'low';
export type AlertStatus = 'active' | 'acknowledged' | 'dismissed';

export type AdvisorMode =
  | 'monthly_review'
  | 'life_balance'
  | 'goal_progress'
  | 'financial_scenario'
  | 'early_warning'
  | 'strategic_recommendations'
  | 'ten_year_review';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  currency: string;
  theme: 'dark' | 'light';
  monthlyExpenseBudget: number;
  emergencyFundTargetMonths: number;
  targetSavingsRatio: number;
  createdAt: string;
  updatedAt: string;
}

export interface LifeDivision {
  id: DivisionId;
  userId: string;
  name: string;
  shortName: string;
  weight: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface KPIIndicator {
  id: string;
  userId: string;
  divisionId: DivisionId;
  name: string;
  target: number;
  actual: number | null;
  unit: string;
  weight: number;
  allowOverachievement: boolean;
  period: string; // YYYY-MM
  evidence: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type VisionCategory =
  | 'visi_utama'
  | 'finansial'
  | 'keluarga'
  | 'kesehatan'
  | 'karier'
  | 'pengembangan_diri'
  | 'gaya_hidup'
  | 'nilai_pribadi'
  | 'tidak_dikorbankan';

export interface LifeVision {
  id: string;
  userId: string;
  category: VisionCategory;
  title: string;
  description: string;
  targetYear: number;
  priority: PriorityLevel;
  progress: number;
  linkedGoalIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StrategicGoal {
  id: string;
  userId: string;
  level: GoalLevel;
  visionId?: string;
  parentId?: string;
  divisionId: DivisionId;
  title: string;
  description: string;
  startDate: string;
  targetDate: string;
  baseline: number;
  targetValue: number;
  actualValue: number;
  unit: string;
  priority: PriorityLevel;
  status: GoalStatus;
  postponedCount: number;
  evidence: string;
  dependencyIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ActionPlan {
  id: string;
  userId: string;
  title: string;
  horizon: ActionHorizon;
  divisionId: DivisionId;
  kpiId?: string;
  goalId?: string;
  deadline: string;
  isTopPriority: boolean;
  status: ActionStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  divisionId: DivisionId;
  category: string;
  title: string;
  numericValue?: number | null;
  unit?: string;
  mood: number; // 1-5
  satisfaction: number; // 1-5
  notes: string;
  photoThumbnail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  dedupeKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetItem {
  id: string;
  name: string;
  category: string;
  value: number;
}

export interface LiabilityItem {
  id: string;
  name: string;
  category: string;
  balance: number;
  monthlyPayment: number;
  interestRate: number;
}

export interface FinancialGoalItem {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
}

export interface FinancialBalanceSheet {
  id: string;
  userId: string;
  emergencyFundCurrent: number;
  emergencyFundTarget: number;
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  financialGoals: FinancialGoalItem[];
  customIncomeCategories: string[];
  customExpenseCategories: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LifeBalanceAssessment {
  id: string;
  userId: string;
  period: string; // YYYY-MM
  divisionId: DivisionId;
  importance: number; // 1-5
  satisfaction: number; // 1-5
  hoursPerWeek: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlySnapshot {
  id: string; // YYYY-MM
  userId: string;
  period: string; // YYYY-MM
  locked: boolean;
  overallKpiScore: number | null;
  lifeBalanceScore: number | null;
  dataCoveragePercent: number;
  netWorth: number;
  savingsRatio: number | null;
  totalIncome: number;
  totalExpenses: number;
  divisionScores: Record<DivisionId, number | null>;
  correctionCount: number;
  lastAuditRecordId?: string;
  summaryNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditRecord {
  id: string;
  userId: string;
  snapshotId: string;
  fieldPath: string;
  oldValue: string;
  newValue: string;
  reason: string;
  createdAt: string;
}

export interface AIRecommendationItem {
  title: string;
  divisionId?: DivisionId;
  supportingData: string;
  reasoning: string;
  assumptions: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  suggestedAction: string;
  adopted?: boolean;
}

export interface AIRecommendation {
  id: string;
  userId: string;
  mode: AdvisorMode;
  title: string;
  summary: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  facts: string[];
  assumptions: string[];
  risks?: string[];
  reflectionQuestions?: string[];
  items: AIRecommendationItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AdvisorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structuredItems?: AIRecommendationItem[];
  timestamp: string;
}

export interface LifeAlert {
  id: string;
  userId: string;
  ruleCode: string;
  divisionId?: DivisionId;
  severity: AlertSeverity;
  status: AlertStatus;
  condition: string;
  supportingData: string;
  possibleExplanations: string;
  suggestedReview: string;
  recommendedNextAction: string;
  createdAt: string;
  updatedAt: string;
}

export interface LifeOSState {
  profile: UserProfile;
  activePeriod: string; // YYYY-MM
  divisions: LifeDivision[];
  kpis: KPIIndicator[];
  visions: LifeVision[];
  goals: StrategicGoal[];
  actions: ActionPlan[];
  dailyLogs: DailyLog[];
  transactions: FinancialTransaction[];
  financeState: FinancialBalanceSheet;
  balanceAssessments: LifeBalanceAssessment[];
  snapshots: MonthlySnapshot[];
  auditRecords: AuditRecord[];
  aiRecommendations: AIRecommendation[];
  chatHistory: AdvisorChatMessage[];
  alertOverrides: Record<string, AlertStatus>;
}
