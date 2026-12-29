import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const PIN_ICON = L.divIcon({
  className: '',
  iconSize: [28, 34],
  iconAnchor: [14, 34],
  popupAnchor: [0, -34],
  html: '<svg width="28" height="34" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1C6.48 1 2 5.48 2 11c0 7.25 10 17.5 10 17.5S22 18.25 22 11c0-5.52-4.48-10-10-10Z" fill="#B4532D" stroke="#FFFFFF" stroke-width="1.75"/><circle cx="12" cy="11" r="3.5" fill="#FFFFFF"/></svg>',
});

export default function CompanyMap({
  latitude,
  longitude,
  label,
  title,
}: {
  latitude: number;
  longitude: number;
  label: string;
  title: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const map = L.map(node, {
      center: [latitude, longitude],
      zoom: 15,
      scrollWheelZoom: false,
    });
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);
    const marker = L.marker([latitude, longitude], { icon: PIN_ICON }).addTo(map);
    if (label.trim()) {
      const text = document.createElement('span');
      text.textContent = label.trim();
      marker.bindPopup(text);
    }

    return () => {
      map.remove();
    };
  }, [latitude, longitude, label]);

  return (
    <div ref={containerRef} role="region" aria-label={title} className="relative z-0 h-64 w-full" />
  );
}
