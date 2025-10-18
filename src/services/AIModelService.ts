import { Pool } from 'pg';
import { DatabaseService } from './DatabaseService';
import { AppError } from '../utils/errors';

export interface HealthTrend {
  metricType: string;
  trend: 'increasing' | 'decreasing' | 'stable';
  changeRate: number;
  confidence: number;
  period: string;
}

export interface HealthPrediction {
  riskType: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  probability: number;
  timeframe: string;
  factors: string[];
  recommendations: string[];
}

export interface HealthInsight {
  id: string;
  title: string;
  description: string;
  insightType: 'trend' | 'prediction' | 'recommendation' | 'alert';
  confidence: number;
  recommendations: string[];
  metadata: any;
  createdAt: Date;
}

export interface TrendAnalysisResult {
  trends: HealthTrend[];
  predictions: HealthPrediction[];
  insights: HealthInsight[];
  overallRiskScore: number;
  lastUpdated: Date;
}

export class AIModelService {
  private static instance: AIModelService;
  private databaseService: DatabaseService;

  private constructor() {
    this.databaseService = DatabaseService.getInstance();
  }

  public static getInstance(): AIModelService {
    if (!AIModelService.instance) {
      AIModelService.instance = new AIModelService();
    }
    return AIModelService.instance;
  }

  /**
   * Analyze health trends for a user
   */
  async analyzeHealthTrends(userId: string, days: number = 30): Promise<HealthTrend[]> {
    try {
      const metricsResult = await this.databaseService.query(
        `SELECT 
          metric_type,
          value,
          timestamp,
          unit
        FROM health_metrics 
        WHERE user_id = $1 
          AND timestamp >= CURRENT_DATE - INTERVAL '${days} days'
        ORDER BY metric_type, timestamp`,
        [userId]
      );

      const trends: HealthTrend[] = [];
      const metricsByType = this.groupMetricsByType(metricsResult.rows);

      for (const [metricType, metrics] of Object.entries(metricsByType)) {
        if (metrics.length < 7) continue; // Need at least a week of data

        const trend = this.calculateTrend(metrics);
        trends.push({
          metricType,
          trend: trend.direction,
          changeRate: trend.changeRate,
          confidence: trend.confidence,
          period: `${days} days`
        });
      }

      return trends;
    } catch (error) {
      console.error('Error analyzing health trends:', error);
      throw new AppError('Failed to analyze health trends', 500);
    }
  }

  /**
   * Generate health predictions based on trends and patterns
   */
  async generateHealthPredictions(userId: string): Promise<HealthPrediction[]> {
    try {
      const predictions: HealthPrediction[] = [];

      // Get user profile for context
      const userResult = await this.databaseService.query(
        'SELECT * FROM users WHERE id = $1',
        [userId]
      );
      const user = userResult.rows[0];

      // Get recent trends
      const trends = await this.analyzeHealthTrends(userId, 90);

      // Analyze cardiovascular risk
      const cardiovascularRisk = await this.analyzeCardiovascularRisk(userId, trends, user);
      if (cardiovascularRisk) {
        predictions.push(cardiovascularRisk);
      }

      // Analyze diabetes risk
      const diabetesRisk = await this.analyzeDiabetesRisk(userId, trends, user);
      if (diabetesRisk) {
        predictions.push(diabetesRisk);
      }

      // Analyze sleep disorder risk
      const sleepRisk = await this.analyzeSleepDisorderRisk(userId, trends, user);
      if (sleepRisk) {
        predictions.push(sleepRisk);
      }

      // Analyze weight management risk
      const weightRisk = await this.analyzeWeightManagementRisk(userId, trends, user);
      if (weightRisk) {
        predictions.push(weightRisk);
      }

      return predictions;
    } catch (error) {
      console.error('Error generating health predictions:', error);
      throw new AppError('Failed to generate health predictions', 500);
    }
  }

