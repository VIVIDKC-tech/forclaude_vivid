"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

export type MapPoint = { id: string; lat: number; lon: number; title: string; sub?: string; highlight?: boolean };

function Fit({ points, center }: { points: MapPoint[]; center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) {
      map.setView(center, 11);
      return;
    }
    const lats = [center[0], ...points.map((p) => p.lat)];
    const lons = [center[1], ...points.map((p) => p.lon)];
    const b: LatLngBoundsExpression = [
      [Math.min(...lats), Math.min(...lons)],
      [Math.max(...lats), Math.max(...lons)],
    ];
    map.fitBounds(b, { padding: [32, 32], maxZoom: 14 });
  }, [map, points, center]);
  return null;
}

// Any XYZ raster tile service works (MapTiler, Stadia, Thunderforest, self-hosted). Defaults to
// OpenStreetMap's standard tiles, rendered monochrome by CSS to match MOTLY's palette.
const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export default function DealerMap({ center, points, dark, selected, onSelect }: { center: [number, number]; points: MapPoint[]; dark: boolean; selected?: string | null; onSelect?: (id: string) => void }) {
  return (
    <MapContainer center={center} zoom={11} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} className={process.env.NEXT_PUBLIC_MAP_TILE_URL ? "" : "motly-mono-tiles"} />
      <CircleMarker center={center} radius={7} pathOptions={{ color: dark ? "#f4f4f2" : "#0b0b0c", weight: 3, fillColor: "#f4ede0", fillOpacity: 1 }}>
        <Popup>Your search location</Popup>
      </CircleMarker>
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lon]}
          radius={selected === p.id ? 10 : 7}
          eventHandlers={{ click: () => onSelect?.(p.id) }}
          pathOptions={{ color: "#7a5a1e", weight: selected === p.id ? 3 : 1.5, fillColor: p.highlight ? "#b08a4a" : dark ? "#9b9b9f" : "#38383b", fillOpacity: 0.9 }}
        >
          <Popup>
            <strong>{p.title}</strong>
            {p.sub && <div>{p.sub}</div>}
          </Popup>
        </CircleMarker>
      ))}
      <Fit points={points} center={center} />
    </MapContainer>
  );
}
