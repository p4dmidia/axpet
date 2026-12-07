"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatCurrencyBRL } from "@/lib/utils";

export interface MapProviderItem {
  id: string;
  slug: string;
  business_name: string;
  type: string;
  latitude: number | null;
  longitude: number | null;
  rating_avg: number;
  rating_count: number;
  minPrice: number | null;
  distanceKm: number | null;
  addressLabel: string;
}

export function ServicesMap({
  providers,
  userCoords,
}: {
  providers: MapProviderItem[];
  userCoords: { lat: number; lng: number } | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  const mappable = providers.filter(
    (p) => typeof p.latitude === "number" && typeof p.longitude === "number"
  );

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const initialCenter: [number, number] = userCoords
        ? [userCoords.lat, userCoords.lng]
        : mappable[0]
        ? [mappable[0].latitude!, mappable[0].longitude!]
        : [-23.5614, -46.6559]; // São Paulo padrão

      mapRef.current = L.map(containerRef.current, {
        center: initialCenter,
        zoom: 13,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Limpa marcadores anteriores
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    const bounds: [number, number][] = [];

    if (userCoords) {
      bounds.push([userCoords.lat, userCoords.lng]);
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 9,
        fillColor: "#5B1A7E",
        color: "#FFFFFF",
        weight: 3,
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup("<strong>Você está aqui</strong>");
    }

    const pinIcon = L.divIcon({
      className: "axpet-map-pin",
      html: `<div style="width:32px;height:32px;border-radius:9999px;background:linear-gradient(135deg,#FF6A00,#FFB300);border:3px solid #fff;box-shadow:0 4px 12px rgba(91,26,126,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:14px;">🐾</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    for (const prov of mappable) {
      const lat = prov.latitude!;
      const lng = prov.longitude!;
      bounds.push([lat, lng]);

      const priceText =
        prov.minPrice !== null
          ? `<div style="font-weight:700;color:#FF7A00;margin-top:4px;">A partir de ${formatCurrencyBRL(
              prov.minPrice
            )}</div>`
          : "";
      const distText =
        prov.distanceKm !== null
          ? ` • ${prov.distanceKm.toFixed(1)} km`
          : "";

      const popupHtml = `
        <div style="font-family:Nunito,sans-serif;min-width:190px;">
          <div style="font-weight:800;color:#5B1A7E;font-size:15px;">${prov.business_name}</div>
          <div style="font-size:12px;color:#6E6A78;margin-top:2px;">⭐ ${Number(
            prov.rating_avg || 0
          ).toFixed(1)} (${prov.rating_count})${distText}</div>
          <div style="font-size:11px;color:#6E6A78;margin-top:2px;">${prov.addressLabel}</div>
          ${priceText}
          <a href="/profissional/${prov.slug}" style="display:inline-block;margin-top:8px;padding:6px 14px;border-radius:9999px;background:#FF7A00;color:#fff;font-weight:700;font-size:12px;text-decoration:none;">Ver página e agendar</a>
        </div>
      `;

      L.marker([lat, lng], { icon: pinIcon }).addTo(map).bindPopup(popupHtml);
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
  }, [mappable, userCoords]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="card-axpet overflow-hidden">
      <div ref={containerRef} className="h-[460px] w-full z-0" />
      {mappable.length === 0 && (
        <div className="border-t border-[#5B1A7E]/10 bg-[#FBF8FD] p-3 text-center text-xs font-semibold text-[#6E6A78]">
          Nenhum dos resultados filtrados possui localização (coordenadas) no
          mapa.
        </div>
      )}
    </div>
  );
}
