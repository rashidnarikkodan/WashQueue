import { useState, useEffect } from "react"
import { Sun, CloudSun, CloudRain, CloudLightning, Snowflake } from "lucide-react"
import { resolveUserCoordinates } from "@/shared/utils/geolocation"
interface WeatherState {
  temp: number
  code: number
  description: string
  alertTitle: string
  alertDetails: string
  isRain: boolean
}

export default function SidebarWidgetsSection() {
  const [weather, setWeather] = useState<WeatherState | null>(null)
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(true)
  const [locationError, setLocationError] = useState<string | null>(null)

  // Fetch Live Weather using the shared geolocation resolver (GPS -> coarse -> IP fallback)
  useEffect(() => {
    let ignore = false

    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,relative_humidity_2m,precipitation,wind_speed_10m`
        )
        if (!response.ok) {
          throw new Error(`Weather API responded with ${response.status}`)
        }
        const data = await response.json()
        if (ignore || !data.current) return

        const temp = Math.round(data.current.temperature_2m)
        const code = data.current.weather_code
        const precip = data.current.precipitation || 0

        let description = "Clear & Sunny"
        let alertTitle = "Prime Detailing Weather"
        let alertDetails =
          "Clear skies forecast for today. Ideal conditions for a full exterior wash and wax."
        let isRain = false

        if (code === 0) {
          description = "Clear Sky"
          alertTitle = "High Demand Alert"
          alertDetails =
            "Sunny and clear skies. Bay demand is expected to be highest during afternoon hours."
        } else if ([1, 2, 3].includes(code)) {
          description = "Partly Cloudy"
          alertTitle = "Optimal Wash Conditions"
          alertDetails =
            "Mild temperatures and low precipitation risk. Fast drying times across all bays."
        } else if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code) || precip > 0.5) {
          description = "Rain / Showers"
          alertTitle = "Rain Forecasted"
          alertDetails =
            "Moisture and rain expected today. Ceramic coat or interior detailing recommended."
          isRain = true
        } else if ([71, 73, 75, 85, 86].includes(code)) {
          description = "Snow / Frost"
          alertTitle = "Cold Weather Notice"
          alertDetails = "Road salt buildup risk. High-pressure underbody rinse recommended."
        } else if ([95, 96, 99].includes(code)) {
          description = "Thunderstorm"
          alertTitle = "Weather Alert"
          alertDetails = "Stormy weather detected. Check indoor enclosed bay availability."
          isRain = true
        } else if (data.current.wind_speed_10m > 25) {
          description = "Breezy / Windy"
          alertTitle = "Wind & Dust Alert"
          alertDetails = "Higher airborne dust detected. Foam pre-soak recommended."
        }

        setWeather({
          temp,
          code,
          description,
          alertTitle,
          alertDetails,
          isRain,
        })
      } catch (err) {
        console.error("Failed to load real weather", err)
        setWeather(null)
      } finally {
        if (!ignore) setIsWeatherLoading(false)
      }
    }

    const loadWeather = async () => {
      try {
        const { latitude, longitude } = await resolveUserCoordinates()
        if (ignore) return
        setLocationError(null)
        await fetchWeather(latitude, longitude)
      } catch (err) {
        if (ignore) return
        setLocationError(
          err instanceof Error
            ? err.message
            : "Allow location access to get localized weather insights and recommendations for your detailing."
        )
        setIsWeatherLoading(false)
      }
    }

    void loadWeather()

    return () => {
      ignore = true
    }
  }, [])

  const renderWeatherIcon = () => {
    if (!weather) return <Sun className="h-5 w-5 text-warning" />
    if (weather.isRain) return <CloudRain className="h-5 w-5 text-info stroke-[2.5]" />
    if ([95, 96, 99].includes(weather.code))
      return <CloudLightning className="h-5 w-5 text-primary stroke-[2.5]" />
    if ([71, 73, 75, 85, 86].includes(weather.code))
      return <Snowflake className="h-5 w-5 text-info stroke-[2.5]" />
    if ([1, 2, 3].includes(weather.code))
      return <CloudSun className="h-5 w-5 text-warning stroke-[2.5]" />
    return <Sun className="h-5 w-5 text-warning stroke-[2.5]" />
  }

  return (
    <div className="lg:col-span-4 space-y-6 animate-in slide-in-from-right duration-500 text-left">
      {/* Weather Insights Widget */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-warning/10 border border-warning/20">
              {renderWeatherIcon()}
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">Weather Insights</h4>
              <p className="text-xs text-muted-foreground font-medium">
                {weather?.description || "Weather Unavailable"}
              </p>
            </div>
          </div>
          <span className="text-2xl font-black text-foreground">
            {isWeatherLoading ? "--" : weather ? `${weather.temp}°C` : "--"}
          </span>
        </div>

        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-black text-primary uppercase tracking-wider">
            {weather?.alertTitle || "Location Needed"}
          </p>
          <p className="text-xs md:text-sm text-muted-foreground leading-relaxed font-medium">
            {weather?.alertDetails ||
              locationError ||
              "Allow location access to get localized weather insights and recommendations for your detailing."}
          </p>
        </div>
      </div>
    </div>
  )
}