  /**
   * Generate personalized health insights
   */
  async generateHealthInsights(userId: string): Promise<HealthInsight[]> {
    try {
      const insights: HealthInsight[] = [];

      // Get trends and predictions
      const trends = await this.analyzeHealthTrends(userId, 30);
      const predictions = await this.generateHealthPredictions(userId);

      // Generate trend insights
      for (const trend of trends) {
        if (trend.confidence > 0.7) {
          insights.push({
            id: `trend_${trend.metricType}_${Date.now()}`,
            title: `${this.formatMetricName(trend.metricType)} Trend Analysis`,
            description: this.generateTrendDescription(trend),
            insightType: 'trend',
            confidence: trend.confidence,
            recommendations: this.generateTrendRecommendations(trend),
            metadata: { trend },
            createdAt: new Date()
          });
        }
      }

      // Generate prediction insights
      for (const prediction of predictions) {
        if (prediction.probability > 0.3) {
          insights.push({
            id: `prediction_${prediction.riskType}_${Date.now()}`,
            title: `${prediction.riskType} Risk Assessment`,
            description: this.generatePredictionDescription(prediction),
            insightType: 'prediction',
            confidence: prediction.probability,
            recommendations: prediction.recommendations,
            metadata: { prediction },
            createdAt: new Date()
          });
        }
      }

      // Generate general health insights
      const generalInsights = await this.generateGeneralHealthInsights(userId, trends, predictions);
      insights.push(...generalInsights);

      return insights.sort((a, b) => b.confidence - a.confidence);
    } catch (error) {
      console.error('Error generating health insights:', error);
      throw new AppError('Failed to generate health insights', 500);
    }
  }

  /**
   * Calculate overall health risk score
   */
  async calculateOverallRiskScore(userId: string): Promise<number> {
    try {
      const predictions = await this.generateHealthPredictions(userId);
      
      let totalRisk = 0;
      let riskCount = 0;

      for (const prediction of predictions) {
        const riskWeight = this.getRiskWeight(prediction.riskLevel);
        totalRisk += prediction.probability * riskWeight;
        riskCount += riskWeight;
      }

      return riskCount > 0 ? Math.min(100, (totalRisk / riskCount) * 100) : 0;
    } catch (error) {
      console.error('Error calculating overall risk score:', error);
      throw new AppError('Failed to calculate overall risk score', 500);
    }
  }

  /**
   * Store insights in database
   */
  async storeInsights(userId: string, insights: HealthInsight[]): Promise<void> {
    try {
      for (const insight of insights) {
        await this.databaseService.query(
          `INSERT INTO health_insights 
           (user_id, title, description, insight_type, confidence, recommendations, metadata, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             description = EXCLUDED.description,
             confidence = EXCLUDED.confidence,
             recommendations = EXCLUDED.recommendations,
             metadata = EXCLUDED.metadata,
             updated_at = NOW()`,
          [
            userId,
            insight.title,
            insight.description,
            insight.insightType,
            insight.confidence,
            JSON.stringify(insight.recommendations),
            JSON.stringify(insight.metadata),
            insight.createdAt
          ]
        );
      }
    } catch (error) {
      console.error('Error storing insights:', error);
      throw new AppError('Failed to store insights', 500);
    }
  }

