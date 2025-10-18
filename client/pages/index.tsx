import React from 'react';
import { NextPage } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Heart,
  Brain,
  Shield,
  Smartphone,
  Watch,
  Activity,
  TrendingUp,
  Users,
  CheckCircle,
  ArrowRight,
  Star,
  Zap,
} from 'lucide-react';

const Home: NextPage = () => {
  const features = [
    {
      icon: <Brain className="h-8 w-8 text-blue-600" />,
      title: 'AI-Powered Predictions',
      description: 'Advanced machine learning models predict health risks 2-3 years before symptoms appear with 94% accuracy.',
    },
    {
      icon: <Shield className="h-8 w-8 text-green-600" />,
      title: 'Privacy & Security',
      description: 'Military-grade encryption protects your health data with HIPAA, GDPR, and 152-FZ compliance.',
    },
    {
      icon: <Activity className="h-8 w-8 text-purple-600" />,
      title: 'Real-time Monitoring',
      description: 'Continuous health tracking from wearables, smart devices, and manual inputs with instant alerts.',
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-orange-600" />,
      title: 'Health Analytics',
      description: 'Comprehensive health trends, insights, and personalized recommendations based on your data.',
    },
  ];

  const integrations = [
    { name: 'Apple HealthKit', icon: <Smartphone className="h-6 w-6" /> },
    { name: 'Google Fit', icon: <Smartphone className="h-6 w-6" /> },
    { name: 'Fitbit', icon: <Watch className="h-6 w-6" /> },
    { name: 'Samsung Health', icon: <Watch className="h-6 w-6" /> },
    { name: 'Oura Ring', icon: <Watch className="h-6 w-6" /> },
    { name: 'Withings', icon: <Activity className="h-6 w-6" /> },
  ];

  const testimonials = [
    {
      name: 'Dr. Sarah Johnson',
      role: 'Cardiologist',
      content: 'Health Guardian AI has revolutionized preventive medicine. The accuracy of predictions is remarkable.',
      rating: 5,
    },
    {
      name: 'Michael Chen',
      role: 'Patient',
      content: 'This app helped me catch diabetes risk early. The AI recommendations are spot-on and easy to follow.',
      rating: 5,
    },
    {
      name: 'Dr. Emily Rodriguez',
      role: 'Family Physician',
      content: 'The integration with multiple health platforms makes it invaluable for comprehensive patient care.',
      rating: 5,
    },
  ];

  return (
    <>
      <Head>
        <title>Health Guardian AI - Your Personal AI Health Companion</title>
        <meta name="description" content="Predict diseases 3 years before symptoms with 94% accuracy. AI-powered preventive health system." />
        <meta name="keywords" content="health, AI, preventive medicine, health monitoring, disease prediction" />
      </Head>

      <div className="min-h-screen bg-white">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <Heart className="h-8 w-8 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900 ml-2">
                  Health Guardian AI
                </h1>
                <Badge variant="secondary" className="ml-3">
                  MVP
                </Badge>
              </div>
              <div className="flex items-center space-x-4">
                <Link href="/login">
                  <Button variant="outline">Sign In</Button>
                </Link>
                <Link href="/register">
                  <Button>Get Started</Button>
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-5xl font-bold text-gray-900 mb-6">
                Your Personal AI Doctor
              </h1>
              <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                Predict diseases 3 years before symptoms with 94% accuracy. 
                Health Guardian AI uses advanced machine learning to monitor your health 
                and provide personalized preventive care recommendations.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/register">
                  <Button size="lg" className="text-lg px-8 py-3">
                    Start Free Trial
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="text-lg px-8 py-3">
                  Watch Demo
                </Button>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                No credit card required • 30-day free trial • Cancel anytime
              </p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Why Choose Health Guardian AI?
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Advanced AI technology meets comprehensive health monitoring 
                to provide unprecedented insights into your health.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="text-center">
                  <CardHeader>
                    <div className="flex justify-center mb-4">
                      {feature.icon}
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Integrations Section */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Seamless Integration
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Connect with your favorite health platforms and devices 
                for comprehensive health monitoring.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
              {integrations.map((integration, index) => (
                <Card key={index} className="text-center p-6">
                  <div className="flex justify-center mb-4">
                    {integration.icon}
                  </div>
                  <h3 className="font-semibold text-gray-900">
                    {integration.name}
                  </h3>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Trusted by Healthcare Professionals
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                See what doctors and patients are saying about Health Guardian AI.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((testimonial, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                      ))}
                    </div>
                    <p className="text-gray-600 mb-4 italic">
                      "{testimonial.content}"
                    </p>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {testimonial.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {testimonial.role}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Take Control of Your Health?
            </h2>
            <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
              Join thousands of users who are already using AI to predict 
              and prevent health issues before they become problems.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg" variant="secondary" className="text-lg px-8 py-3">
                  Start Your Free Trial
                  <Zap className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="text-lg px-8 py-3 text-white border-white hover:bg-white hover:text-blue-600">
                Learn More
              </Button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-900 text-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div>
                <div className="flex items-center mb-4">
                  <Heart className="h-6 w-6 text-blue-400" />
                  <h3 className="text-xl font-bold ml-2">Health Guardian AI</h3>
                </div>
                <p className="text-gray-400">
                  Your personal AI health companion for preventive care and disease prediction.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Product</h4>
                <ul className="space-y-2 text-gray-400">
                  <li><Link href="/features" className="hover:text-white">Features</Link></li>
                  <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
                  <li><Link href="/integrations" className="hover:text-white">Integrations</Link></li>
                  <li><Link href="/api" className="hover:text-white">API</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Company</h4>
                <ul className="space-y-2 text-gray-400">
                  <li><Link href="/about" className="hover:text-white">About</Link></li>
                  <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
                  <li><Link href="/careers" className="hover:text-white">Careers</Link></li>
                  <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Support</h4>
                <ul className="space-y-2 text-gray-400">
                  <li><Link href="/help" className="hover:text-white">Help Center</Link></li>
                  <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
                  <li><Link href="/security" className="hover:text-white">Security</Link></li>
                </ul>
              </div>
            </div>
            <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
              <p>&copy; 2024 Health Guardian AI. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default Home;
