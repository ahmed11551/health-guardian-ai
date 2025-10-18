import { Router, Request, Response } from 'express';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../utils/errors';
import AIModelService from '../services/AIModelService';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const authMiddleware = AuthMiddleware.getInstance();
const aiModelService = AIModelService.getInstance();

/**
 * @route GET /api/ai/analysis
 * @desc Get comprehensive AI health analysis
 * @access Private
 */
router.get('/analysis', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const analysis = await aiModelService.getComprehensiveAnalysis(userId);

  res.json({
    success: true,
    message: 'AI analysis completed successfully',
    data: analysis
  });
}));

/**
 * @route GET /api/ai/trends
 * @desc Get health trend analysis
 * @access Private
 */
router.get('/trends', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { days = 30 } = req.query;

  const trends = await aiModelService.analyzeHealthTrends(userId, parseInt(days as string));

  res.json({
    success: true,
    message: 'Health trends analyzed successfully',
    data: {
      trends: trends.map(trend => ({
        metricType: trend.metricType,
        trend: trend.trend,
        changeRate: trend.changeRate,
        confidence: trend.confidence,
        period: trend.period
      }))
    }
  });
}));

/**
 * @route GET /api/ai/predictions
 * @desc Get health predictions
 * @access Private
 */
router.get('/predictions', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const predictions = await aiModelService.generateHealthPredictions(userId);

  res.json({
    success: true,
    message: 'Health predictions generated successfully',
    data: {
      predictions: predictions.map(prediction => ({
        riskType: prediction.riskType,
        riskLevel: prediction.riskLevel,
        probability: prediction.probability,
        timeframe: prediction.timeframe,
        factors: prediction.factors,
        recommendations: prediction.recommendations
      }))
    }
  });
}));

/**
 * @route GET /api/ai/insights
 * @desc Get AI health insights
 * @access Private
 */
router.get('/insights', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const insights = await aiModelService.generateHealthInsights(userId);

  res.json({
    success: true,
    message: 'AI insights generated successfully',
    data: {
      insights: insights.map(insight => ({
        id: insight.id,
        title: insight.title,
        description: insight.description,
        insightType: insight.insightType,
        confidence: insight.confidence,
        recommendations: insight.recommendations,
        createdAt: insight.createdAt
      }))
    }
  });
}));

/**
 * @route GET /api/ai/risk-score
 * @desc Get overall health risk score
 * @access Private
 */
router.get('/risk-score', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const riskScore = await aiModelService.calculateOverallRiskScore(userId);

  res.json({
    success: true,
    message: 'Risk score calculated successfully',
    data: {
      riskScore: Math.round(riskScore),
      riskLevel: riskScore >= 80 ? 'critical' : 
                 riskScore >= 60 ? 'high' : 
                 riskScore >= 40 ? 'medium' : 'low',
      lastUpdated: new Date()
    }
  });
}));

/**
 * @route POST /api/ai/analyze-metric
 * @desc Analyze specific health metric
 * @access Private
 */
router.post('/analyze-metric', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { metricType, days = 30 } = req.body;

  if (!metricType) {
    throw new AppError('Metric type is required', 400);
  }

  const trends = await aiModelService.analyzeHealthTrends(userId, parseInt(days));
  const metricTrend = trends.find(trend => trend.metricType === metricType);

  if (!metricTrend) {
    throw new AppError('Insufficient data for analysis', 400);
  }

  res.json({
    success: true,
    message: 'Metric analysis completed successfully',
    data: {
      metricType: metricTrend.metricType,
      trend: metricTrend.trend,
      changeRate: metricTrend.changeRate,
      confidence: metricTrend.confidence,
      period: metricTrend.period,
      analysis: {
        significance: metricTrend.confidence > 0.7 ? 'high' : metricTrend.confidence > 0.5 ? 'medium' : 'low',
        recommendation: metricTrend.trend === 'increasing' && ['weight', 'heart_rate'].includes(metricType) ? 
          'Consider lifestyle adjustments' : 
          metricTrend.trend === 'decreasing' && ['steps', 'sleep_duration'].includes(metricType) ?
          'Focus on improvement' : 'Continue monitoring'
      }
    }
  });
}));

/**
 * @route GET /api/ai/recommendations
 * @desc Get personalized health recommendations
 * @access Private
 */
router.get('/recommendations', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const insights = await aiModelService.generateHealthInsights(userId);
  const predictions = await aiModelService.generateHealthPredictions(userId);

  // Combine recommendations from insights and predictions
  const allRecommendations: string[] = [];
  
  insights.forEach(insight => {
    allRecommendations.push(...insight.recommendations);
  });

  predictions.forEach(prediction => {
    allRecommendations.push(...prediction.recommendations);
  });

  // Remove duplicates and prioritize
  const uniqueRecommendations = [...new Set(allRecommendations)];
  const prioritizedRecommendations = uniqueRecommendations.slice(0, 10);

  res.json({
    success: true,
    message: 'Recommendations generated successfully',
    data: {
      recommendations: prioritizedRecommendations.map((rec, index) => ({
        id: `rec_${index}`,
        text: rec,
        priority: index < 3 ? 'high' : index < 6 ? 'medium' : 'low',
        category: this.categorizeRecommendation(rec)
      }))
    }
  });
}));

/**
 * @route POST /api/ai/simulate-scenario
 * @desc Simulate health scenario based on lifestyle changes
 * @access Private
 */
router.post('/simulate-scenario', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { scenario, duration = 30 } = req.body;

  if (!scenario) {
    throw new AppError('Scenario is required', 400);
  }

  // Simulate scenario impact (simplified)
  const scenarioImpact = this.simulateScenarioImpact(scenario, duration);

  res.json({
    success: true,
    message: 'Scenario simulation completed successfully',
    data: {
      scenario,
      duration,
      impact: scenarioImpact,
      recommendations: this.generateScenarioRecommendations(scenario)
    }
  });
}));

