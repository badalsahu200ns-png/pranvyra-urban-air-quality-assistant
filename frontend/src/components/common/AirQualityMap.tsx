import React from 'react';
import { Language, MonitoringStation } from '../../types';
import { LiveMapView } from '../map/LiveMapView';

interface AirQualityMapProps {
  latitude: number;
  longitude: number;
  cityName: string;
  aqi: number | null;
  category: string;
  stations: MonitoringStation[];
  language?: Language;
  source?: string;
  timestamp?: string | null;
  observationType?: string;
  freshnessStatus?: string;
}

/**
 * Backward-compatible wrapper rendering the Google Maps-based LiveMapView.
 */
export const AirQualityMap: React.FC<AirQualityMapProps> = (props) => {
  return <LiveMapView {...props} />;
};
