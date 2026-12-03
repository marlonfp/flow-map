import L from 'leaflet'

declare module 'leaflet' {
  interface HeatLayer extends L.Layer {
    setLatLngs(latlngs: Array<[number, number, number]>): this
    addLatLng(latlng: [number, number, number]): this
    setOptions(options: HeatLayerOptions): this
    redraw(): this
  }

  interface HeatLayerOptions {
    radius?: number
    blur?: number
    maxZoom?: number
    minOpacity?: number
    gradient?: Record<number, string>
    max?: number
  }

  function heatLayer(latlngs: Array<[number, number, number]>, options?: HeatLayerOptions): HeatLayer
}

export {}