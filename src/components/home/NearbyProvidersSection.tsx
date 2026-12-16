"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Home,
  LocateFixed,
  MapPin,
  Navigation,
  Star,
} from "lucide-react";
import { formatCurrencyBRL } from "@/lib/utils";

export interface HomeProviderCard {
  id: string;
  slug: string;
  type: string;
  business_name: string;
  description: string | null;
  logo_url: string | null;
  address_neighborhood: string | null;
  address_city: string | null;
  latitude: number | null;
  longitude: number | null;
  rating_avg: number;
  rating_count: number;
  serves_at_home: boolean;
  minPrice: number | null;
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

export function NearbyProvidersSection({
  providers,
  defaultRadiusKm,
}: {
  providers: HomeProviderCard[];
  defaultRadiusKm: number;
}) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  function requestLocation() {
    setGeoMessage(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("Seu navegador não suporta geolocalização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setGeoMessage(
          "Libere a permissão de localização no navegador para ver os locais mais próximos em km."
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  // Se o usuário já concedeu permissão de localização antes, ativa automaticamente sem incomodar
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation ||
      !navigator.permissions
    ) {
      return;
    }
    let cancelled = false;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        if (!cancelled && status.state === "granted") {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              if (!cancelled) {
                setCoords({
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                });
              }
            },
            () => {},
            { enableHighAccuracy: false, timeout: 6000 }
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const displayed = useMemo(() => {
    const enriched = providers.map((p) => {
      const distanceKm =
        coords && p.latitude != null && p.longitude != null
          ? haversineKm(coords.lat, coords.lng, p.latitude, p.longitude)
          : null;
      return { ...p, distanceKm };
    });

    if (coords) {
      enriched.sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) {
          return Number(b.rating_avg || 0) - Number(a.rating_avg || 0);
        }
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }

    return enriched.slice(0, 4);
  }, [providers, coords]);

  return (
    <section aria-labelledby="providers-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="providers-heading"
            className="font-display text-2xl font-extrabold text-[#5B1A7E]"
          >
            {coords
              ? "Recomendados perto de você"
              : "Serviços perto de você"}
          </h2>
          {coords && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#22A861]">
              <Navigation className="h-3.5 w-3.5" />
              Localização ativa — ordenados pela menor distância
              {defaultRadiusKm > 0 ? ` (raio padrão ${defaultRadiusKm} km)` : ""}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={locating}
            onClick={requestLocation}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#5B1A7E]/20 bg-white px-3.5 text-xs font-bold text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7] disabled:opacity-60 cursor-pointer"
          >
            <LocateFixed className="h-3.5 w-3.5 text-[#FF7A00]" />
            {locating
              ? "Localizando..."
              : coords
              ? "Atualizar localização"
              : "Usar minha localização"}
          </button>

          <Link
            href={coords ? "/servicos?perto=1" : "/servicos"}
            className="text-sm font-bold text-[#FF7A00] hover:underline"
          >
            Ver todos e mapa
          </Link>
        </div>
      </div>

      {geoMessage && (
        <p className="rounded-2xl border border-[#FFB800]/40 bg-[#FFF7E6] px-4 py-2.5 text-xs font-bold text-[#9A6B00]">
          {geoMessage}
        </p>
      )}

      {displayed.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {displayed.map((prov) => (
            <div
              key={prov.id}
              className="card-axpet flex flex-col justify-between p-5 transition-all hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="story-ring shrink-0 rounded-full p-0.5">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                      {prov.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prov.logo_url}
                          alt={prov.business_name}
                          className="h-full w-full object-cover"
                        />
                      ) : prov.type === "company" ? (
                        <Building2 className="h-5 w-5 text-[#FF7A00]" />
                      ) : (
                        <Briefcase className="h-5 w-5 text-[#FF7A00]" />
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                      <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                      {Number(prov.rating_avg || 0).toFixed(1)} (
                      {prov.rating_count})
                    </span>
                    <Link
                      href={`/profissional/${prov.slug}`}
                      className="font-display block truncate text-base font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                    >
                      {prov.business_name}
                    </Link>
                  </div>
                </div>

                {prov.distanceKm !== null && (
                  <div className="mt-2.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5B1A7E]">
                      <Navigation className="h-3 w-3 text-[#FF7A00]" />
                      {formatKm(prov.distanceKm)} de você
                    </span>
                  </div>
                )}

                <p className="mt-2.5 line-clamp-2 text-xs text-[#6E6A78]">
                  {prov.description || "Atendimento dedicado para o seu pet."}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6E6A78]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                    {[prov.address_neighborhood, prov.address_city]
                      .filter(Boolean)
                      .join(", ") || "Brasil"}
                  </span>
                  {prov.serves_at_home && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#22A861]/15 px-2 py-0.5 text-[10px] font-bold text-[#22A861]">
                      <Home className="h-3 w-3" />
                      Domicílio
                    </span>
                  )}
                </div>

                {prov.minPrice !== null && (
                  <p className="mt-2 text-xs font-bold text-[#FF7A00]">
                    A partir de {formatCurrencyBRL(prov.minPrice)}
                  </p>
                )}
              </div>

              <Link
                href={`/profissional/${prov.slug}`}
                className="bg-brand-orange-gradient mt-4 inline-flex h-10 w-full items-center justify-center rounded-full text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.4)]"
              >
                Agendar
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card-axpet flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <p className="text-sm text-[#6E6A78]">
            Ainda não há profissionais aprovados na sua região. Cadastre seu
            negócio pet!
          </p>
          <Link
            href="/cadastro"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-sm font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
          >
            Sou profissional ou empresa
          </Link>
        </div>
      )}
    </section>
  );
}
