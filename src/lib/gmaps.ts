export const GMAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string
const KEY = GMAPS_KEY
let p: Promise<void> | null = null

export function loadGoogleMaps(): Promise<void> {
  if (typeof google !== 'undefined' && typeof google.maps !== 'undefined') return Promise.resolve()
  if (p) return p
  p = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&libraries=places`
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Google Maps failed to load'))
    document.head.appendChild(s)
  })
  return p
}
