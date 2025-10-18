# Health Guardian AI - Integration Guide

## 🔗 Integration Overview

Comprehensive integration strategy for Health Guardian AI covering medical devices, health platforms, third-party services, and external APIs.

## 🎯 Integration Strategy

### Integration Architecture

```
┌─────────────────────────────────────┐
│           External Systems          │
├─────────────────────────────────────┤
│           API Gateway                │
├─────────────────────────────────────┤
│           Integration Layer          │
├─────────────────────────────────────┤
│           Core Services              │
├─────────────────────────────────────┤
│           Data Storage               │
└─────────────────────────────────────┘
```

### Integration Types

```yaml
Integration Types:
  Medical Devices:
    - Wearables (Apple Watch, Fitbit, Oura)
    - Smart scales (Withings, Fitbit)
    - Blood pressure monitors
    - Glucose monitors
    - Sleep trackers

  Health Platforms:
    - Apple HealthKit
    - Google Fit
    - Samsung Health
    - Fitbit Web API
    - Garmin Connect

  Medical Systems:
    - Electronic Health Records (EHR)
    - Laboratory Information Systems
    - Pharmacy Systems
    - Telemedicine Platforms

  Third-Party Services:
    - Weather APIs
    - Nutrition APIs
    - Medication APIs
    - Genetic Testing APIs
    - AI/ML Services
```

## 📱 Device Integrations

### Apple HealthKit Integration

```typescript
// src/integrations/healthkit.ts
import { HealthKit } from 'react-native-health';

export class HealthKitIntegration {
  private static instance: HealthKitIntegration;

  public static getInstance(): HealthKitIntegration {
    if (!HealthKitIntegration.instance) {
      HealthKitIntegration.instance = new HealthKitIntegration();
    }
    return HealthKitIntegration.instance;
  }

  /**
   * Initialize HealthKit
   */
  async initialize(): Promise<void> {
    try {
      const isAvailable = await HealthKit.isAvailable();
      if (!isAvailable) {
        throw new Error('HealthKit is not available on this device');
      }

      // Request permissions
      await this.requestPermissions();
    } catch (error) {
      console.error('HealthKit initialization failed:', error);
      throw error;
    }
  }

  /**
   * Request HealthKit permissions
   */
  async requestPermissions(): Promise<void> {
    const permissions = {
      read: [
        'HKQuantityTypeIdentifierHeartRate',
        'HKQuantityTypeIdentifierBloodPressureSystolic',
        'HKQuantityTypeIdentifierBloodPressureDiastolic',
        'HKQuantityTypeIdentifierBodyMass',
        'HKQuantityTypeIdentifierHeight',
        'HKQuantityTypeIdentifierStepCount',
        'HKQuantityTypeIdentifierActiveEnergyBurned',
        'HKQuantityTypeIdentifierBasalEnergyBurned',
        'HKQuantityTypeIdentifierSleepAnalysis',
        'HKQuantityTypeIdentifierBloodGlucose',
        'HKQuantityTypeIdentifierOxygenSaturation',
        'HKQuantityTypeIdentifierRespiratoryRate'
      ],
      write: [
        'HKQuantityTypeIdentifierHeartRate',
        'HKQuantityTypeIdentifierBloodPressureSystolic',
        'HKQuantityTypeIdentifierBloodPressureDiastolic',
        'HKQuantityTypeIdentifierBodyMass',
        'HKQuantityTypeIdentifierStepCount',
        'HKQuantityTypeIdentifierActiveEnergyBurned'
      ]
    };

    await HealthKit.requestPermissions(permissions);
  }

  /**
   * Get heart rate data
   */
  async getHeartRateData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const heartRateData = await HealthKit.getHeartRateSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 1000
      });

      return heartRateData.map(sample => ({
        value: sample.value,
        unit: 'bpm',
        timestamp: new Date(sample.startDate),
        source: 'apple_healthkit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get heart rate data:', error);
      throw error;
    }
  }

  /**
   * Get blood pressure data
   */
  async getBloodPressureData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const bloodPressureData = await HealthKit.getBloodPressureSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 1000
      });

      return bloodPressureData.map(sample => ({
        systolic: sample.systolicValue,
        diastolic: sample.diastolicValue,
        unit: 'mmHg',
        timestamp: new Date(sample.startDate),
        source: 'apple_healthkit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get blood pressure data:', error);
      throw error;
    }
  }

  /**
   * Get step count data
   */
  async getStepCountData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const stepData = await HealthKit.getStepCount({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      });

      return stepData.map(sample => ({
        value: sample.value,
        unit: 'steps',
        timestamp: new Date(sample.startDate),
        source: 'apple_healthkit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get step count data:', error);
      throw error;
    }
  }

  /**
   * Get sleep data
   */
  async getSleepData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const sleepData = await HealthKit.getSleepSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 1000
      });

      return sleepData.map(sample => ({
        value: sample.value,
        unit: 'hours',
        timestamp: new Date(sample.startDate),
        source: 'apple_healthkit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName,
          sleepType: sample.sleepType
        }
      }));
    } catch (error) {
      console.error('Failed to get sleep data:', error);
      throw error;
    }
  }

  /**
   * Get weight data
   */
  async getWeightData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const weightData = await HealthKit.getWeightSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 1000
      });

      return weightData.map(sample => ({
        value: sample.value,
        unit: 'kg',
        timestamp: new Date(sample.startDate),
        source: 'apple_healthkit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get weight data:', error);
      throw error;
    }
  }

  /**
   * Get all health data
   */
  async getAllHealthData(startDate: Date, endDate: Date): Promise<{
    heartRate: any[];
    bloodPressure: any[];
    steps: any[];
    sleep: any[];
    weight: any[];
  }> {
    try {
      const [heartRate, bloodPressure, steps, sleep, weight] = await Promise.all([
        this.getHeartRateData(startDate, endDate),
        this.getBloodPressureData(startDate, endDate),
        this.getStepCountData(startDate, endDate),
        this.getSleepData(startDate, endDate),
        this.getWeightData(startDate, endDate)
      ]);

      return {
        heartRate,
        bloodPressure,
        steps,
        sleep,
        weight
      };
    } catch (error) {
      console.error('Failed to get all health data:', error);
      throw error;
    }
  }
}
```

