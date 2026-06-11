import { LeadScoringService } from '../services/scoring.service';

describe('LeadScoringService', () => {
  describe('calculateBudgetFit', () => {
    it('should return 100 for budget within preferred range (5,000,000 to 20,000,000)', () => {
      expect(LeadScoringService.calculateBudgetFit(5000000)).toBe(100);
      expect(LeadScoringService.calculateBudgetFit(12000000)).toBe(100);
      expect(LeadScoringService.calculateBudgetFit(20000000)).toBe(100);
    });

    it('should return 0 for budget below hard minimum (2,500,000)', () => {
      expect(LeadScoringService.calculateBudgetFit(1000000)).toBe(0);
      expect(LeadScoringService.calculateBudgetFit(2499999)).toBe(0);
    });

    it('should return 0 for budget above hard maximum (30,000,000)', () => {
      expect(LeadScoringService.calculateBudgetFit(30000001)).toBe(0);
      expect(LeadScoringService.calculateBudgetFit(50000000)).toBe(0);
    });

    it('should interpolate linearly between 2,500,000 (0) and 5,000,000 (100)', () => {
      // Midpoint: 3,750,000 should return 50
      expect(LeadScoringService.calculateBudgetFit(3750000)).toBe(50);
      // 3,000,000 should return ((3M - 2.5M) / 2.5M) * 100 = 20
      expect(LeadScoringService.calculateBudgetFit(3000000)).toBe(20);
    });

    it('should interpolate linearly between 20,000,000 (100) and 30,000,000 (0)', () => {
      // Midpoint: 25,000,000 should return 50
      expect(LeadScoringService.calculateBudgetFit(25000000)).toBe(50);
      // 28,000,000 should return ((30M - 28M) / 10M) * 100 = 20
      expect(LeadScoringService.calculateBudgetFit(28000000)).toBe(20);
    });

    it('should return 50 for invalid or missing budgets', () => {
      expect(LeadScoringService.calculateBudgetFit(null)).toBe(50);
      expect(LeadScoringService.calculateBudgetFit(undefined)).toBe(50);
      expect(LeadScoringService.calculateBudgetFit(NaN)).toBe(50);
      expect(LeadScoringService.calculateBudgetFit(-5000)).toBe(50);
    });
  });

  describe('calculateEngagement', () => {
    it('should return 80 for inquiry date within 0-7 days and no message', () => {
      const date = new Date();
      date.setDate(date.getDate() - 3); // 3 days ago
      expect(LeadScoringService.calculateEngagement(date, '')).toBe(80);
      expect(LeadScoringService.calculateEngagement(date, null)).toBe(80);
    });

    it('should return 100 for inquiry date within 0-7 days and message exists (+20 boost)', () => {
      const date = new Date();
      date.setDate(date.getDate() - 5);
      expect(LeadScoringService.calculateEngagement(date, 'Hello')).toBe(100);
    });

    it('should return 0 for inquiry date older than 60 days and no message', () => {
      const date = new Date();
      date.setDate(date.getDate() - 65);
      expect(LeadScoringService.calculateEngagement(date, '')).toBe(0);
    });

    it('should return 20 for inquiry date older than 60 days and message exists', () => {
      const date = new Date();
      date.setDate(date.getDate() - 70);
      expect(LeadScoringService.calculateEngagement(date, 'Still interested')).toBe(20);
    });

    it('should interpolate linearly for recency between 7 days (80) and 60 days (0)', () => {
      // 33.5 days is exactly half of the (60 - 7 = 53 days) decay range
      // Score at midpoint = 40
      const date = new Date(Date.now() - 33.5 * 24 * 60 * 60 * 1000);
      expect(Math.round(LeadScoringService.calculateEngagement(date, ''))).toBe(40);
    });

    it('should clamp maximum score to 100', () => {
      const date = new Date();
      date.setDate(date.getDate() - 1); // 80 points
      // +20 boost should get 100, checking any extra boost is clamped
      expect(LeadScoringService.calculateEngagement(date, 'Interested!')).toBe(100);
    });

    it('should handle future dates as 0 days elapsed (recency score 80)', () => {
      const date = new Date();
      date.setDate(date.getDate() + 5); // 5 days in future
      expect(LeadScoringService.calculateEngagement(date, '')).toBe(80);
    });

    it('should handle invalid date by returning default values', () => {
      expect(LeadScoringService.calculateEngagement(null, '')).toBe(80);
      expect(LeadScoringService.calculateEngagement('not-a-date', 'Hello')).toBe(100);
    });
  });

  describe('calculateSourceQuality', () => {
    it('should return correct scores for known sources (case-insensitive)', () => {
      expect(LeadScoringService.calculateSourceQuality('Referral')).toBe(100);
      expect(LeadScoringService.calculateSourceQuality('REFERRAL')).toBe(100);
      expect(LeadScoringService.calculateSourceQuality('google')).toBe(80);
      expect(LeadScoringService.calculateSourceQuality('Walk-in')).toBe(70);
      expect(LeadScoringService.calculateSourceQuality('walkin')).toBe(70);
      expect(LeadScoringService.calculateSourceQuality('Facebook')).toBe(60);
      expect(LeadScoringService.calculateSourceQuality('Other')).toBe(40);
    });

    it('should return 40 for unknown or missing sources', () => {
      expect(LeadScoringService.calculateSourceQuality('Instagram')).toBe(40);
      expect(LeadScoringService.calculateSourceQuality('')).toBe(40);
      expect(LeadScoringService.calculateSourceQuality(null)).toBe(40);
      expect(LeadScoringService.calculateSourceQuality(undefined)).toBe(40);
    });
  });

  describe('calculateScore', () => {
    it('should calculate the overall score correctly with weights', () => {
      // budgetFit: 100 (10M) -> weighted (40%) = 40
      // engagement: 100 (2 days ago + message) -> weighted (30%) = 30
      // sourceQuality: 80 (google) -> weighted (30%) = 24
      // Total = 40 + 30 + 24 = 94
      const date = new Date();
      date.setDate(date.getDate() - 2);

      const score = LeadScoringService.calculateScore(10000000, date, 'Please call me', 'Google');
      expect(score).toBe(94);
    });

    it('should clamp the final rounded score between 0 and 100', () => {
      // Lower bound check: budget fit 0, engagement 0, source 40
      // 0.40 * 0 + 0.30 * 0 + 0.30 * 40 = 12
      const date = new Date();
      date.setDate(date.getDate() - 100);
      const score = LeadScoringService.calculateScore(1000000, date, '', 'Other');
      expect(score).toBe(12);
    });
  });
});
