import React from 'react';
import { NextPage } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Heart,
  Activity,
  Moon,
  Weight,
  Thermometer,
  Droplets,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Smartphone,
  Watch,
  Scale,
} from 'lucide-react';

interface HealthMetric {
  id: string;
  metricType: string;
  value: number;
  unit: string;
  timestamp: string;
  source: string;
  quality: string;
}

interface Device {
  id: string;
  name: string;
  type: string;
  manufacturer: string;
  model: string;
  isConnected: boolean;
  lastSyncAt: string;
  batteryLevel: number;
  totalMetrics: number;
}

interface HealthSummary {
  overallScore: number;
  categoryScores: {
    cardiovascular: number;
    activity: number;
    sleep: number;
    nutrition: number;
  };
  trends: {
    heartRate: 'up' | 'down' | 'stable';
    steps: 'up' | 'down' | 'stable';
    sleep: 'up' | 'down' | 'stable';
    weight: 'up' | 'down' | 'stable';
  };
  alerts: Array<{
    id: string;
    type: 'warning' | 'info' | 'success';
    message: string;
    timestamp: string;
  }>;
}

const Dashboard: NextPage = () => {
  const router = useRouter();

  // Fetch user profile
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
  });

  // Fetch health summary
  const { data: healthSummary } = useQuery({
    queryKey: ['health-summary'],
    queryFn: async () => {
      const response = await fetch('/api/health/summary', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch health summary');
      return response.json();
    },
  });

  // Fetch recent metrics
  const { data: recentMetrics } = useQuery({
    queryKey: ['recent-metrics'],
    queryFn: async () => {
      const response = await fetch('/api/health/metrics?limit=20', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch metrics');
      return response.json();
    },
  });

  // Fetch connected devices
  const { data: devices } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const response = await fetch('/api/devices/connected', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch devices');
      return response.json();
    },
  });

  // Fetch health insights
  const { data: insights } = useQuery({
    queryKey: ['health-insights'],
    queryFn: async () => {
      const response = await fetch('/api/ai/insights', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch insights');
      return response.json();
    },
  });

  const getMetricIcon = (metricType: string) => {
    switch (metricType) {
      case 'heart_rate':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'steps':
        return <Activity className="h-4 w-4 text-blue-500" />;
      case 'sleep_duration':
        return <Moon className="h-4 w-4 text-purple-500" />;
      case 'weight':
        return <Weight className="h-4 w-4 text-green-500" />;
      case 'temperature':
        return <Thermometer className="h-4 w-4 text-orange-500" />;
      case 'oxygen_saturation':
        return <Droplets className="h-4 w-4 text-cyan-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      case 'stable':
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'smartphone':
      case 'iphone':
      case 'android_phone':
        return <Smartphone className="h-4 w-4" />;
      case 'smartwatch':
      case 'apple_watch':
      case 'android_wear':
        return <Watch className="h-4 w-4" />;
      case 'smart_scale':
        return <Scale className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'info':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatValue = (value: number, unit: string) => {
    if (unit === 'bpm') return `${Math.round(value)} bpm`;
    if (unit === 'steps') return `${Math.round(value).toLocaleString()} steps`;
    if (unit === 'hours') return `${value.toFixed(1)} hrs`;
    if (unit === 'kg') return `${value.toFixed(1)} kg`;
    if (unit === 'celsius') return `${value.toFixed(1)}°C`;
    if (unit === '%') return `${Math.round(value)}%`;
    return `${value} ${unit}`;
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getHealthScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  return (
    <>
      <Head>
        <title>Health Guardian AI - Dashboard</title>
        <meta name="description" content="Your personal AI health dashboard" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-gray-900">
                  Health Guardian AI
                </h1>
                <Badge variant="secondary" className="ml-3">
                  MVP
                </Badge>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Welcome, {userProfile?.data?.user?.firstName || 'User'}
                </span>
                <Button
                  variant="outline"
                  onClick={() => router.push('/profile')}
                >
                  Profile
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    localStorage.removeItem('accessToken');
                    router.push('/login');
                  }}
                >
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Health Score Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Overall Health Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold ${getHealthScoreColor(healthSummary?.data?.overallScore || 0)}`}>
                  {healthSummary?.data?.overallScore || 0}
                </div>
                <div className={`text-xs text-gray-500 mt-1 ${getHealthScoreBg(healthSummary?.data?.overallScore || 0)} px-2 py-1 rounded`}>
                  {healthSummary?.data?.overallScore >= 80 ? 'Excellent' : 
                   healthSummary?.data?.overallScore >= 60 ? 'Good' : 'Needs Attention'}
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Cardiovascular
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {healthSummary?.data?.categoryScores?.cardiovascular || 0}
                </div>
                <Progress 
                  value={healthSummary?.data?.categoryScores?.cardiovascular || 0} 
                  className="mt-2"
                />
              </CardContent>
            </Card>

            <Card className="col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {healthSummary?.data?.categoryScores?.activity || 0}
                </div>
                <Progress 
                  value={healthSummary?.data?.categoryScores?.activity || 0} 
                  className="mt-2"
                />
              </CardContent>
            </Card>

            <Card className="col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Sleep
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">
                  {healthSummary?.data?.categoryScores?.sleep || 0}
                </div>
                <Progress 
                  value={healthSummary?.data?.categoryScores?.sleep || 0} 
                  className="mt-2"
                />
              </CardContent>
            </Card>
          </div>

          {/* Main Dashboard Tabs */}
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="metrics">Metrics</TabsTrigger>
              <TabsTrigger value="devices">Devices</TabsTrigger>
              <TabsTrigger value="insights">AI Insights</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Metrics */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Metrics</CardTitle>
                    <CardDescription>
                      Latest health measurements from your devices
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {recentMetrics?.data?.metrics?.slice(0, 5).map((metric: HealthMetric) => (
                        <div key={metric.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            {getMetricIcon(metric.metricType)}
                            <div>
                              <div className="font-medium capitalize">
                                {metric.metricType.replace('_', ' ')}
                              </div>
                              <div className="text-sm text-gray-500">
                                {new Date(metric.timestamp).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">
                              {formatValue(metric.value, metric.unit)}
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {metric.quality}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Health Trends */}
                <Card>
                  <CardHeader>
                    <CardTitle>Health Trends</CardTitle>
                    <CardDescription>
                      How your health metrics are trending
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {Object.entries(healthSummary?.data?.trends || {}).map(([key, trend]) => (
                        <div key={key} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {getMetricIcon(key)}
                            <span className="capitalize">{key.replace('_', ' ')}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getTrendIcon(trend as 'up' | 'down' | 'stable')}
                            <span className="text-sm capitalize">{trend}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Alerts and Notifications */}
              <Card>
                <CardHeader>
                  <CardTitle>Health Alerts</CardTitle>
                  <CardDescription>
                    Important notifications about your health
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {healthSummary?.data?.alerts?.map((alert: any) => (
                      <div key={alert.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                        {getAlertIcon(alert.type)}
                        <div className="flex-1">
                          <p className="text-sm font-medium">{alert.message}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(alert.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <Badge variant={alert.type === 'warning' ? 'destructive' : 'secondary'}>
                          {alert.type}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Metrics Tab */}
            <TabsContent value="metrics" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>All Health Metrics</CardTitle>
                  <CardDescription>
                    Complete history of your health measurements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentMetrics?.data?.metrics?.map((metric: HealthMetric) => (
                      <div key={metric.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          {getMetricIcon(metric.metricType)}
                          <div>
                            <div className="font-medium capitalize">
                              {metric.metricType.replace('_', ' ')}
                            </div>
                            <div className="text-sm text-gray-500">
                              {new Date(metric.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-lg">
                            {formatValue(metric.value, metric.unit)}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline">{metric.source}</Badge>
                            <Badge variant={metric.quality === 'high' ? 'default' : 'secondary'}>
                              {metric.quality}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Devices Tab */}
            <TabsContent value="devices" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {devices?.data?.devices?.map((device: Device) => (
                  <Card key={device.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          {getDeviceIcon(device.type)}
                          <CardTitle className="text-lg">{device.name}</CardTitle>
                        </div>
                        <Badge variant={device.isConnected ? 'default' : 'secondary'}>
                          {device.isConnected ? 'Connected' : 'Disconnected'}
                        </Badge>
                      </div>
                      <CardDescription>
                        {device.manufacturer} {device.model}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Battery Level:</span>
                          <span>{device.batteryLevel}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Last Sync:</span>
                          <span>
                            {device.lastSyncAt 
                              ? new Date(device.lastSyncAt).toLocaleString()
                              : 'Never'
                            }
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Total Metrics:</span>
                          <span>{device.totalMetrics}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex space-x-2">
                        <Button size="sm" variant="outline" className="flex-1">
                          Sync Now
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1">
                          Settings
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* AI Insights Tab */}
            <TabsContent value="insights" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {insights?.data?.insights?.map((insight: any) => (
                  <Card key={insight.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <TrendingUp className="h-5 w-5 text-blue-500" />
                        <span>{insight.title}</span>
                      </CardTitle>
                      <CardDescription>
                        Confidence: {Math.round(insight.confidence * 100)}%
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600 mb-4">
                        {insight.description}
                      </p>
                      <div className="space-y-2">
                        <div className="text-sm font-medium">Recommendations:</div>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {insight.recommendations?.map((rec: string, index: number) => (
                            <li key={index} className="flex items-start space-x-2">
                              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </>
  );
};

export default Dashboard;