### Google Fit Integration

```typescript
// src/integrations/googlefit.ts
import { GoogleFit } from 'react-native-google-fit';

export class GoogleFitIntegration {
  private static instance: GoogleFitIntegration;

  public static getInstance(): GoogleFitIntegration {
    if (!GoogleFitIntegration.instance) {
      GoogleFitIntegration.instance = new GoogleFitIntegration();
    }
    return GoogleFitIntegration.instance;
  }

  /**
   * Initialize Google Fit
   */
  async initialize(): Promise<void> {
    try {
      const isAvailable = await GoogleFit.isAvailable();
      if (!isAvailable) {
        throw new Error('Google Fit is not available on this device');
      }

      // Request permissions
      await this.requestPermissions();
    } catch (error) {
      console.error('Google Fit initialization failed:', error);
      throw error;
    }
  }

  /**
   * Request Google Fit permissions
   */
  async requestPermissions(): Promise<void> {
    const permissions = [
      'android.permission.ACTIVITY_RECOGNITION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION'
    ];

    await GoogleFit.requestPermissions(permissions);
  }

  /**
   * Get step count data
   */
  async getStepCountData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const stepData = await GoogleFit.getStepCount({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      });

      return stepData.map(sample => ({
        value: sample.value,
        unit: 'steps',
        timestamp: new Date(sample.startDate),
        source: 'google_fit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get step count data:', error);
      throw error;
    }
  }

  /**
   * Get heart rate data
   */
  async getHeartRateData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const heartRateData = await GoogleFit.getHeartRateSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      });

      return heartRateData.map(sample => ({
        value: sample.value,
        unit: 'bpm',
        timestamp: new Date(sample.startDate),
        source: 'google_fit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get heart rate data:', error);
      throw error;
    }
  }

  /**
   * Get activity data
   */
  async getActivityData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const activityData = await GoogleFit.getActivitySamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      });

      return activityData.map(sample => ({
        activityType: sample.activityType,
        value: sample.value,
        unit: 'minutes',
        timestamp: new Date(sample.startDate),
        source: 'google_fit',
        metadata: {
          device: sample.device,
          sourceName: sample.sourceName
        }
      }));
    } catch (error) {
      console.error('Failed to get activity data:', error);
      throw error;
    }
  }

  /**
   * Get all health data
   */
  async getAllHealthData(startDate: Date, endDate: Date): Promise<{
    steps: any[];
    heartRate: any[];
    activities: any[];
  }> {
    try {
      const [steps, heartRate, activities] = await Promise.all([
        this.getStepCountData(startDate, endDate),
        this.getHeartRateData(startDate, endDate),
        this.getActivityData(startDate, endDate)
      ]);

      return {
        steps,
        heartRate,
        activities
      };
    } catch (error) {
      console.error('Failed to get all health data:', error);
      throw error;
    }
  }
}
```

