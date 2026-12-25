import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search, Crosshair, MapPin, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Input } from './Input';
import styles from './LocationPicker.module.css';

interface LocationPickerProps {
  lat: string;
  lng: string;
  radiusMeters: number;
  onChange: (lat: string, lng: string, suggestedAddress?: string) => void;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const DEFAULT_CUSCO_LAT = -13.5186;
const DEFAULT_CUSCO_LNG = -71.9788;

const pinIcon = L.divIcon({
  className: 'educca-map-pin',
  html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:#176B53;border:3px solid #ffffff;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(0,0,0,0.3);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

export const LocationPicker: React.FC<LocationPickerProps> = ({
  lat,
  lng,
  radiusMeters,
  onChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);

  const parsedLat = Number.isFinite(parseFloat(lat)) ? parseFloat(lat) : DEFAULT_CUSCO_LAT;
  const parsedLng = Number.isFinite(parseFloat(lng)) ? parseFloat(lng) : DEFAULT_CUSCO_LNG;
  const safeRadius = Number.isFinite(radiusMeters) && radiusMeters >= 10 ? radiusMeters : 80;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [parsedLat, parsedLng],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([parsedLat, parsedLng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    const circle = L.circle([parsedLat, parsedLng], {
      radius: safeRadius,
      color: '#176B53',
      fillColor: '#176B53',
      fillOpacity: 0.14,
      weight: 2,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      circle.setLatLng(pos);
      onChange(pos.lat.toFixed(6), pos.lng.toFixed(6));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      circle.setLatLng(e.latlng);
      onChange(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    // Ensure tiles render cleanly inside modal animations
    window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position & circle radius when props change
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !circleRef.current) return;
    const pos: L.LatLngExpression = [parsedLat, parsedLng];
    markerRef.current.setLatLng(pos);
    circleRef.current.setLatLng(pos);
    circleRef.current.setRadius(safeRadius);
  }, [parsedLat, parsedLng, safeRadius]);

  const moveTo = (newLat: number, newLng: number, address?: string) => {
    onChange(newLat.toFixed(6), newLng.toFixed(6), address);
    if (mapRef.current && markerRef.current && circleRef.current) {
      mapRef.current.setView([newLat, newLng], 17);
      markerRef.current.setLatLng([newLat, newLng]);
      circleRef.current.setLatLng([newLat, newLng]);
    }
  };

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsSearching(true);
    setStatusMsg(null);
    setResults([]);
    try {
      const searchText = trimmed.toLowerCase().includes('cusco')
        ? trimmed
        : `${trimmed}, Cusco, Peru`;
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchText)}&format=json&limit=5&countrycodes=pe`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
      if (!res.ok) throw new Error('No se pudo buscar la dirección.');
      const data = (await res.json()) as NominatimResult[];
      if (data.length === 0) {
        setStatusMsg('No encontramos ese lugar. Prueba otro nombre o haz clic en el mapa.');
      } else {
        setResults(data);
      }
    } catch {
      setStatusMsg('No se pudo conectar con el buscador. Puedes marcar el punto directamente en el mapa.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg('Tu navegador no permite obtener la ubicación actual.');
      return;
    }
    setIsLocating(true);
    setStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        moveTo(pos.coords.latitude, pos.coords.longitude);
        setIsLocating(false);
      },
      () => {
        setStatusMsg('No pudimos acceder a tu ubicación. Verifica los permisos del navegador.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.searchRow}>
        <div className={styles.searchInputWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar mercado, colegio o avenida en Cusco..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
          />
        </div>
        <button
          type="button"
          className={styles.toolbarBtn}
          onClick={handleSearch}
          disabled={isSearching}
        >
          {isSearching ? <Loader2 size={14} /> : <Search size={14} />}
          <span>Buscar</span>
        </button>
        <button
          type="button"
          className={styles.toolbarBtn}
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          title="Usar mi ubicación actual"
        >
          {isLocating ? <Loader2 size={14} /> : <Crosshair size={14} />}
          <span>Mi ubicación</span>
        </button>
      </div>

      {results.length > 0 && (
        <div className={styles.resultsList}>
          {results.map(item => (
            <button
              key={item.place_id}
              type="button"
              className={styles.resultItem}
              onClick={() => {
                moveTo(parseFloat(item.lat), parseFloat(item.lon), item.display_name);
                setResults([]);
                setQuery('');
              }}
            >
              <MapPin size={14} style={{ flexShrink: 0, marginTop: 2, color: '#176B53' }} />
              <span>{item.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {statusMsg && <div className={styles.statusMsg}>{statusMsg}</div>}

      <div className={styles.mapWrapper}>
        <div ref={mapContainerRef} className={styles.mapElement} />
      </div>

      <div className={styles.hintRow}>
        <span className={styles.hintText}>
          Haz clic o arrastra el marcador para ubicar la sede. El círculo verde muestra el área permitida ({safeRadius} m).
        </span>
        <button
          type="button"
          className={styles.manualToggle}
          onClick={() => setShowManual(prev => !prev)}
        >
          {showManual ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>Ajuste manual</span>
        </button>
      </div>

      {showManual && (
        <div className={styles.manualGrid}>
          <Input
            label="Latitud"
            type="number"
            step="any"
            value={lat}
            onChange={e => onChange(e.target.value, lng)}
          />
          <Input
            label="Longitud"
            type="number"
            step="any"
            value={lng}
            onChange={e => onChange(lat, e.target.value)}
          />
        </div>
      )}
    </div>
  );
};
