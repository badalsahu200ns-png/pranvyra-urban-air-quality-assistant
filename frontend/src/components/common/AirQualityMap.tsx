import React from 'react';
import { LiveMapView, LiveMapViewProps } from '../map/LiveMapView';

type AirQualityMapProps = LiveMapViewProps;

/**
 * Backward-compatible wrapper rendering the OpenStreetMap + Leaflet LiveMapView.
 */
export const AirQualityMap: React.FC<AirQualityMapProps> = (props) => {
  return <LiveMapView {...props} />;
};