### Fitbit Web API Integration

```typescript
// src/integrations/fitbit.ts
import axios from 'axios';

export class FitbitIntegration {
  private static instance: FitbitIntegration;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  public static getInstance(): FitbitIntegration {
    if (!FitbitIntegration.instance) {
      FitbitIntegration.instance = new FitbitIntegration();
    }
    return FitbitIntegration.instance;
  }

  /**
   * Initialize Fitbit integration
   */
  async initialize(accessToken: string, refreshToken: string): Promise<void> {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  /**
   * Get heart rate data
   */
  async getHeartRateData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.fitbit.com/1/user/-/activities/heart/date/${startDate.toISOString().split('T')[0]}/${endDate.toISOString().split('T')[0]}.json`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        }
      );

      const heartRateData = response.data['activities-heart'];
      return heartRateData.map((day: any) => ({
        value: day.value.restingHeartRate,
        unit: 'bpm',
        timestamp: new Date(day.dateTime),
        source: 'fitbit',
        metadata: {
          restingHeartRate: day.value.restingHeartRate,
          zones: day.value.heartRateZones
        }
      }));
    } catch (error) {
      console.error('Failed to get Fitbit heart rate data:', error);
      throw error;
    }
  }

  /**
   * Get step count data
   */
  async getStepCountData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.fitbit.com/1/user/-/activities/steps/date/${startDate.toISOString().split('T')[0]}/${endDate.toISOString().split('T')[0]}.json`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        }
      );

      const stepData = response.data['activities-steps'];
      return stepData.map((day: any) => ({
        value: parseInt(day.value),
        unit: 'steps',
        timestamp: new Date(day.dateTime),
        source: 'fitbit',
        metadata: {
          dateTime: day.dateTime
        }
      }));
    } catch (error) {
      console.error('Failed to get Fitbit step count data:', error);
      throw error;
    }
  }

  /**
   * Get sleep data
   */
  async getSleepData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.fitbit.com/1/user/-/sleep/date/${startDate.toISOString().split('T')[0]}/${endDate.toISOString().split('T')[0]}.json`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        }
      );

      const sleepData = response.data.sleep;
      return sleepData.map((night: any) => ({
        value: night.minutesAsleep / 60, // Convert to hours
        unit: 'hours',
        timestamp: new Date(night.startTime),
        source: 'fitbit',
        metadata: {
          minutesAsleep: night.minutesAsleep,
          minutesAwake: night.minutesAwake,
          efficiency: night.efficiency,
          stages: night.levels.stage
        }
      }));
    } catch (error) {
      console.error('Failed to get Fitbit sleep data:', error);
      throw error;
    }
  }

  /**
   * Get weight data
   */
  async getWeightData(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.fitbit.com/1/user/-/body/weight/date/${startDate.toISOString().split('T')[0]}/${endDate.toISOString().split('T')[0]}.json`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        }
      );

      const weightData = response.data['body-weight'];
      return weightData.map((day: any) => ({
        value: day.value,
        unit: 'kg',
        timestamp: new Date(day.dateTime),
        source: 'fitbit',
        metadata: {
          dateTime: day.dateTime
        }
      }));
    } catch (error) {
      console.error('Failed to get Fitbit weight data:', error);
      throw error;
    }
  }

  /**
   * Get all health data
   */
  async getAllHealthData(startDate: Date, endDate: Date): Promise<{
    heartRate: any[];
    steps: any[];
    sleep: any[];
    weight: any[];
  }> {
    try {
      const [heartRate, steps, sleep, weight] = await Promise.all([
        this.getHeartRateData(startDate, endDate),
        this.getStepCountData(startDate, endDate),
        this.getSleepData(startDate, endDate),
        this.getWeightData(startDate, endDate)
      ]);

      return {
        heartRate,
        steps,
        sleep,
        weight
      };
    } catch (error) {
      console.error('Failed to get all Fitbit health data:', error);
      throw error;
    }
  }
}
```

## 🏥 Medical System Integrations

### EHR Integration

```typescript
// src/integrations/ehr.ts
import axios from 'axios';

export class EHRIntegration {
  private static instance: EHRIntegration;

  public static getInstance(): EHRIntegration {
    if (!EHRIntegration.instance) {
      EHRIntegration.instance = new EHRIntegration();
    }
    return EHRIntegration.instance;
  }

  /**
   * Initialize EHR integration
   */
  async initialize(config: {
    baseUrl: string;
    apiKey: string;
    clientId: string;
    clientSecret: string;
  }): Promise<void> {
    this.config = config;
  }

  /**
   * Get patient data
   */
  async getPatientData(patientId: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.config.baseUrl}/patients/${patientId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Failed to get patient data:', error);
      throw error;
    }
  }

  /**
   * Get lab results
   */
  async getLabResults(patientId: string, startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.config.baseUrl}/patients/${patientId}/lab-results`,
        {
          params: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString()
          },
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.results;
    } catch (error) {
      console.error('Failed to get lab results:', error);
      throw error;
    }
  }

  /**
   * Get medication history
   */
  async getMedicationHistory(patientId: string): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.config.baseUrl}/patients/${patientId}/medications`,
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.medications;
    } catch (error) {
      console.error('Failed to get medication history:', error);
      throw error;
    }
  }

  /**
   * Get vital signs
   */
  async getVitalSigns(patientId: string, startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.config.baseUrl}/patients/${patientId}/vital-signs`,
        {
          params: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString()
          },
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.vitalSigns;
    } catch (error) {
      console.error('Failed to get vital signs:', error);
      throw error;
    }
  }

  /**
   * Get all patient data
   */
  async getAllPatientData(patientId: string, startDate: Date, endDate: Date): Promise<{
    patient: any;
    labResults: any[];
    medications: any[];
    vitalSigns: any[];
  }> {
    try {
      const [patient, labResults, medications, vitalSigns] = await Promise.all([
        this.getPatientData(patientId),
        this.getLabResults(patientId, startDate, endDate),
        this.getMedicationHistory(patientId),
        this.getVitalSigns(patientId, startDate, endDate)
      ]);

      return {
        patient,
        labResults,
        medications,
        vitalSigns
      };
    } catch (error) {
      console.error('Failed to get all patient data:', error);
      throw error;
    }
  }
}
```

## 🌐 Third-Party Service Integrations

### Weather API Integration

```typescript
// src/integrations/weather.ts
import axios from 'axios';

