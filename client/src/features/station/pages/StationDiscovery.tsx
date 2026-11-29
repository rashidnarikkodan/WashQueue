import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useUrlListingParams } from "@/shared/hooks/useUrlListingParams"
import {
  SlidersHorizontal,
  MapPin,
  RefreshCw,
  X,
  Map as MapIcon,
  LayoutGrid,
  Search,
  Crosshair,
  Loader2,
  Car,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import StationCard from "@/shared/components/cards/StationCard"
import { useStationStore } from "@/features/station/store/station.store"
import { useVehicleStore } from "@/features/vehicle/store/vehicle.store"
import { StationFilterModal } from "../components/station-discovery/StationFilterModal"
import StationDiscoveryMap from "../components/station-discovery/StationDiscoveryMap"
import LocationAutocomplete from "../components/station-discovery/LocationAutocomplete"
import { DEFAULT_FILTERS, type FilterOptions, type Station } from "@/features/station/types"
import { useDebounce } from "@/shared/hooks/useDebounce"
import Pagination from "@/shared/components/ui/Pagination"
import { useAuthStore } from "@/features/auth/store/auth.store"

const StationDiscovery = () => {
  const navigate = useNavigate()
  const { stations, pagination, isLoading, error, fetchStations } = useStationStore()
  const { vehicles, loadVehicles } = useVehicleStore()
  const user = useAuthStore()
  const vehicleSliderRef = useRef<HTMLDivElement>(null)

  const handleScrollVehicles = (direction: "left" | "right") => {
    if (vehicleSliderRef.current) {
      const scrollAmount = direction === "left" ? -180 : 180
      vehicleSliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" })
    }
  }

  useEffect(() => {
    if (user.isAuthenticated && vehicles.length === 0) {
      loadVehicles()
    }
  }, [user.isAuthenticated, vehicles.length, loadVehicles])

  const { getParam, getPageParam, getNumberParam, getLimitParam, updateParams, clearParams } =
    useUrlListingParams()

  const rawView = getParam("view", "grid")
  const viewMode: "grid" | "map" = rawView === "map" ? "map" : "grid"
  const searchQuery = getParam("search", "")
  const page = getPageParam("page", 1)
  const limit = getLimitParam(12)

  const filters: FilterOptions = useMemo(
    () => ({
      sortBy:
        (getParam("sort", DEFAULT_FILTERS.sortBy) as FilterOptions["sortBy"]) ||
        DEFAULT_FILTERS.sortBy,
      vehicleCategory: getParam("category", DEFAULT_FILTERS.vehicleCategory),
      vehicleClassId: getParam("classId", "") || undefined,
      selectedVehicleId: getParam("vehicleId", "") || undefined,
      minRating: getNumberParam("minRating", DEFAULT_FILTERS.minRating, 0, 5),
      maxDistanceKm: getNumberParam("maxDistance", DEFAULT_FILTERS.maxDistanceKm, 1, 100),
    }),
    [getParam, getNumberParam]
  )

  const [localSearch, setLocalSearch] = useState(searchQuery)
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery)
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery)
    setLocalSearch(searchQuery)
  }
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    null
  )
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  const selectedVehicleObj = useMemo(() => {
    if (!filters.selectedVehicleId) return null
    return vehicles.find((v) => v.id === filters.selectedVehicleId)
  }, [vehicles, filters.selectedVehicleId])

  const selectedVehicleName = selectedVehicleObj
    ? selectedVehicleObj.nickname || `${selectedVehicleObj.brand} ${selectedVehicleObj.model}`
    : undefined

  const debouncedSearch = useDebounce(localSearch, 400)

  useEffect(() => {
    if (debouncedSearch === localSearch && debouncedSearch !== searchQuery) {
      updateParams({ search: debouncedSearch }, { replace: true })
    }
  }, [debouncedSearch, localSearch, searchQuery, updateParams])

  const handleGetLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.")
      return
    }
    setIsLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = parseFloat(position.coords.latitude.toFixed(6))
        const lng = parseFloat(position.coords.longitude.toFixed(6))
        setUserLocation({ latitude: lat, longitude: lng })
        setIsLocating(false)
        updateParams({ page: null }, { resetPage: false })
      },
      (err) => {
        setIsLocating(false)
        if (err.code === 1) {
          setLocationError(
            "Location permission denied. Please allow location access for nearest station results."
          )
        } else {
          setLocationError("Could not retrieve your location. Try again.")
        }
      },
      { timeout: 5000, enableHighAccuracy: true }
    )
  }, [updateParams])

  const loadData = useCallback(async () => {
    await fetchStations({
      page,
      limit,
      search: searchQuery.trim() || undefined,
      latitude: userLocation?.latitude,
      longitude: userLocation?.longitude,
      maxDistanceKm: filters.maxDistanceKm,
      minRating: filters.minRating > 0 ? filters.minRating : undefined,
      vehicleCategory: filters.vehicleCategory !== "all" ? filters.vehicleCategory : undefined,
      vehicleClassId: filters.vehicleClassId,
      sortBy: filters.sortBy,
    })
  }, [fetchStations, page, limit, searchQuery, userLocation, filters])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleClearLocation = () => {
    setUserLocation(null)
    setLocationError(null)
    updateParams({ page: null }, { resetPage: false })
  }

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.sortBy !== DEFAULT_FILTERS.sortBy) count++
    if (filters.vehicleCategory !== DEFAULT_FILTERS.vehicleCategory) count++
    if (filters.vehicleClassId) count++
    if (filters.selectedVehicleId) count++
    if (filters.maxDistanceKm !== DEFAULT_FILTERS.maxDistanceKm) count++
    if (filters.minRating > 0) count++
    if (userLocation) count++
    return count
  }, [filters, userLocation])

  const handleResetFilters = () => {
    setLocalSearch("")
    setUserLocation(null)
    clearParams([
      "search",
      "sort",
      "category",
      "classId",
      "minRating",
      "maxDistance",
      "vehicleId",
      "page",
    ])
  }

  const getSortLabel = () => {
    switch (filters.sortBy) {
      case "RATING":
      case "rating":
        return "Highest Rated"
      case "WAIT_TIME":
      case "fastest":
        return "Fastest Service"
      case "PRICE_LOW_TO_HIGH":
        return "Price: Low to High"
      case "PRICE_HIGH_TO_LOW":
        return "Price: High to Low"
      case "DISTANCE":
      case "nearest":
        return "Nearest First"
      case "RECOMMENDED":
      default:
        return "Recommended"
    }
  }

  return (
    <div className="min-h-screen pt-3 sm:pt-8 pb-24 px-3 sm:px-12 lg:px-16 w-full max-w-full space-y-4 sm:space-y-8 relative">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 border-b border-border/60 pb-4 sm:pb-6 text-left">
        <div className="shrink-0 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground whitespace-nowrap">
            Find Wash Stations
          </h1>
          <p className="text-muted-foreground text-xs sm:text-base font-medium">
            {pagination ? `${pagination.total} stations found` : `${stations.length} results`}
            {selectedVehicleName ? ` • Rate for ${selectedVehicleName}` : ""}
            {userLocation ? " • Nearby your location" : ` • ${filters.maxDistanceKm}km radius`}
          </p>
        </div>

        {/* Mobile search + map view row */}
        <div className="flex sm:hidden items-center gap-2 w-full">
          <div className="flex-1 min-w-0">
            <LocationAutocomplete
              value={localSearch}
              onChange={setLocalSearch}
              onLocationSelect={(location) => {
                setUserLocation(location)
                setLocationError(null)
                updateParams({ page: null }, { resetPage: false })
              }}
              className="w-full"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateParams({ view: viewMode === "grid" ? "map" : null }, { resetPage: false })
            }
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold transition-all shadow-xs cursor-pointer select-none shrink-0"
            aria-label={viewMode === "grid" ? "Switch to Map View" : "Switch to Grid View"}
          >
            {viewMode === "grid" ? (
              <>
                <MapIcon className="w-4 h-4 text-primary" />
                <span>Map view</span>
              </>
            ) : (
              <>
                <LayoutGrid className="w-4 h-4 text-primary" />
                <span>Grid view</span>
              </>
            )}
          </button>
        </div>

        {/* Desktop search and filters controls */}
        <div className="hidden sm:flex flex-wrap items-center gap-3 justify-start lg:justify-end">
          <LocationAutocomplete
            value={localSearch}
            onChange={setLocalSearch}
            onLocationSelect={(location) => {
              setUserLocation(location)
              setLocationError(null)
              updateParams({ page: null }, { resetPage: false })
            }}
            className="sm:w-[280px] lg:w-[320px]"
          />

          <button
            onClick={userLocation ? handleClearLocation : handleGetLocation}
            disabled={isLocating}
            title={userLocation ? "Clear location filter" : "Find stations near me"}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer select-none shrink-0 ${
              userLocation
                ? "bg-primary/10 border-primary text-primary shadow-sm"
                : "bg-card border-border hover:bg-muted text-foreground"
            }`}
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            ) : userLocation ? (
              <>
                <MapPin className="w-4 h-4 text-primary" />
                <span>Near Me (Active)</span>
                <X className="w-3.5 h-3.5 ml-1 opacity-70 hover:opacity-100" />
              </>
            ) : (
              <>
                <Crosshair className="w-4 h-4 text-primary" />
                <span>Use My Location</span>
              </>
            )}
          </button>
          <button
            onClick={() => setIsFilterModalOpen(true)}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer select-none shrink-0 ${
              activeFilterCount > 0
                ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                : "bg-card border-border hover:bg-muted text-foreground"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-primary-foreground text-primary font-black text-[11px] flex items-center justify-center ml-0.5">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            onClick={() =>
              updateParams({ view: viewMode === "grid" ? "map" : null }, { resetPage: false })
            }
            className="flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full border border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md cursor-pointer select-none shrink-0"
          >
            {viewMode === "grid" ? (
              <>
                <MapIcon className="w-4.5 h-4.5 text-primary" />
                <span>Map view</span>
              </>
            ) : (
              <>
                <LayoutGrid className="w-4.5 h-4.5 text-primary" />
                <span>Grid view</span>
              </>
            )}
          </button>
        </div>
      </div>

      {user.isAuthenticated && vehicles.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-xs w-full min-w-0">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 w-full sm:w-auto shrink-0">
            <span className="text-muted-foreground font-bold text-xs shrink-0 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              My Vehicles:
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleScrollVehicles("left")}
                className="flex items-center justify-center h-6 w-6 rounded-full bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shadow-xs active:scale-95"
                aria-label="Scroll vehicles left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleScrollVehicles("right")}
                className="flex items-center justify-center h-6 w-6 rounded-full bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shadow-xs active:scale-95"
                aria-label="Scroll vehicles right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={vehicleSliderRef}
            className="flex items-center gap-2 overflow-x-auto min-w-0 flex-1 w-full scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-0.5"
          >
            <button
              onClick={() =>
                updateParams({
                  vehicleId: null,
                  classId: null,
                })
              }
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                !filters.selectedVehicleId
                  ? "bg-primary/10 border-primary text-primary shadow-xs"
                  : "bg-card border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              All Vehicles
            </button>
            {vehicles.map((v) => {
              const isSelected = filters.selectedVehicleId === v.id
              return (
                <button
                  key={v.id}
                  onClick={() =>
                    updateParams({
                      vehicleId: isSelected ? null : v.id,
                      classId: isSelected ? null : v.classId,
                      category: isSelected ? null : v.categoryId,
                    })
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20 scale-[1.02]"
                      : "bg-card border-border text-foreground hover:bg-muted"
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  <span>{v.nickname || `${v.brand} ${v.model}`}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {locationError && (
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs sm:text-sm">
          <span>{locationError}</span>
          <button
            onClick={() => setLocationError(null)}
            className="text-xs font-bold underline hover:opacity-80 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {(filters.sortBy === "nearest" || filters.sortBy === "DISTANCE") &&
        !userLocation &&
        !locationError && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                Nearest sorting requires your location. Enable location to calculate accurate
                station distance.
              </span>
            </div>
            <button
              onClick={handleGetLocation}
              disabled={isLocating}
              className="px-4 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer transition-all disabled:opacity-50"
            >
              {isLocating ? "Locating…" : "Enable Location"}
            </button>
          </div>
        )}

      {error && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <span>{error}</span>
          <button
            onClick={loadData}
            className="flex items-center gap-1 text-xs font-bold underline hover:opacity-80 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="h-64 sm:h-96 rounded-2xl sm:rounded-3xl bg-muted/40 animate-pulse border border-border"
            />
          ))}
        </div>
      ) : stations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 px-4 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Search className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              No stations found
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
              We couldn't find any wash stations matching your vehicle or filters. Try selecting a
              different vehicle or clearing active filters.
            </p>
          </div>
          <button
            onClick={handleResetFilters}
            className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all cursor-pointer shadow-md"
          >
            Reset Filters & Search
          </button>
        </div>
      ) : viewMode === "map" ? (
        <StationDiscoveryMap
          stations={stations}
          userLocation={userLocation}
          onStationSelect={(id) => navigate(`/stations/${id}`)}
        />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-6">
          {stations.map((station: Station) => (
            <StationCard
              key={station.id}
              id={station.id}
              name={station.name}
              image={
                station.images?.find((img: { isPrimary: boolean; url: string }) => img.isPrimary)
                  ?.url ||
                station.images?.[0]?.url ||
                "https://placehold.co/400x200/1a2240/60a5fa?text=Wash+Station"
              }
              address={`${station.address?.street || ""}, ${station.address?.city || ""}`}
              status={station.status}
              rating={station.rating || 0.0}
              reviewCount={station.reviewCount || 0}
              queueCount={station.queueDepth ?? 0}
              baysCount={station.slotConfig?.bays || 0}
              services={station.amenities || ["Basic Wash", "Full Wash", "Interior Clean"]}
              categories={["Car", "Bike", "SUV"]}
              distanceKm={station.distanceKm}
              startingPrice={station.startingPrice}
              halfWashPrice={station.halfWashPrice}
              fullWashPrice={station.fullWashPrice}
              selectedVehicleName={selectedVehicleName}
              primaryActionLabel="View Details"
              isFavorite={station.isFavorite}
              showFavoriteButton={user.isAuthenticated}
              onClick={() => navigate(`/stations/${station.id}`)}
            />
          ))}
        </div>
      )}

      {pagination && (
        <div className="pt-6 border-t border-border/60">
          <Pagination
            meta={pagination}
            onPageChange={(p) => updateParams({ page: p }, { resetPage: false })}
          />
        </div>
      )}

      <div className="fixed bottom-3.5 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-auto max-w-[92vw]">
        <div
          onClick={() => setIsFilterModalOpen(true)}
          className="flex items-center justify-center gap-2.5 sm:gap-4 px-4 sm:px-6 py-2 sm:py-3.5 rounded-full bg-card/95 hover:bg-card border border-border hover:border-primary/50 text-foreground shadow-2xl backdrop-blur-md cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 select-none group whitespace-nowrap"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-primary group-hover:rotate-12 transition-transform shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-foreground">Filter & Sort</span>
            {activeFilterCount > 0 && (
              <span className="bg-primary text-primary-foreground text-[10px] sm:text-[11px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                {activeFilterCount}
              </span>
            )}
          </div>

          <div className="h-3.5 sm:h-4 w-px bg-border" />

          <span className="text-[11px] sm:text-xs text-muted-foreground font-medium group-hover:text-foreground transition-colors truncate max-w-[140px] sm:max-w-none">
            {getSortLabel()}
          </span>
        </div>
      </div>

      <StationFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        currentFilters={filters}
        onApplyFilters={(newFilters) => {
          updateParams({
            sort: newFilters.sortBy === DEFAULT_FILTERS.sortBy ? null : newFilters.sortBy,
            category:
              newFilters.vehicleCategory === DEFAULT_FILTERS.vehicleCategory
                ? null
                : newFilters.vehicleCategory,
            classId: newFilters.vehicleClassId ?? null,
            vehicleId: newFilters.selectedVehicleId ?? null,
            minRating: newFilters.minRating > 0 ? newFilters.minRating : null,
            maxDistance:
              newFilters.maxDistanceKm !== DEFAULT_FILTERS.maxDistanceKm
                ? newFilters.maxDistanceKm
                : null,
          })
          if (newFilters.sortBy === "nearest" && !userLocation) {
            handleGetLocation()
          }
        }}
        onResetFilters={handleResetFilters}
      />
    </div>
  )
}

export default StationDiscovery