  /**
   * Get comprehensive health analysis
   */
  async getComprehensiveAnalysis(userId: string): Promise<TrendAnalysisResult> {
    try {
      const trends = await this.analyzeHealthTrends(userId, 90);
      const predictions = await this.generateHealthPredictions(userId);
      const insights = await this.generateHealthInsights(userId);
      const overallRiskScore = await this.calculateOverallRiskScore(userId);

      // Store insights
      await this.storeInsights(userId, insights);

      return {
        trends,
        predictions,
        insights,
        overallRiskScore,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Error getting comprehensive analysis:', error);
      throw new AppError('Failed to get comprehensive analysis', 500);
    }
  }

  // Private helper methods

  private groupMetricsByType(metrics: any[]): Record<string, any[]> {
    const grouped: Record<string, any[]> = {};
    
    for (const metric of metrics) {
      if (!grouped[metric.metric_type]) {
        grouped[metric.metric_type] = [];
      }
      grouped[metric.metric_type].push(metric);
    }

    return grouped;
  }

  private calculateTrend(metrics: any[]): { direction: 'increasing' | 'decreasing' | 'stable', changeRate: number, confidence: number } {
    if (metrics.length < 2) {
      return { direction: 'stable', changeRate: 0, confidence: 0 };
    }

    // Simple linear regression for trend calculation
    const n = metrics.length;
    const x = metrics.map((_, i) => i);
    const y = metrics.map(m => m.value);

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const avgY = sumY / n;
    const changeRate = (slope / avgY) * 100;

    // Calculate confidence based on data consistency
    const variance = y.reduce((sum, yi) => sum + Math.pow(yi - avgY, 2), 0) / n;
    const confidence = Math.max(0, Math.min(1, 1 - (variance / (avgY * avgY))));

    let direction: 'increasing' | 'decreasing' | 'stable';
    if (Math.abs(changeRate) < 5) {
      direction = 'stable';
    } else if (changeRate > 0) {
      direction = 'increasing';
    } else {
      direction = 'decreasing';
    }

    return { direction, changeRate: Math.abs(changeRate), confidence };
  }

  private async analyzeCardiovascularRisk(userId: string, trends: HealthTrend[], user: any): Promise<HealthPrediction | null> {
    const heartRateTrend = trends.find(t => t.metricType === 'heart_rate');
    const bloodPressureTrend = trends.find(t => t.metricType === 'blood_pressure_systolic');
    
    let riskFactors: string[] = [];
    let probability = 0;

    // Age factor
    const age = new Date().getFullYear() - new Date(user.date_of_birth).getFullYear();
    if (age > 50) {
      riskFactors.push('Age over 50');
      probability += 0.2;
    }

    // Heart rate trend
    if (heartRateTrend && heartRateTrend.trend === 'increasing' && heartRateTrend.changeRate > 10) {
      riskFactors.push('Increasing resting heart rate');
      probability += 0.3;
    }

    // Blood pressure trend
    if (bloodPressureTrend && bloodPressureTrend.trend === 'increasing' && bloodPressureTrend.changeRate > 15) {
      riskFactors.push('Increasing blood pressure');
      probability += 0.4;
    }

    if (probability === 0) return null;

    const riskLevel = this.determineRiskLevel(probability);
    const recommendations = this.generateCardiovascularRecommendations(riskLevel, riskFactors);

    return {
      riskType: 'Cardiovascular Disease',
      riskLevel,
      probability,
      timeframe: '2-3 years',
      factors: riskFactors,
      recommendations
    };
  }

  private async analyzeDiabetesRisk(userId: string, trends: HealthTrend[], user: any): Promise<HealthPrediction | null> {
    const weightTrend = trends.find(t => t.metricType === 'weight');
    const activityTrend = trends.find(t => t.metricType === 'steps');
    
    let riskFactors: string[] = [];
    let probability = 0;

    // Weight trend
    if (weightTrend && weightTrend.trend === 'increasing' && weightTrend.changeRate > 5) {
      riskFactors.push('Weight gain trend');
      probability += 0.3;
    }

    // Activity level
    if (activityTrend && activityTrend.trend === 'decreasing' && activityTrend.changeRate > 20) {
      riskFactors.push('Decreasing physical activity');
      probability += 0.4;
    }

    // BMI calculation
    if (user.height && user.weight) {
      const bmi = user.weight / Math.pow(user.height / 100, 2);
      if (bmi > 25) {
        riskFactors.push('Elevated BMI');
        probability += 0.2;
      }
    }

    if (probability === 0) return null;

    const riskLevel = this.determineRiskLevel(probability);
    const recommendations = this.generateDiabetesRecommendations(riskLevel, riskFactors);

    return {
      riskType: 'Type 2 Diabetes',
      riskLevel,
      probability,
      timeframe: '3-5 years',
      factors: riskFactors,
      recommendations
    };
  }

  private async analyzeSleepDisorderRisk(userId: string, trends: HealthTrend[], user: any): Promise<HealthPrediction | null> {
    const sleepTrend = trends.find(t => t.metricType === 'sleep_duration');
    
    let riskFactors: string[] = [];
    let probability = 0;

    // Sleep duration trend
    if (sleepTrend) {
      if (sleepTrend.trend === 'decreasing' && sleepTrend.changeRate > 15) {
        riskFactors.push('Decreasing sleep duration');
        probability += 0.4;
      } else if (sleepTrend.trend === 'increasing' && sleepTrend.changeRate > 20) {
        riskFactors.push('Excessive sleep duration');
        probability += 0.3;
      }
    }

    if (probability === 0) return null;

    const riskLevel = this.determineRiskLevel(probability);
    const recommendations = this.generateSleepRecommendations(riskLevel, riskFactors);

    return {
      riskType: 'Sleep Disorders',
      riskLevel,
      probability,
      timeframe: '1-2 years',
      factors: riskFactors,
      recommendations
    };
  }

  private async analyzeWeightManagementRisk(userId: string, trends: HealthTrend[], user: any): Promise<HealthPrediction | null> {
    const weightTrend = trends.find(t => t.metricType === 'weight');
    const activityTrend = trends.find(t => t.metricType === 'steps');
    
    let riskFactors: string[] = [];
    let probability = 0;

    // Weight trend
    if (weightTrend && weightTrend.trend === 'increasing' && weightTrend.changeRate > 3) {
      riskFactors.push('Consistent weight gain');
      probability += 0.5;
    }

    // Activity correlation
    if (activityTrend && activityTrend.trend === 'decreasing' && activityTrend.changeRate > 15) {
      riskFactors.push('Reduced physical activity');
      probability += 0.3;
    }

    if (probability === 0) return null;

    const riskLevel = this.determineRiskLevel(probability);
    const recommendations = this.generateWeightManagementRecommendations(riskLevel, riskFactors);

    return {
      riskType: 'Weight Management Issues',
      riskLevel,
      probability,
      timeframe: '6-12 months',
      factors: riskFactors,
      recommendations
    };
  }

  private determineRiskLevel(probability: number): 'low' | 'medium' | 'high' | 'critical' {
    if (probability >= 0.8) return 'critical';
    if (probability >= 0.6) return 'high';
    if (probability >= 0.4) return 'medium';
    return 'low';
  }

  private getRiskWeight(riskLevel: string): number {
    switch (riskLevel) {
      case 'critical': return 4;
      case 'high': return 3;
      case 'medium': return 2;
      case 'low': return 1;
      default: return 1;
    }
  }

  private formatMetricName(metricType: string): string {
    return metricType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  private generateTrendDescription(trend: HealthTrend): string {
    const metricName = this.formatMetricName(trend.metricType);
    const changeRate = trend.changeRate.toFixed(1);
    
    switch (trend.trend) {
      case 'increasing':
        return `${metricName} has been increasing by ${changeRate}% over the past ${trend.period}.`;
      case 'decreasing':
        return `${metricName} has been decreasing by ${changeRate}% over the past ${trend.period}.`;
      default:
        return `${metricName} has remained stable over the past ${trend.period}.`;
    }
  }

  private generateTrendRecommendations(trend: HealthTrend): string[] {
    const recommendations: string[] = [];
    const metricName = this.formatMetricName(trend.metricType);

    switch (trend.metricType) {
      case 'heart_rate':
        if (trend.trend === 'increasing') {
          recommendations.push('Consider stress management techniques');
          recommendations.push('Increase cardiovascular exercise gradually');
          recommendations.push('Consult with a healthcare provider');
        }
        break;
      case 'weight':
        if (trend.trend === 'increasing') {
          recommendations.push('Review dietary habits');
          recommendations.push('Increase physical activity');
          recommendations.push('Consider portion control strategies');
        }
        break;
      case 'sleep_duration':
        if (trend.trend === 'decreasing') {
          recommendations.push('Establish consistent sleep schedule');
          recommendations.push('Create relaxing bedtime routine');
          recommendations.push('Limit screen time before bed');
        }
        break;
    }

    return recommendations;
  }

  private generatePredictionDescription(prediction: HealthPrediction): string {
    const riskLevel = prediction.riskLevel.toUpperCase();
    const probability = Math.round(prediction.probability * 100);
    
    return `Based on current health trends, there is a ${probability}% probability of developing ${prediction.riskType} within ${prediction.timeframe}. Risk level: ${riskLevel}.`;
  }

  private async generateGeneralHealthInsights(userId: string, trends: HealthTrend[], predictions: HealthPrediction[]): Promise<HealthInsight[]> {
    const insights: HealthInsight[] = [];

    // Overall health trend insight
    const positiveTrends = trends.filter(t => t.trend === 'increasing' && ['steps', 'sleep_duration'].includes(t.metricType));
    const negativeTrends = trends.filter(t => t.trend === 'increasing' && ['weight', 'heart_rate'].includes(t.metricType));

    if (positiveTrends.length > negativeTrends.length) {
      insights.push({
        id: `general_positive_${Date.now()}`,
        title: 'Positive Health Trends Detected',
        description: 'Your health metrics show mostly positive trends. Keep up the good work!',
        insightType: 'recommendation',
        confidence: 0.8,
        recommendations: ['Continue current healthy habits', 'Maintain regular monitoring'],
        metadata: { positiveTrends, negativeTrends },
        createdAt: new Date()
      });
    } else if (negativeTrends.length > positiveTrends.length) {
      insights.push({
        id: `general_concern_${Date.now()}`,
        title: 'Health Concerns Detected',
        description: 'Several health metrics show concerning trends. Consider making lifestyle adjustments.',
        insightType: 'alert',
        confidence: 0.7,
        recommendations: ['Schedule health checkup', 'Review lifestyle habits', 'Consider professional guidance'],
        metadata: { positiveTrends, negativeTrends },
        createdAt: new Date()
      });
    }

    return insights;
  }

  private generateCardiovascularRecommendations(riskLevel: string, factors: string[]): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'critical' || riskLevel === 'high') {
      recommendations.push('Schedule immediate consultation with cardiologist');
      recommendations.push('Implement heart-healthy diet (Mediterranean or DASH)');
      recommendations.push('Start supervised exercise program');
      recommendations.push('Monitor blood pressure daily');
    } else if (riskLevel === 'medium') {
      recommendations.push('Increase cardiovascular exercise');
      recommendations.push('Reduce sodium intake');
      recommendations.push('Manage stress through relaxation techniques');
      recommendations.push('Regular health checkups');
    } else {
      recommendations.push('Maintain current healthy lifestyle');
      recommendations.push('Continue regular exercise');
      recommendations.push('Annual health checkups');
    }

    return recommendations;
  }