/**
 * @route GET /api/ai/health-score
 * @desc Get comprehensive health score
 * @access Private
 */
router.get('/health-score', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const trends = await aiModelService.analyzeHealthTrends(userId, 30);
  const riskScore = await aiModelService.calculateOverallRiskScore(userId);

  // Calculate health score (inverse of risk score)
  const healthScore = Math.max(0, 100 - riskScore);

  // Calculate category scores
  const categoryScores = this.calculateCategoryScores(trends);

  res.json({
    success: true,
    message: 'Health score calculated successfully',
    data: {
      overallScore: Math.round(healthScore),
      categoryScores,
      riskScore: Math.round(riskScore),
      trends: trends.map(trend => ({
        metric: trend.metricType,
        trend: trend.trend,
        impact: this.calculateTrendImpact(trend)
      })),
      lastUpdated: new Date()
    }
  });
}));

// Helper methods

function categorizeRecommendation(recommendation: string): string {
  const lowerRec = recommendation.toLowerCase();
  
  if (lowerRec.includes('exercise') || lowerRec.includes('activity') || lowerRec.includes('fitness')) {
    return 'exercise';
  } else if (lowerRec.includes('diet') || lowerRec.includes('nutrition') || lowerRec.includes('food')) {
    return 'nutrition';
  } else if (lowerRec.includes('sleep') || lowerRec.includes('rest')) {
    return 'sleep';
  } else if (lowerRec.includes('stress') || lowerRec.includes('relaxation')) {
    return 'stress';
  } else if (lowerRec.includes('consult') || lowerRec.includes('doctor') || lowerRec.includes('specialist')) {
    return 'medical';
  } else {
    return 'general';
  }
}

function simulateScenarioImpact(scenario: string, duration: number): any {
  // Simplified scenario simulation
  const scenarios: Record<string, any> = {
    'increase_exercise': {
      impact: {
        weight: -0.5 * (duration / 30),
        heart_rate: -2 * (duration / 30),
        steps: 2000 * (duration / 30),
        sleep_quality: 0.1 * (duration / 30)
      },
      confidence: 0.8
    },
    'improve_diet': {
      impact: {
        weight: -0.3 * (duration / 30),
        blood_pressure: -3 * (duration / 30),
        energy: 0.2 * (duration / 30)
      },
      confidence: 0.7
    },
    'better_sleep': {
      impact: {
        sleep_duration: 0.5 * (duration / 30),
        heart_rate: -1 * (duration / 30),
        stress: -0.3 * (duration / 30)
      },
      confidence: 0.9
    },
    'stress_reduction': {
      impact: {
        heart_rate: -3 * (duration / 30),
        blood_pressure: -2 * (duration / 30),
        sleep_quality: 0.2 * (duration / 30)
      },
      confidence: 0.6
    }
  };

  return scenarios[scenario] || {
    impact: {},
    confidence: 0.5,
    message: 'Scenario not recognized'
  };
}

function generateScenarioRecommendations(scenario: string): string[] {
  const recommendations: Record<string, string[]> = {
    'increase_exercise': [
      'Start with 30 minutes of moderate exercise daily',
      'Gradually increase intensity over 4-6 weeks',
      'Include both cardio and strength training',
      'Monitor heart rate during exercise'
    ],
    'improve_diet': [
      'Focus on whole, unprocessed foods',
      'Increase vegetable and fruit intake',
      'Reduce processed sugars and refined carbs',
      'Stay hydrated with water'
    ],
    'better_sleep': [
      'Maintain consistent sleep schedule',
      'Create relaxing bedtime routine',
      'Optimize bedroom environment',
      'Limit screen time before bed'
    ],
    'stress_reduction': [
      'Practice daily meditation or mindfulness',
      'Engage in regular physical activity',
      'Maintain social connections',
      'Consider professional counseling if needed'
    ]
  };

  return recommendations[scenario] || [
    'Consult with healthcare provider',
    'Monitor progress regularly',
    'Make gradual lifestyle changes'
  ];
}

function calculateCategoryScores(trends: any[]): any {
  const categories = {
    cardiovascular: 75,
    activity: 75,
    sleep: 75,
    nutrition: 75
  };

  trends.forEach(trend => {
    switch (trend.metricType) {
      case 'heart_rate':
      case 'blood_pressure_systolic':
      case 'blood_pressure_diastolic':
        if (trend.trend === 'increasing') {
          categories.cardiovascular -= 10;
        } else if (trend.trend === 'decreasing') {
          categories.cardiovascular += 5;
        }
        break;
      case 'steps':
      case 'distance':
        if (trend.trend === 'increasing') {
          categories.activity += 10;
        } else if (trend.trend === 'decreasing') {
          categories.activity -= 15;
        }
        break;
      case 'sleep_duration':
        if (trend.trend === 'increasing') {
          categories.sleep += 5;
        } else if (trend.trend === 'decreasing') {
          categories.sleep -= 15;
        }
        break;
      case 'weight':
        if (trend.trend === 'increasing') {
          categories.nutrition -= 10;
        } else if (trend.trend === 'decreasing') {
          categories.nutrition += 5;
        }
        break;
    }
  });

  // Ensure scores are within 0-100 range
  Object.keys(categories).forEach(key => {
    categories[key] = Math.max(0, Math.min(100, categories[key]));
  });

  return categories;
}

function calculateTrendImpact(trend: any): string {
  const changeRate = Math.abs(trend.changeRate);
  
  if (changeRate > 20) return 'high';
  if (changeRate > 10) return 'medium';
  if (changeRate > 5) return 'low';
  return 'minimal';
}

export default router;