export class WeatherIntegration {
  private static instance: WeatherIntegration;

  public static getInstance(): WeatherIntegration {
    if (!WeatherIntegration.instance) {
      WeatherIntegration.instance = new WeatherIntegration();
    }
    return WeatherIntegration.instance;
  }

  /**
   * Initialize weather integration
   */
  async initialize(apiKey: string): Promise<void> {
    this.apiKey = apiKey;
  }

  /**
   * Get current weather
   */
  async getCurrentWeather(latitude: number, longitude: number): Promise<any> {
    try {
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather`,
        {
          params: {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: 'metric'
          }
        }
      );

      return {
        temperature: response.data.main.temp,
        humidity: response.data.main.humidity,
        pressure: response.data.main.pressure,
        windSpeed: response.data.wind.speed,
        windDirection: response.data.wind.deg,
        weatherCondition: response.data.weather[0].main,
        weatherDescription: response.data.weather[0].description,
        timestamp: new Date(),
        source: 'openweathermap'
      };
    } catch (error) {
      console.error('Failed to get current weather:', error);
      throw error;
    }
  }

  /**
   * Get weather forecast
   */
  async getWeatherForecast(latitude: number, longitude: number, days: number = 5): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/forecast`,
        {
          params: {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: 'metric',
            cnt: days * 8 // 8 forecasts per day (every 3 hours)
          }
        }
      );

      return response.data.list.map((forecast: any) => ({
        temperature: forecast.main.temp,
        humidity: forecast.main.humidity,
        pressure: forecast.main.pressure,
        windSpeed: forecast.wind.speed,
        windDirection: forecast.wind.deg,
        weatherCondition: forecast.weather[0].main,
        weatherDescription: forecast.weather[0].description,
        timestamp: new Date(forecast.dt * 1000),
        source: 'openweathermap'
      }));
    } catch (error) {
      console.error('Failed to get weather forecast:', error);
      throw error;
    }
  }
}
```

### Nutrition API Integration

```typescript
// src/integrations/nutrition.ts
import axios from 'axios';