  private generateDiabetesRecommendations(riskLevel: string, factors: string[]): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'critical' || riskLevel === 'high') {
      recommendations.push('Consult with endocrinologist');
      recommendations.push('Implement low-carbohydrate diet');
      recommendations.push('Increase physical activity to 150+ minutes/week');
      recommendations.push('Monitor blood glucose levels');
    } else if (riskLevel === 'medium') {
      recommendations.push('Focus on weight management');
      recommendations.push('Increase fiber intake');
      recommendations.push('Regular physical activity');
      recommendations.push('Annual diabetes screening');
    } else {
      recommendations.push('Maintain healthy weight');
      recommendations.push('Balanced diet with whole grains');
      recommendations.push('Regular exercise');
    }

    return recommendations;
  }

  private generateSleepRecommendations(riskLevel: string, factors: string[]): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'critical' || riskLevel === 'high') {
      recommendations.push('Consult with sleep specialist');
      recommendations.push('Implement strict sleep schedule');
      recommendations.push('Create optimal sleep environment');
      recommendations.push('Consider sleep study if needed');
    } else if (riskLevel === 'medium') {
      recommendations.push('Establish consistent bedtime routine');
      recommendations.push('Limit caffeine and alcohol');
      recommendations.push('Create relaxing pre-sleep activities');
      recommendations.push('Optimize bedroom temperature and lighting');
    } else {
      recommendations.push('Maintain regular sleep schedule');
      recommendations.push('Practice good sleep hygiene');
      recommendations.push('Monitor sleep quality');
    }

    return recommendations;
  }

  private generateWeightManagementRecommendations(riskLevel: string, factors: string[]): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'critical' || riskLevel === 'high') {
      recommendations.push('Consult with nutritionist or dietitian');
      recommendations.push('Implement structured meal plan');
      recommendations.push('Increase physical activity gradually');
      recommendations.push('Track food intake and calories');
    } else if (riskLevel === 'medium') {
      recommendations.push('Focus on portion control');
      recommendations.push('Increase daily activity');
      recommendations.push('Choose nutrient-dense foods');
      recommendations.push('Regular weight monitoring');
    } else {
      recommendations.push('Maintain current healthy habits');
      recommendations.push('Regular physical activity');
      recommendations.push('Balanced diet');
    }

    return recommendations;
  }
}

export default AIModelService.getInstance();
