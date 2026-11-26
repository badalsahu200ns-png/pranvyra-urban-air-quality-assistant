// Ambient TypeScript declarations for Google Maps JavaScript API v3
// Loaded dynamically by GoogleMapProvider using VITE_GOOGLE_MAPS_API_KEY

declare namespace google.maps {
  class LatLng {
    constructor(lat: number, lng: number);
    lat(): number;
    lng(): number;
  }

  class Map {
    constructor(mapDiv: HTMLElement, opts?: MapOptions);
    setCenter(latLng: LatLngLiteral): void;
    setZoom(zoom: number): void;
  }

  interface LatLngLiteral {
    lat: number;
    lng: number;
  }

  interface MapOptions {
    center?: LatLngLiteral;
    zoom?: number;
    mapId?: string;
    disableDefaultUI?: boolean;
    zoomControl?: boolean;
    mapTypeControl?: boolean;
    streetViewControl?: boolean;
    fullscreenControl?: boolean;
    styles?: MapTypeStyle[];
  }

  interface MapTypeStyle {
    featureType?: string;
    elementType?: string;
    stylers?: Array<Record<string, string | number | boolean>>;
  }

  class Circle {
    constructor(opts?: {
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
      fillColor?: string;
      fillOpacity?: number;
      map?: Map;
      center?: LatLngLiteral;
      radius?: number;
    });
    setMap(map: Map | null): void;
    addListener(eventName: string, handler: () => void): void;
  }

  class Marker {
    constructor(opts?: {
      position?: LatLngLiteral;
      map?: Map;
      title?: string;
      icon?: string | { url: string; scaledSize?: Size };
    });
    setMap(map: Map | null): void;
    addListener(eventName: string, handler: () => void): void;
  }

  class Size {
    constructor(width: number, height: number);
  }

  class InfoWindow {
    constructor(opts?: { content?: string | Node });
    setContent(content?: string | Node | null): void;
    open(opts?: { map?: Map; anchor?: unknown }): void;
    close(): void;
  }

  namespace marker {
    class AdvancedMarkerElement {
      constructor(opts?: {
        map?: Map;
        position?: LatLngLiteral;
        title?: string;
        content?: HTMLElement;
      });
      map: Map | null;
      addListener(eventName: string, handler: () => void): void;
    }
  }
}

interface Window {
  google?: {
    maps?: typeof google.maps;
  };
  gm_authFailure?: () => void;
  __pranvyraInitGoogleMaps?: () => void;
}
