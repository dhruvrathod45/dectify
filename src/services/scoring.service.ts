import { config } from '../config';

export class LeadScoringService {
  /**
   * Calculates the overall lead score based on the formula:
   * score = 0.40 * budget_fit + 0.30 * engagement + 0.30 * source_quality
   */
  public static calculateScore(
    budgetInr: number | null | undefined,
    inquiryDate: Date | string | null | undefined,
    message: string | null | undefined,
    source: string | null | undefined,
  ): number {
    const budgetFitScore = this.calculateBudgetFit(budgetInr);
    const engagementScore = this.calculateEngagement(inquiryDate, message);
    const sourceQualityScore = this.calculateSourceQuality(source);

    const weights = config.scoring.weights;
    const finalScore =
      weights.budgetFit * budgetFitScore +
      weights.engagement * engagementScore +
      weights.sourceQuality * sourceQualityScore;

    // Return integer score, clamped between 0 and 100
    return Math.max(0, Math.min(100, Math.round(finalScore)));
  }

  /**
   * Calculates the Budget Fit score:
   * - Preferred: 5,000,000 to 20,000,000 = 100
   * - Below 2,500,000 = 0
   * - Above 30,000,000 = 0
   * - Between 2.5M and 5M: Linear decay from 0 to 100
   * - Between 20M and 30M: Linear decay from 100 to 0
   * - Invalid: 50
   */
  public static calculateBudgetFit(budgetInr: number | null | undefined): number {
    const rules = config.scoring.budgetFit;

    if (budgetInr === null || budgetInr === undefined || isNaN(budgetInr) || budgetInr < 0) {
      return rules.scoreInvalid; // 50
    }

    if (budgetInr >= rules.preferredMin && budgetInr <= rules.preferredMax) {
      return rules.scorePreferred; // 100
    }

    if (budgetInr < rules.hardMin) {
      return rules.scoreZero; // 0
    }

    if (budgetInr > rules.hardMax) {
      return rules.scoreZero; // 0
    }

    if (budgetInr < rules.preferredMin) {
      // Linear interpolation between hardMin (2.5M) and preferredMin (5M)
      // formula: ((budget - hardMin) / (preferredMin - hardMin)) * 100
      const range = rules.preferredMin - rules.hardMin;
      const progress = budgetInr - rules.hardMin;
      return (progress / range) * rules.scorePreferred;
    } else {
      // Linear interpolation between preferredMax (20M) and hardMax (30M)
      // formula: ((hardMax - budget) / (hardMax - preferredMax)) * 100
      const range = rules.hardMax - rules.preferredMax;
      const progress = rules.hardMax - budgetInr;
      return (progress / range) * rules.scorePreferred;
    }
  }

  /**
   * Calculates the Engagement score:
   * - Recency:
   *   - 0-7 days = 80
   *   - 7-60 days = Linear decay from 80 to 0
   *   - Older than 60 days = 0
   * - Message exists: +20
   * - Maximum score: 100
   */
  public static calculateEngagement(
    inquiryDateVal: Date | string | null | undefined,
    message: string | null | undefined,
  ): number {
    const rules = config.scoring.engagement;

    if (!inquiryDateVal) {
      // Fallback: if inquiryDate is missing, default to maximum recency score
      return Math.min(rules.maxScore, rules.recencyMaxScore + (message ? rules.messageBoost : 0));
    }

    const inquiryDate = inquiryDateVal instanceof Date ? inquiryDateVal : new Date(inquiryDateVal);

    // If date parse fails, return default engagement
    if (isNaN(inquiryDate.getTime())) {
      return Math.min(rules.maxScore, rules.recencyMaxScore + (message ? rules.messageBoost : 0));
    }

    // Days difference calculation
    const timeDiffMs = Date.now() - inquiryDate.getTime();
    let diffDays = timeDiffMs / (1000 * 60 * 60 * 24);

    // If inquiry date is in the future, count as 0 days elapsed
    if (diffDays < 0) {
      diffDays = 0;
    }

    let recencyScore = rules.recencyMinScore; // 0

    if (diffDays <= rules.recencyDaysMaxScore) {
      recencyScore = rules.recencyMaxScore; // 80
    } else if (diffDays <= rules.recencyDaysMinScore) {
      // Linear decay from 80 to 0
      // formula: 80 * (60 - diffDays) / (60 - 7)
      const maxDays = rules.recencyDaysMinScore;
      const minDays = rules.recencyDaysMaxScore;
      const range = maxDays - minDays;
      const remainingDays = maxDays - diffDays;
      recencyScore = rules.recencyMaxScore * (remainingDays / range);
    }

    // Message exists boost
    const messageExists = message !== null && message !== undefined && message.trim().length > 0;
    const boost = messageExists ? rules.messageBoost : 0;

    const totalEngagement = recencyScore + boost;

    // Clamp score between 0 and 100
    return Math.max(0, Math.min(rules.maxScore, totalEngagement));
  }

  /**
   * Calculates the Source Quality score:
   * - Referral = 100
   * - Google = 80
   * - Walk-in = 70
   * - Facebook = 60
   * - Other = 40
   * - Unknown = 40
   */
  public static calculateSourceQuality(source: string | null | undefined): number {
    const rules = config.scoring.sourceQuality;
    const normalizedSource = (source || '').trim().toLowerCase();

    switch (normalizedSource) {
      case 'referral':
        return rules.referral;
      case 'google':
        return rules.google;
      case 'walk-in':
      case 'walkin':
        return rules.walkIn;
      case 'facebook':
        return rules.facebook;
      case 'other':
        return rules.other;
      case '':
      default:
        return rules.unknown;
    }
  }
}