export class NutritionIntegration {
  private static instance: NutritionIntegration;

  public static getInstance(): NutritionIntegration {
    if (!NutritionIntegration.instance) {
      NutritionIntegration.instance = new NutritionIntegration();
    }
    return NutritionIntegration.instance;
  }

  /**
   * Initialize nutrition integration
   */
  async initialize(apiKey: string): Promise<void> {
    this.apiKey = apiKey;
  }

  /**
   * Search food items
   */
  async searchFoodItems(query: string, limit: number = 10): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.nal.usda.gov/fdc/v1/foods/search`,
        {
          params: {
            query: query,
            pageSize: limit,
            api_key: this.apiKey
          }
        }
      );

      return response.data.foods.map((food: any) => ({
        id: food.fdcId,
        name: food.description,
        brand: food.brandOwner,
        nutrients: food.foodNutrients.map((nutrient: any) => ({
          name: nutrient.nutrient.name,
          amount: nutrient.amount,
          unit: nutrient.nutrient.unitName
        })),
        source: 'usda'
      }));
    } catch (error) {
      console.error('Failed to search food items:', error);
      throw error;
    }
  }

  /**
   * Get food details
   */
  async getFoodDetails(foodId: string): Promise<any> {
    try {
      const response = await axios.get(
        `https://api.nal.usda.gov/fdc/v1/food/${foodId}`,
        {
          params: {
            api_key: this.apiKey
          }
        }
      );

      return {
        id: response.data.fdcId,
        name: response.data.description,
        brand: response.data.brandOwner,
        nutrients: response.data.foodNutrients.map((nutrient: any) => ({
          name: nutrient.nutrient.name,
          amount: nutrient.amount,
          unit: nutrient.nutrient.unitName
        })),
        source: 'usda'
      };
    } catch (error) {
      console.error('Failed to get food details:', error);
      throw error;
    }
  }

  /**
   * Analyze food image
   */
  async analyzeFoodImage(imageBase64: string): Promise<any> {
    try {
      const response = await axios.post(
        `https://api.clarifai.com/v2/models/food-item-recognition/versions/1d5fd481e0cf4826b70e1a8f4f3d90ff/outputs`,
        {
          inputs: [
            {
              data: {
                image: {
                  base64: imageBase64
                }
              }
            }
          ]
        },
        {
          headers: {
            'Authorization': `Key ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.outputs[0].data.concepts.map((concept: any) => ({
        name: concept.name,
        confidence: concept.value,
        source: 'clarifai'
      }));
    } catch (error) {
      console.error('Failed to analyze food image:', error);
      throw error;
    }
  }
}
```

### Medication API Integration

```typescript
// src/integrations/medication.ts
import axios from 'axios';

export class MedicationIntegration {
  private static instance: MedicationIntegration;

  public static getInstance(): MedicationIntegration {
    if (!MedicationIntegration.instance) {
      MedicationIntegration.instance = new MedicationIntegration();
    }
    return MedicationIntegration.instance;
  }

  /**
   * Initialize medication integration
   */
  async initialize(apiKey: string): Promise<void> {
    this.apiKey = apiKey;
  }

  /**
   * Search medications
   */
  async searchMedications(query: string, limit: number = 10): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://api.drugs.com/v1/medications/search`,
        {
          params: {
            q: query,
            limit: limit,
            api_key: this.apiKey
          }
        }
      );

      return response.data.medications.map((medication: any) => ({
        id: medication.id,
        name: medication.name,
        genericName: medication.genericName,
        brandNames: medication.brandNames,
        dosageForms: medication.dosageForms,
        indications: medication.indications,
        contraindications: medication.contraindications,
        sideEffects: medication.sideEffects,
        interactions: medication.interactions,
        source: 'drugs.com'
      }));
    } catch (error) {
      console.error('Failed to search medications:', error);
      throw error;
    }
  }

  /**
   * Get medication details
   */
  async getMedicationDetails(medicationId: string): Promise<any> {
    try {
      const response = await axios.get(
        `https://api.drugs.com/v1/medications/${medicationId}`,
        {
          params: {
            api_key: this.apiKey
          }
        }
      );

      return {
        id: response.data.id,
        name: response.data.name,
        genericName: response.data.genericName,
        brandNames: response.data.brandNames,
        dosageForms: response.data.dosageForms,
        indications: response.data.indications,
        contraindications: response.data.contraindications,
        sideEffects: response.data.sideEffects,
        interactions: response.data.interactions,
        source: 'drugs.com'
      };
    } catch (error) {
      console.error('Failed to get medication details:', error);
      throw error;
    }
  }

  /**
   * Check drug interactions
   */
  async checkDrugInteractions(medicationIds: string[]): Promise<any[]> {
    try {
      const response = await axios.post(
        `https://api.drugs.com/v1/medications/interactions`,
        {
          medications: medicationIds
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.interactions.map((interaction: any) => ({
        medications: interaction.medications,
        severity: interaction.severity,
        description: interaction.description,
        clinicalEffects: interaction.clinicalEffects,
        management: interaction.management,
        source: 'drugs.com'
      }));
    } catch (error) {
      console.error('Failed to check drug interactions:', error);
      throw error;
    }
  }
}
```

## 🔄 Data Synchronization

### Sync Service

```typescript
// src/integrations/sync.ts
import { EventEmitter } from 'events';

export class DataSyncService extends EventEmitter {
  private static instance: DataSyncService;

  public static getInstance(): DataSyncService {
    if (!DataSyncService.instance) {
      DataSyncService.instance = new DataSyncService();
    }
    return DataSyncService.instance;
  }

  /**
   * Sync all user data
   */
  async syncAllUserData(userId: string): Promise<void> {
    try {
      this.emit('syncStarted', { userId });

      // Get user's connected devices
      const devices = await this.getUserDevices(userId);

      // Sync data from each device
      for (const device of devices) {
        await this.syncDeviceData(userId, device);
      }

      // Sync data from health platforms
      await this.syncHealthPlatformData(userId);

      // Sync data from medical systems
      await this.syncMedicalSystemData(userId);

      this.emit('syncCompleted', { userId });
    } catch (error) {
      this.emit('syncError', { userId, error });
      throw error;
    }
  }

  /**
   * Sync device data
   */
  async syncDeviceData(userId: string, device: any): Promise<void> {
    try {
      this.emit('deviceSyncStarted', { userId, deviceId: device.id });

      const startDate = device.lastSyncAt || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // Last 7 days
      const endDate = new Date();

      let healthData: any = {};

      switch (device.type) {
        case 'apple_watch':
          const healthKit = HealthKitIntegration.getInstance();
          healthData = await healthKit.getAllHealthData(startDate, endDate);
          break;

        case 'fitbit':
          const fitbit = FitbitIntegration.getInstance();
          healthData = await fitbit.getAllHealthData(startDate, endDate);
          break;

        case 'google_fit':
          const googleFit = GoogleFitIntegration.getInstance();
          healthData = await googleFit.getAllHealthData(startDate, endDate);
          break;

        default:
          throw new Error(`Unsupported device type: ${device.type}`);
      }

      // Process and store health data
      await this.processHealthData(userId, device.id, healthData);

      // Update device sync timestamp
      await this.updateDeviceSyncTimestamp(device.id, endDate);

      this.emit('deviceSyncCompleted', { userId, deviceId: device.id });
    } catch (error) {
      this.emit('deviceSyncError', { userId, deviceId: device.id, error });
      throw error;
    }
  }

  /**
   * Sync health platform data
   */
  async syncHealthPlatformData(userId: string): Promise<void> {
    try {
      this.emit('platformSyncStarted', { userId });

      // Get user's connected health platforms
      const platforms = await this.getUserHealthPlatforms(userId);

      for (const platform of platforms) {
        await this.syncPlatformData(userId, platform);
      }

      this.emit('platformSyncCompleted', { userId });
    } catch (error) {
      this.emit('platformSyncError', { userId, error });
      throw error;
    }
  }

  /**
   * Sync medical system data
   */
  async syncMedicalSystemData(userId: string): Promise<void> {
    try {
      this.emit('medicalSyncStarted', { userId });

      // Get user's connected medical systems
      const medicalSystems = await this.getUserMedicalSystems(userId);

      for (const system of medicalSystems) {
        await this.syncMedicalSystemData(userId, system);
      }

      this.emit('medicalSyncCompleted', { userId });
    } catch (error) {
      this.emit('medicalSyncError', { userId, error });
      throw error;
    }
  }

  /**
   * Process health data
   */
  private async processHealthData(userId: string, deviceId: string, healthData: any): Promise<void> {
    // Process heart rate data
    if (healthData.heartRate) {
      for (const metric of healthData.heartRate) {
        await this.storeHealthMetric(userId, deviceId, {
          metricType: 'heart_rate',
          value: metric.value,
          unit: metric.unit,
          timestamp: metric.timestamp,
          source: metric.source,
          metadata: metric.metadata
        });
      }
    }

    // Process step count data
    if (healthData.steps) {
      for (const metric of healthData.steps) {
        await this.storeHealthMetric(userId, deviceId, {
          metricType: 'steps',
          value: metric.value,
          unit: metric.unit,
          timestamp: metric.timestamp,
          source: metric.source,
          metadata: metric.metadata
        });
      }
    }

    // Process sleep data
    if (healthData.sleep) {
      for (const metric of healthData.sleep) {
        await this.storeHealthMetric(userId, deviceId, {
          metricType: 'sleep',
          value: metric.value,
          unit: metric.unit,
          timestamp: metric.timestamp,
          source: metric.source,
          metadata: metric.metadata
        });
      }
    }

    // Process weight data
    if (healthData.weight) {
      for (const metric of healthData.weight) {
        await this.storeHealthMetric(userId, deviceId, {
          metricType: 'weight',
          value: metric.value,
          unit: metric.unit,
          timestamp: metric.timestamp,
          source: metric.source,
          metadata: metric.metadata
        });
      }
    }
  }

  /**
   * Store health metric
   */
  private async storeHealthMetric(userId: string, deviceId: string, metric: any): Promise<void> {
    // Store in database
    await DatabaseService.query(
      `INSERT INTO health_metrics 
       (user_id, device_id, metric_type, value, unit, timestamp, source, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (user_id, device_id, metric_type, timestamp) 
       DO UPDATE SET value = $4, metadata = $8`,
      [
        userId,
        deviceId,
        metric.metricType,
        metric.value,
        metric.unit,
        metric.timestamp,
        metric.source,
        JSON.stringify(metric.metadata)
      ]
    );
  }

  /**
   * Update device sync timestamp
   */
  private async updateDeviceSyncTimestamp(deviceId: string, timestamp: Date): Promise<void> {
    await DatabaseService.query(
      'UPDATE devices SET last_sync_at = $1 WHERE id = $2',
      [timestamp, deviceId]
    );
  }

  /**
   * Get user devices
   */
  private async getUserDevices(userId: string): Promise<any[]> {
    const result = await DatabaseService.query(
      'SELECT * FROM devices WHERE user_id = $1 AND is_connected = true',
      [userId]
    );
    return result.rows;
  }

  /**
   * Get user health platforms
   */
  private async getUserHealthPlatforms(userId: string): Promise<any[]> {
    const result = await DatabaseService.query(
      'SELECT * FROM health_platforms WHERE user_id = $1 AND is_connected = true',
      [userId]
    );
    return result.rows;
  }

  /**
   * Get user medical systems
   */
  private async getUserMedicalSystems(userId: string): Promise<any[]> {
    const result = await DatabaseService.query(
      'SELECT * FROM medical_systems WHERE user_id = $1 AND is_connected = true',
      [userId]
    );
    return result.rows;
  }
}
```

## 🔧 Integration Configuration

### Integration Manager

```typescript
// src/integrations/manager.ts
export class IntegrationManager {
  private static instance: IntegrationManager;

  public static getInstance(): IntegrationManager {
    if (!IntegrationManager.instance) {
      IntegrationManager.instance = new IntegrationManager();
    }
    return IntegrationManager.instance;
  }

  /**
   * Initialize all integrations
   */
  async initializeAll(): Promise<void> {
    try {
      // Initialize device integrations
      await HealthKitIntegration.getInstance().initialize();
      await GoogleFitIntegration.getInstance().initialize();

      // Initialize third-party service integrations
      await WeatherIntegration.getInstance().initialize(process.env.OPENWEATHER_API_KEY!);
      await NutritionIntegration.getInstance().initialize(process.env.USDA_API_KEY!);
      await MedicationIntegration.getInstance().initialize(process.env.DRUGS_API_KEY!);

      console.log('All integrations initialized successfully');
    } catch (error) {
      console.error('Failed to initialize integrations:', error);
      throw error;
    }
  }

  /**
   * Get integration status
   */
  async getIntegrationStatus(): Promise<{
    deviceIntegrations: any[];
    serviceIntegrations: any[];
    medicalIntegrations: any[];
  }> {
    return {
      deviceIntegrations: [
        { name: 'Apple HealthKit', status: 'available', connected: true },
        { name: 'Google Fit', status: 'available', connected: true },
        { name: 'Fitbit', status: 'available', connected: false }
      ],
      serviceIntegrations: [
        { name: 'OpenWeatherMap', status: 'available', connected: true },
        { name: 'USDA Nutrition', status: 'available', connected: true },
        { name: 'Drugs.com', status: 'available', connected: true }
      ],
      medicalIntegrations: [
        { name: 'Epic MyChart', status: 'available', connected: false },
        { name: 'Cerner', status: 'available', connected: false },
        { name: '1C:Медицина', status: 'available', connected: false }
      ]
    };
  }
}
```

## 📋 Integration Checklist

### Pre-Integration Setup

- [ ] **Device Integrations**
  - [ ] Apple HealthKit configured
  - [ ] Google Fit configured
  - [ ] Fitbit Web API configured
  - [ ] Samsung Health configured
  - [ ] Garmin Connect configured

- [ ] **Medical System Integrations**
  - [ ] EHR systems configured
  - [ ] Laboratory systems configured
  - [ ] Pharmacy systems configured
  - [ ] Telemedicine platforms configured
  - [ ] Medical device APIs configured

- [ ] **Third-Party Service Integrations**
  - [ ] Weather APIs configured
  - [ ] Nutrition APIs configured
  - [ ] Medication APIs configured
  - [ ] Genetic testing APIs configured
  - [ ] AI/ML services configured

### Integration Testing

- [ ] **Device Integration Testing**
  - [ ] HealthKit data sync tested
  - [ ] Google Fit data sync tested
  - [ ] Fitbit data sync tested
  - [ ] Device connection tested
  - [ ] Data validation tested

- [ ] **Medical System Integration Testing**
  - [ ] EHR data sync tested
  - [ ] Lab results sync tested
  - [ ] Medication history sync tested
  - [ ] Vital signs sync tested
  - [ ] Data security tested

- [ ] **Third-Party Service Integration Testing**
  - [ ] Weather data integration tested
  - [ ] Nutrition data integration tested
  - [ ] Medication data integration tested
  - [ ] API rate limits tested
  - [ ] Error handling tested

### Production Deployment

- [ ] **Integration Monitoring**
  - [ ] Sync status monitoring
  - [ ] Error rate monitoring
  - [ ] Data quality monitoring
  - [ ] Performance monitoring
  - [ ] Security monitoring

- [ ] **Data Management**
  - [ ] Data synchronization scheduled
  - [ ] Data validation implemented
  - [ ] Data backup configured
  - [ ] Data retention policies set
  - [ ] Data privacy compliance

---

## 🎯 Integration Best Practices

### 1. Data Synchronization
- Implement robust error handling
- Use appropriate sync intervals
- Validate data quality
- Handle rate limits
- Monitor sync performance

### 2. Security
- Use secure authentication
- Encrypt sensitive data
- Implement access controls
- Monitor for security threats
- Regular security audits

### 3. Performance
- Optimize API calls
- Implement caching
- Use batch operations
- Monitor response times
- Handle timeouts gracefully

### 4. Reliability
- Implement retry logic
- Handle network failures
- Use circuit breakers
- Monitor service health
- Implement fallback mechanisms

---

**Remember**: Integrations are critical for providing comprehensive health insights. Regular testing, monitoring, and optimization are essential for maintaining reliable integrations. For more information, see the main [README.md](README.md) file.