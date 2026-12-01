export interface UserCoordinates {
  latitude: number
  longitude: number
}

export class GeolocationResolveError extends Error {
  readonly code:
    "UNSUPPORTED" | "INSECURE_CONTEXT" | "PERMISSION_DENIED" | "TIMEOUT" | "UNAVAILABLE"

  constructor(
    code: "UNSUPPORTED" | "INSECURE_CONTEXT" | "PERMISSION_DENIED" | "TIMEOUT" | "UNAVAILABLE",
    message: string
  ) {
    super(message)
    this.code = code
  }
}

async function fetchIpFallbackCoordinates(): Promise<UserCoordinates | null> {
  try {
    const res = await fetch("https://ipwho.is/", {
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) return null

    const data = (await res.json()) as {
      success?: boolean
      latitude?: number
      longitude?: number
    }

    if (
      data.success !== false &&
      typeof data.latitude === "number" &&
      typeof data.longitude === "number"
    ) {
      return {
        latitude: parseFloat(data.latitude.toFixed(6)),
        longitude: parseFloat(data.longitude.toFixed(6)),
      }
    }
  } catch {
    return null
  }
  return null
}

function getCurrentPositionPromise(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}

/**
 * Resolves the user's current coordinates using high-accuracy GPS, coarse geolocation,
 * and an IP-based fallback when browser geolocation is unavailable.
 */
export async function resolveUserCoordinates(): Promise<UserCoordinates> {
  if (!navigator.geolocation) {
    throw new GeolocationResolveError(
      "UNSUPPORTED",
      "Geolocation is not supported by your browser."
    )
  }

  if (!window.isSecureContext) {
    throw new GeolocationResolveError(
      "INSECURE_CONTEXT",
      "Location access requires HTTPS or localhost."
    )
  }

  try {
    const pos = await getCurrentPositionPromise({
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 60000,
    })
    return {
      latitude: parseFloat(pos.coords.latitude.toFixed(6)),
      longitude: parseFloat(pos.coords.longitude.toFixed(6)),
    }
  } catch (err) {
    const geoErr = err as GeolocationPositionError
    if (geoErr.code === 1) {
      throw new GeolocationResolveError(
        "PERMISSION_DENIED",
        "Location permission denied. Please allow location access for nearest station results."
      )
    }

    try {
      const coarsePos = await getCurrentPositionPromise({
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      })
      return {
        latitude: parseFloat(coarsePos.coords.latitude.toFixed(6)),
        longitude: parseFloat(coarsePos.coords.longitude.toFixed(6)),
      }
    } catch (fallbackErr) {
      const fbErr = fallbackErr as GeolocationPositionError
      if (fbErr.code === 1) {
        throw new GeolocationResolveError(
          "PERMISSION_DENIED",
          "Location permission denied. Please allow location access for nearest station results."
        )
      }

      const ipCoords = await fetchIpFallbackCoordinates()
      if (ipCoords) {
        return ipCoords
      }

      if (fbErr.code === 3) {
        throw new GeolocationResolveError(
          "TIMEOUT",
          "Location request timed out. Try searching your area manually."
        )
      }

      throw new GeolocationResolveError(
        "UNAVAILABLE",
        "Location is currently unavailable. Try searching your area manually."
      )
    }
  }
}
