"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  CalendarCheck,
  Clock,
  Home,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

const ServicesMap = dynamic(
  () => import("@/components/search/ServicesMap").then((m) => m.ServicesMap),
  {
    ssr: false,
    loading: () => (
      <div className="card-axpet flex h-[460px] items-center justify-center text-sm font-bold text-[#5B1A7E]">
        Carregando mapa...
      </div>
    ),
  }
);

export interface SearchCategory {
  id: string;
  name: string;
  slug: string;
}

export interface SearchProviderItem {
  id: string;
  slug: string;
  type: "professional" | "company";
  business_name: string;
  description: string | null;
  logo_url: string | null;
  address_neighborhood: string | null;
  address_city: string | null;
  address_state: string | null;
  latitude: number | null;
  longitude: number | null;
  serves_at_home: boolean;
  rating_avg: number;
  rating_count: number;
  categorySlugs: string[];
  categoryNames: string[];
  serviceNames: string[];
  minPrice: number | null;
  availableDays: number[];
}

function normText(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const STOP_WORDS = new Set(["e", "de", "da", "do", "das", "dos", "para", "com", "em", "no", "na", "&", "+"]);

function tokenizeSearch(q: string): string[] {
  return normText(q)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));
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

export function ServicesExplorer({
  providers,
  categories,
  defaultSearchRadiusKm,
  initialQuery,
  initialCategory,
  initialType,
  initialNearMe = false,
}: {
  providers: SearchProviderItem[];
  categories: SearchCategory[];
  defaultSearchRadiusKm: number;
  initialQuery: string;
  initialCategory: string;
  initialType: string;
  initialNearMe?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedType, setSelectedType] = useState<string>(initialType || "all");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);
  const [onlyHome, setOnlyHome] = useState(false);
  const [onlyToday, setOnlyToday] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // Geolocalização ("Perto de mim"):
  // Só restringe por raio quando o usuário pedir explicitamente (?perto=1 ou botão "Perto de mim").
  // Quando detectada automaticamente em segundo plano, apenas ordena por distância sem esconder resultados.
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(
    initialNearMe ? defaultSearchRadiusKm : 0
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const todayDow = new Date().getDay();

  // Ativa geolocalização automaticamente se veio com ?perto=1 ou se permissão já foi concedida
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    let cancelled = false;

    const fetchCoords = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!cancelled) {
            setUserCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
          }
        },
        () => {},
        { enableHighAccuracy: false, timeout: 8000 }
      );
    };

    if (initialNearMe) {
      fetchCoords();
      return () => {
        cancelled = true;
      };
    }

    if (navigator.permissions) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (!cancelled && status.state === "granted") {
            fetchCoords();
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [initialNearMe]);

  function handleLocateMe() {
    setGeoError(null);
    if (userCoords && radiusKm > 0) {
      // Clicar novamente quando o raio já está ativo remove a restrição de raio
      setRadiusKm(0);
      return;
    }
    if (userCoords && radiusKm === 0) {
      setRadiusKm(defaultSearchRadiusKm);
      return;
    }
    if (!navigator.geolocation) {
      setGeoError("Seu navegador não suporta geolocalização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setRadiusKm(defaultSearchRadiusKm);
        setLocating(false);
      },
      () => {
        setGeoError(
          "Não foi possível obter sua localização. Libere a permissão no navegador."
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  function clearFilters() {
    setQuery("");
    setSelectedCategory("");
    setSelectedType("all");
    setMaxPrice("");
    setMinRating(0);
    setOnlyHome(false);
    setOnlyToday(false);
    setUserCoords(null);
    setRadiusKm(0);
    setGeoError(null);
  }

  const filtered = useMemo(() => {
    const qTokens = tokenizeSearch(query);
    const maxPriceNum = maxPrice ? Number(maxPrice) : null;

    return providers
      .map((p) => {
        const distanceKm =
          userCoords && p.latitude !== null && p.longitude !== null
            ? haversineKm(
                userCoords.lat,
                userCoords.lng,
                p.latitude,
                p.longitude
              )
            : null;
        return { ...p, distanceKm };
      })
      .filter((p) => {
        if (qTokens.length > 0) {
          const haystack = normText(
            [
              p.business_name,
              p.description ?? "",
              p.address_neighborhood ?? "",
              p.address_city ?? "",
              ...p.categoryNames,
              ...p.serviceNames,
            ].join(" ")
          );
          if (!qTokens.every((tok) => haystack.includes(tok))) return false;
        }

        if (selectedCategory && !p.categorySlugs.includes(selectedCategory)) {
          return false;
        }

        if (selectedType !== "all" && p.type !== selectedType) {
          return false;
        }

        if (
          maxPriceNum !== null &&
          !Number.isNaN(maxPriceNum) &&
          maxPriceNum > 0
        ) {
          if (p.minPrice === null || p.minPrice > maxPriceNum) return false;
        }

        if (minRating > 0 && Number(p.rating_avg || 0) < minRating) {
          return false;
        }

        if (onlyHome && !p.serves_at_home) {
          return false;
        }

        if (onlyToday && !p.availableDays.includes(todayDow)) {
          return false;
        }

        if (userCoords && radiusKm > 0) {
          if (p.distanceKm === null || p.distanceKm > radiusKm) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (userCoords) {
          if (a.distanceKm !== null && b.distanceKm !== null) {
            return a.distanceKm - b.distanceKm;
          }
          if (a.distanceKm !== null) return -1;
          if (b.distanceKm !== null) return 1;
        }
        return Number(b.rating_avg || 0) - Number(a.rating_avg || 0);
      });
  }, [
    providers,
    query,
    selectedCategory,
    selectedType,
    maxPrice,
    minRating,
    onlyHome,
    onlyToday,
    userCoords,
    radiusKm,
    todayDow,
  ]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Barra de busca + Alternância Lista/Mapa */}
      <div className="card-axpet space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#FF7A00]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por banho, veterinário, passeador, bairro ou cidade..."
              className="h-11 w-full rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-4 pl-11 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={userCoords && radiusKm > 0 ? "secondary" : "outline"}
              size="sm"
              loading={locating}
              onClick={handleLocateMe}
            >
              <LocateFixed className="h-4 w-4" />
              {userCoords && radiusKm > 0
                ? `Raio ${radiusKm} km ativo`
                : "Perto de mim"}
            </Button>

            <div className="inline-flex rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] p-1">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer",
                  viewMode === "list"
                    ? "bg-[#5B1A7E] text-white"
                    : "text-[#5B1A7E]"
                )}
              >
                <List className="h-3.5 w-3.5" />
                Lista
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer",
                  viewMode === "map"
                    ? "bg-[#5B1A7E] text-white"
                    : "text-[#5B1A7E]"
                )}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Mapa
              </button>
            </div>
          </div>
        </div>

        {geoError && (
          <p className="text-xs font-bold text-[#E5484D]">{geoError}</p>
        )}

        {/* Categorias em pílulas */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
              selectedCategory === ""
                ? "bg-[#5B1A7E] text-white"
                : "bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E]/15"
            )}
          >
            Todas categorias
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                setSelectedCategory(
                  selectedCategory === cat.slug ? "" : cat.slug
                )
              }
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                selectedCategory === cat.slug
                  ? "bg-brand-orange-gradient text-white"
                  : "bg-[#FBF8FD] text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Filtros avançados */}
        <div className="flex flex-wrap items-center gap-3 border-t border-[#5B1A7E]/10 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5B1A7E]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF7A00]" />
            Filtros:
          </span>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Tipo de atendimento"
            className="h-9 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold text-[#3D0F57]"
          >
            <option value="all">Profissionais e Empresas</option>
            <option value="company">Apenas Empresas</option>
            <option value="professional">Apenas Profissionais</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            aria-label="Avaliação mínima"
            className="h-9 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold text-[#3D0F57]"
          >
            <option value={0}>Qualquer nota</option>
            <option value={4}>Nota 4.0+</option>
            <option value={4.5}>Nota 4.5+</option>
          </select>

          <input
            type="number"
            min={0}
            step={10}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Preço máx. (R$)"
            className="h-9 w-36 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold text-[#3D0F57]"
          />

          {userCoords && (
            <div className="flex items-center gap-2 rounded-full border border-[#5B1A7E]/20 bg-[#EFE6F7]/60 px-3 py-1.5 text-xs font-bold text-[#5B1A7E]">
              <span>
                Raio: {radiusKm === 0 ? "Sem limite" : `até ${radiusKm} km`}
              </span>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="w-20 accent-[#FF7A00]"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5B1A7E]/15 bg-[#FBF8FD] px-3 py-1.5 text-xs font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={onlyHome}
              onChange={(e) => setOnlyHome(e.target.checked)}
              className="accent-[#FF7A00]"
            />
            Em domicílio
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5B1A7E]/15 bg-[#FBF8FD] px-3 py-1.5 text-xs font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={onlyToday}
              onChange={(e) => setOnlyToday(e.target.checked)}
              className="accent-[#FF7A00]"
            />
            Disponível hoje
          </label>

          <button
            type="button"
            onClick={clearFilters}
            className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-[#6E6A78] hover:text-[#E5484D] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Limpar
          </button>
        </div>
      </div>

      {/* Contagem de resultados */}
      <p className="text-sm font-bold text-[#6E6A78]">
        {filtered.length}{" "}
        {filtered.length === 1
          ? "profissional ou empresa encontrado"
          : "profissionais e empresas encontrados"}
      </p>

      {/* Resultados: Mapa ou Lista */}
      {viewMode === "map" ? (
        <ServicesMap
          userCoords={userCoords}
          providers={filtered.map((p) => ({
            id: p.id,
            slug: p.slug,
            business_name: p.business_name,
            type: p.type,
            latitude: p.latitude,
            longitude: p.longitude,
            rating_avg: p.rating_avg,
            rating_count: p.rating_count,
            minPrice: p.minPrice,
            distanceKm: p.distanceKm,
            addressLabel:
              [p.address_neighborhood, p.address_city]
                .filter(Boolean)
                .join(", ") || "Brasil",
          }))}
        />
      ) : filtered.length === 0 ? (
        <div className="card-axpet p-10 text-center">
          <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
            Nenhum resultado com esses filtros
          </p>
          <p className="mt-1 text-sm text-[#6E6A78]">
            Tente ampliar o raio de busca ou limpar alguns filtros.
          </p>
          <div className="mt-4">
            <Button type="button" variant="outline" onClick={clearFilters}>
              Limpar todos os filtros
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((prov) => {
            const isAvailableToday = prov.availableDays.includes(todayDow);
            return (
              <div
                key={prov.id}
                className="card-axpet flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <div className="story-ring shrink-0 rounded-full p-0.5">
                      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                        {prov.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prov.logo_url}
                            alt={prov.business_name}
                            className="h-full w-full object-cover"
                          />
                        ) : prov.type === "company" ? (
                          <Building2 className="h-7 w-7 text-[#FF7A00]" />
                        ) : (
                          <Briefcase className="h-7 w-7 text-[#FF7A00]" />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                          {prov.type === "company" ? "Empresa" : "Profissional"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                          <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                          {Number(prov.rating_avg || 0).toFixed(1)} (
                          {prov.rating_count})
                        </span>
                      </div>

                      <Link
                        href={`/profissional/${prov.slug}`}
                        className="font-display mt-1 block truncate text-xl font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                      >
                        {prov.business_name}
                      </Link>

                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#6E6A78]">
                        <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                        {[prov.address_neighborhood, prov.address_city]
                          .filter(Boolean)
                          .join(", ") || "Brasil"}
                        {prov.distanceKm !== null && (
                          <span className="font-bold text-[#5B1A7E]">
                            • {prov.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {prov.description && (
                    <p className="mt-3 line-clamp-2 text-xs text-[#6E6A78]">
                      {prov.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {prov.categoryNames.map((name) => (
                      <span
                        key={name}
                        className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[11px] font-bold text-[#FF7A00]"
                      >
                        {name}
                      </span>
                    ))}
                    {prov.serves_at_home && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#22A861]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#22A861]">
                        <Home className="h-3 w-3" />
                        Domicílio
                      </span>
                    )}
                    {isAvailableToday && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                        <Clock className="h-3 w-3" />
                        Disponível hoje
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#5B1A7E]/10 pt-3">
                  <div>
                    {prov.minPrice !== null ? (
                      <>
                        <span className="block text-[10px] font-bold text-[#6E6A78] uppercase">
                          A partir de
                        </span>
                        <span className="font-display text-lg font-extrabold text-[#FF7A00]">
                          {formatCurrencyBRL(prov.minPrice)}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-[#6E6A78]">
                        Consulte serviços
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/profissional/${prov.slug}`}
                      className="inline-flex h-10 items-center justify-center rounded-full border border-[#5B1A7E]/25 px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
                    >
                      Ver página
                    </Link>
                    <Link
                      href={`/agendar/${prov.id}`}
                      className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.4)]"
                    >
                      <CalendarCheck className="h-3.5 w-3.5" />
                      Agendar
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
