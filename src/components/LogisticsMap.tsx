/**
 * ARQUITETURA DO MAPA (LogisticsMap.tsx):
 * - NUNCA usar CARTO (`basemaps.cartocdn.com`) pois exige API Key / exibe marca d'água.
 * - Usar exclusivamente os mapas gratuitos da Esri (sem API key e sem subdomains):
 *   - Dark: https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}
 *   - Light: https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}
 *   - L.tileLayer(tileUrl, { maxZoom: 16, attribution: 'Esri' }).addTo(map)
 */
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { Layers, Moon, Sun, Maximize2, Minimize2, MapPin, ChevronDown, Download, Camera } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Set window.L before importing leaflet.heat for bundler compatibility
;(window as any).L = L
import 'leaflet.heat'

export interface MapNode {
  id: string | number
  name: string
  lat: number | string
  lon: number | string
  weightTon?: number | string
  type?: string
  icon?: string
  color?: string
  uf?: string
  state?: string
  [key: string]: any
}

export interface MapRoute {
  id: string | number
  originLat: number | string
  originLon: number | string
  destLat: number | string
  destLon: number | string
  weightTon?: number | string
  color?: string
  flowName?: string
  categoryName?: string
  originNodeType?: string
  destinationNodeType?: string
  originName?: string
  destinationName?: string
  originCity?: string
  destinationCity?: string
  originUf?: string
  destinationUf?: string
  originId?: string | number
  destinationId?: string | number
  [key: string]: any
}

export interface MapLabels {
  layerControls: string
  filterFlow: string
  filterCategory: string
  filterUf: string
  selectAll: string
  selectNone: string
  selectAllUfs: string
  deselectAllUfs: string
  noResults: string
  searchPlaceholder: string
  heatmapLegend: string
  routesLegend: string
  nodesLegend: string
  weightTooltip: string
  heatDensity: string
  copySnapshot: string
  heatmap: string
  routes: string
  nodes: string
  mapStyle: string
  nodeNames: string
  weightLabel: string
  waitingData: string
}

export interface OptMapProps {
  nodes?: MapNode[]
  routes?: MapRoute[]
  flows?: string[]
  categories?: string[]
  lastFlowName?: string
  baseLayer?: 'dark' | 'light'
  height?: string
  className?: string
  isMaximized?: boolean
  onToggleMaximize?: () => void
  onNodeClick?: (node: MapNode) => void
  renderNodeTooltip?: (node: MapNode) => string
  renderRouteTooltip?: (route: MapRoute) => string
  enableViewportCulling?: boolean
  viewportCullingThreshold?: number  // default 2000
  // UF filter
  ufs?: string[]
  onUfsChange?: (ufs: string[]) => void
  // Show node names in tooltips
  showNodeNames?: boolean
  // Minimum weight filter (tons)
  minWeight?: number
  // Minimum node weight to display
  minNodeWeight?: number
  // Snapshot callback
  onSnapshotCopy?: () => Promise<void>
  // External wrapper ref for snapshot
  wrapperRef?: React.Ref<HTMLDivElement>
  // Custom labels for i18n
  labels?: Partial<MapLabels>
  // Custom icons
  customIcons?: Record<string, (color: string) => string>
}

// Type for icon names from ICON_SVGS
export type NodeIconName = keyof typeof ICON_SVGS

const DEFAULT_LABELS: MapLabels = {
  layerControls: 'Layers & Filters',
  filterFlow: 'Logistics Flows',
  filterCategory: 'Product Categories',
  filterUf: 'Filter by State',
  selectAll: 'Select All',
  selectNone: 'Select None',
  selectAllUfs: 'Select All States',
  deselectAllUfs: 'Deselect All States',
  noResults: 'No results available',
  searchPlaceholder: 'Search...',
  heatmapLegend: 'Weight Heatmap',
  routesLegend: 'Flow Routes',
  nodesLegend: 'Logistics Nodes',
  weightTooltip: 'Total moved',
  heatDensity: 'Volume / Heat (t)',
  copySnapshot: 'Copy Snapshot',
  heatmap: 'Heatmap',
  routes: 'Routes',
  nodes: 'Nodes',
  mapStyle: 'Map Style',
  nodeNames: 'Node Names',
  weightLabel: 'Route Weight',
  waitingData: 'Base map active (Waiting for data import in baseline)',
}

// FilterDropdown Component for dropdown with checkboxes
interface FilterDropdownProps<T extends string> {
  label: string
  items: T[]
  selectedItems: Set<T>
  open: boolean
  onToggle: () => void
  onSelectAll: () => void
  onSelectNone: () => void
  onItemChange: (item: T, checked: boolean) => void
  searchValue: string
  onSearchChange: (value: string) => void
  selectAllLabel: string
  selectNoneLabel: string
  emptyLabel: string
  itemCount: number
  selectedCount: number
  children: (props: { item: T; isSelected: boolean; onChange: (checked: boolean) => void }) => React.ReactNode
  onClose?: () => void
}

function FilterDropdown<T extends string>({
  label,
  items,
  selectedItems,
  open,
  onToggle,
  onSelectAll,
  onSelectNone,
  onItemChange,
  searchValue,
  onSearchChange,
  selectAllLabel,
  selectNoneLabel,
  emptyLabel,
  itemCount,
  selectedCount,
  children,
  onClose,
}: FilterDropdownProps<T>) {
  const dropdownRef = useRef<HTMLDivElement>(null)

  const filteredItems = useMemo(() => {
    if (!searchValue.trim()) return items
    const search = searchValue.toLowerCase().trim()
    return items.filter(item => item.toLowerCase().includes(search))
  }, [items, searchValue])

  // Close dropdown on click outside
  useEffect(() => {
    if (!open) return
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose?.()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, onClose])

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={onToggle}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
          open
            ? 'bg-slate-800 border-violet-500/50 text-slate-100 shadow-lg'
            : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800/50'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
      >
        <span className="font-medium text-[11px] flex items-center gap-1.5">
          {label}
          <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded-full bg-violet-500/20 text-violet-400 border border-violet-500/30">
            {selectedCount}/{itemCount}
          </span>
        </span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 flex-shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 z-[500] bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl overflow-hidden min-w-[200px] max-w-[280px]">
          {/* Search input */}
          <div className="p-2 border-b border-slate-700">
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={DEFAULT_LABELS.searchPlaceholder}
              className="w-full px-2.5 py-1.5 text-[11px] bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-transparent"
              aria-label={DEFAULT_LABELS.searchPlaceholder}
              autoFocus
            />
          </div>

          {/* Select All / None buttons */}
          <div className="px-2 py-1.5 border-b border-slate-700 flex gap-2">
            <button
              type="button"
              onClick={onSelectAll}
              className="flex-1 px-2 py-1 text-[10px] font-medium text-violet-400 hover:bg-violet-500/10 rounded transition-colors"
            >
              {selectAllLabel}
            </button>
            <button
              type="button"
              onClick={onSelectNone}
              className="flex-1 px-2 py-1 text-[10px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-100 rounded transition-colors"
            >
              {selectNoneLabel}
            </button>
          </div>

          {/* Items list */}
          <div className="max-h-48 overflow-y-auto p-1.5">
            {filteredItems.length === 0 ? (
              <div className="px-2 py-3 text-center text-[10px] text-slate-400 italic">
                {emptyLabel}
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItems.has(item)
                return (
                  <div key={item}>
                    {children({
                      item,
                      isSelected,
                      onChange: (checked: boolean) => onItemChange(item, checked),
                    })}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const parseCoord = (val: any): number => {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return 0
    let n = val
    while (Math.abs(n) > 180) n = n / 10
    return n
  }
  let str = String(val).trim()
  if (!str) return 0
  if (str.includes(',') && str.includes('.')) {
    str = str.replace(/\./g, '').replace(',', '.')
  } else if (str.includes(',')) {
    str = str.replace(',', '.')
  }
  str = str.replace(/[^\d.+-]/g, '')
  let num = Number(str)
  if (!Number.isFinite(num)) return 0
  while (Math.abs(num) > 180) {
    num = num / 10
  }
  return num
}

const BRAZIL_UFS = new Set([
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
])

const normalizeLatLon = (rawLat: any, rawLon: any, uf?: string): { lat: number; lon: number } => {
  let lat = parseCoord(rawLat)
  let lon = parseCoord(rawLon)
  if (lat === 0 && lon === 0) return { lat: 0, lon: 0 }

  const cleanUf = (uf || '').trim().toUpperCase()
  const isBrazil = BRAZIL_UFS.has(cleanUf)

  // 1. Detecta lat/lon invertidos (ex: lat = -46.63, lon = -23.55)
  if (Math.abs(lat) > 90 && Math.abs(lon) <= 90) {
    ;[lat, lon] = [lon, lat]
  } else if (isBrazil && lat < -34 && lon >= -34 && lon <= 6) {
    ;[lat, lon] = [lon, lat]
  }

  // 2. Para UFs do Brasil, corrige sinais positivos invertidos (ex: 23.55, 46.63 -> -23.55, -46.63)
  if (isBrazil) {
    if (lon > 0 && lon >= 34 && lon <= 75) {
      lon = -lon
    }
    const northernUfs = new Set(['RR', 'AP', 'AM', 'PA'])
    if (!northernUfs.has(cleanUf) && lat > 0 && lat <= 34) {
      lat = -lat
    }
  }

  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return { lat: 0, lon: 0 }
  }
  return { lat, lon }
}

const ICON_SVGS: Record<string, (color: string) => string> = {
  Factory: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1"/><path d="M12 18h1"/><path d="M7 18h1"/></svg>`,
  Store: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/></svg>`,
  Building2: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`,
  Users: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  Truck: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14v10Z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>`,
  Warehouse: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-4.8a2 2 0 0 1 2.08 0l8 4.8A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/></svg>`,
  Package: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>`,
  Ship: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.5.8 4.8 2.62 6"/></svg>`,
  Plane: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.5 1c-.2.5 0 1.1.5 1.3l5.5 2.5-3 3.5-2.5-.5c-.5-.1-1 .2-1.1.7l-.2.8c-.1.5.2 1 .7 1.1l3 .8 2.5 2.5c.4.4 1 .6 1.5.4l1-.5 2.5 5.5c.2.5.8.7 1.3.5l1-.5c.4-.2.6-.7.5-1.2Z"/></svg>`,
  Home: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  Building: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/></svg>`,
  ShoppingBag: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  Stethoscope: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 0 1 5 2h4a1 1 0 0 1 1 1v7a2 2 0 0 1-4 0V3"/></svg>`,
  Briefcase: (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
}

export const OptMap: React.FC<OptMapProps> = ({
  nodes = [],
  routes = [],
  flows: explicitFlows = [],
  categories: explicitCategories = [],
  lastFlowName,
  baseLayer: initialBaseLayer = 'dark',
  height = '550px',
  className = '',
  isMaximized = false,
  onToggleMaximize,
  onNodeClick,
  renderNodeTooltip,
  renderRouteTooltip,
  enableViewportCulling = false,
  viewportCullingThreshold = 2000,
  ufs = [],
  onUfsChange,
  onSnapshotCopy,
  wrapperRef: externalWrapperRef,
  showNodeNames: initialShowNodeNames = false,
  minWeight: initialMinWeight,
  minNodeWeight = 0,
  labels: customLabels = {},
  customIcons = {},
}) => {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...customLabels }), [customLabels])
  const mapRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const combinedWrapperRef = externalWrapperRef ?? wrapperRef
  const mapInstanceRef = useRef<any>(null)
  const tileLayerRef = useRef<any>(null)
  const refLayerRef = useRef<any>(null)
  const heatLayerRef = useRef<any>(null)
  const nodesLayerRef = useRef<any>(null)
  const routesLayerRef = useRef<any>(null)

  const [currentBaseLayer, setCurrentBaseLayer] = useState<'dark' | 'light'>(initialBaseLayer)
  const [showHeatmap, setShowHeatmap] = useState(true)
  const [showRoutes, setShowRoutes] = useState(true)
  const [showNodes, setShowNodes] = useState(true)
  const [heatLoaded, setHeatLoaded] = useState(true) // leaflet.heat is now imported directly

  // Internal state for showNodeNames, synced with initialShowNodeNames prop
  const [showNodeNames, setShowNodeNames] = useState<boolean>(initialShowNodeNames)
  useEffect(() => {
    setShowNodeNames(initialShowNodeNames)
  }, [initialShowNodeNames])

  // UF Filter state - sempre sincroniza com todos os UFs disponíveis
  const [selectedUfs, setSelectedUfs] = useState<Set<string>>(() => new Set(ufs))

  // Estados de filtro de Múltipla Escolha para Fluxo e Categoria - sempre todos selecionados por padrão
  const [selectedFlows, setSelectedFlows] = useState<Set<string>>(() => new Set())
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(() => new Set())
  const [isExpanded, setIsExpanded] = useState<boolean>(true)

  // Flags de controle para evitar bloqueio enquanto filtros ainda estão carregando
  const [hasInitializedFlows, setHasInitializedFlows] = useState(false)
  const [hasInitializedCategories, setHasInitializedCategories] = useState(false)
  const [hasInitializedUfs, setHasInitializedUfs] = useState(false)

  // Callback to notify parent of UF changes
  const handleUfsChange = (newUfs: Set<string>) => {
    setSelectedUfs(newUfs)
    if (onUfsChange) {
      onUfsChange(Array.from(newUfs))
    }
  }

  // Sincroniza UFs selecionados com a prop ufs (sempre todos por padrão)
  useEffect(() => {
    if (ufs.length > 0) {
      setSelectedUfs(new Set(ufs))
      if (!hasInitializedUfs) {
        setHasInitializedUfs(true)
      }
    }
  }, [ufs])

  // Cálculo de limites de peso para o scroller de filtro
  const { absMinWeight, absMaxWeight } = useMemo(() => {
    let min = 0
    let max = 1000
    if (nodes.length > 0 || routes.length > 0) {
      min = Infinity
      max = -Infinity
      routes.forEach((r: any) => {
        const w = Number(r.weightTon || r.volume || r.weight || 0)
        if (w < min) min = w
        if (w > max) max = w
      })
      if (min === Infinity) min = 0
      if (max === -Infinity || max <= min) max = min + 100
    }
    return { absMinWeight: Math.floor(min), absMaxWeight: Math.ceil(max) }
  }, [routes, nodes])

  const uniqueFlows = useMemo(() => {
    const map = new Map<string, string>()
    routes.forEach(r => {
      const name = r.flowName || 'General'
      const color = r.color || '#3B82F6'
      if (!map.has(name)) map.set(name, color)
    })
    return Array.from(map.entries()).map(([name, color]) => ({ name, color }))
  }, [routes])

  const [minWeight, setMinWeight] = useState<number>(0)
  const excludedNodeIds = useMemo(() => {
    if (!lastFlowName) return new Set<string | number>()
    const target = String(lastFlowName).trim().toLowerCase()
    const ids = new Set<string | number>()
    routes.forEach(r => {
      const rFlow = String(r.flowName || '').trim().toLowerCase()
      if (rFlow === target) {
        if (r.destinationId) {
          ids.add(r.destinationId)
          ids.add(String(r.destinationId))
        }
        if (r.destination_id) {
          ids.add(r.destination_id)
          ids.add(String(r.destination_id))
        }
      }
    })
    return ids
  }, [routes, lastFlowName])
  const [maxRouteWeight, setMaxRouteWeight] = useState<number>(() => {
    // Lazy initialization: compute max weight from routes prop if available
    if (routes.length > 0) {
      let max = 0
      routes.forEach((r) => {
        const w = Number(r.weightTon || r.volume || r.weight || 0)
        if (w > max) max = w
      })
      return max > 0 ? max : 10000
    }
    return 10000
  })
  const [hasInitializedWeights, setHasInitializedWeights] = useState(false)

  // Estados debounced para sliders de peso (100ms)
  const [debouncedMinWeight, setDebouncedMinWeight] = useState<number>(() => {
    // Lazy initialization: compute min weight from routes prop if available
    if (routes.length > 0) {
      let min = Infinity
      routes.forEach((r) => {
        const w = Number(r.weightTon || r.volume || r.weight || 0)
        if (w < min) min = w
      })
      return min === Infinity ? 0 : min
    }
    return 0
  })
  const [debouncedMaxRouteWeight, setDebouncedMaxRouteWeight] = useState<number>(() => {
    // Lazy initialization: compute max weight from routes prop if available
    if (routes.length > 0) {
      let max = 0
      routes.forEach((r) => {
        const w = Number(r.weightTon || r.volume || r.weight || 0)
        if (w > max) max = w
      })
      return max > 0 ? max : 10000
    }
    return 10000
  })

  // Dropdown filter states
  const [openDropdown, setOpenDropdown] = useState<'flows' | 'categories' | 'ufs' | null>(null)
  const [flowSearch, setFlowSearch] = useState('')
  const [categorySearch, setCategorySearch] = useState('')
  const [ufSearch, setUfSearch] = useState('')

  // Estado para viewport culling
  const [mapBounds, setMapBounds] = useState<[[number, number], [number, number]] | null>(null)

  useEffect(() => {
    if ((routes.length > 0 || nodes.length > 0) && !hasInitializedWeights) {
      setMinWeight(absMinWeight)
      setMaxRouteWeight(absMaxWeight)
      setHasInitializedWeights(true)
    }
  }, [absMinWeight, absMaxWeight, hasInitializedWeights, routes.length, nodes.length])

  // Use initialMinWeight prop from Dashboard if provided (dynamic per-user minimum)
  // If provided, use it; otherwise, use the computed absMinWeight from backend data
  useEffect(() => {
    if (initialMinWeight !== undefined && initialMinWeight !== null) {
      setMinWeight(initialMinWeight)
      // The debouncedMinWeight will pick this up via the existing debounce effect
    }
  }, [initialMinWeight])

  // Debounce para sliders de peso (100ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedMinWeight(minWeight)
    }, 100)
    return () => clearTimeout(t)
  }, [minWeight])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedMaxRouteWeight(maxRouteWeight)
    }, 100)
    return () => clearTimeout(t)
  }, [maxRouteWeight])

  const controlsRef = useRef<HTMLDivElement>(null)

  const callbacksRef = useRef({ onNodeClick, renderNodeTooltip, renderRouteTooltip })
  useEffect(() => {
    callbacksRef.current = { onNodeClick, renderNodeTooltip, renderRouteTooltip }
  })

  // Cache de ícones em badge circular - definido antes dos useEffects que o usam
  const iconCacheRef = useRef<Map<string, any>>(new Map())
  const getCustomIcon = useCallback((iconName?: string, color?: string) => {
    const key = `${iconName || 'Factory'}-${color || '#8B5CF6'}`
    if (iconCacheRef.current.has(key)) {
      return iconCacheRef.current.get(key)
    }
    const nodeColor = color || '#8B5CF6'
    // Use custom icons from props if available, fallback to built-in ICON_SVGS
    const iconSource = customIcons && customIcons[iconName || 'Factory'] ? customIcons : ICON_SVGS
    const svgGenerator = iconSource[iconName || 'Factory'] || ICON_SVGS['Factory']
    const svgHtml = svgGenerator(nodeColor)

    const divIcon = L.divIcon({
      className: 'custom-node-circle-badge',
      html: `
        <div style="
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background-color: rgba(15, 23, 42, 0.92);
          border: 1px solid ${nodeColor};
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
          cursor: pointer;
        ">
          ${svgHtml}
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      pane: 'nodesPane',
    })
    iconCacheRef.current.set(key, divIcon)
    return divIcon
  }, [customIcons])

  // Helper to parse weight values (not coordinates)
  const parseWeight = (val: any): number => {
    if (val === null || val === undefined || val === '') return 0
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : 0
    }
    let str = String(val).trim()
    if (!str) return 0
    if (str.includes(',') && str.includes('.')) {
      str = str.replace(/\./g, '').replace(',', '.')
    } else if (str.includes(',')) {
      str = str.replace(',', '.')
    }
    str = str.replace(/[^\d.+-]/g, '')
    const num = Number(str)
    return Number.isFinite(num) ? num : 0
  }

  // 1. Normalização dos dados (Sem filtro arbitrário de peso)
  const normalizedNodes = useMemo(() => {
    const mapped = nodes
      .map((n) => {
        const { lat, lon } = normalizeLatLon(
          n.lat ?? n.latitude ?? (n as any).o_lat,
          n.lon ?? n.longitude ?? n.lng ?? (n as any).o_lon,
          n.uf ?? n.state
        )
        const weight = parseWeight(n.weightTon ?? (n as any).volume ?? (n as any).weight ?? 0)
        return {
          ...n,
          lat,
          lon,
          weightTon: weight,
        }
      })
      .filter((n) => !isNaN(n.lat) && !isNaN(n.lon) && (n.lat !== 0 || n.lon !== 0))
    return mapped
  }, [nodes])

  const normalizedRoutes = useMemo(() => {
    const mapped = routes
      .map((r) => {
        const originId = r.originId ?? (r as any).origin_id ?? (r as any).o_id ?? (r as any).from_id ?? (r as any).source_id
        const destinationId = r.destinationId ?? (r as any).destination_id ?? (r as any).d_id ?? (r as any).to_id
        const { lat: oLat, lon: oLon } = normalizeLatLon(
          r.originLat ?? (r as any).origin_lat ?? (r as any).o_lat ?? (r as any).from_lat ?? (r as any).source_lat ?? (r as any).origin?.lat ?? (r as any).origin?.latitude,
          r.originLon ?? (r as any).origin_lon ?? (r as any).origin_lng ?? (r as any).o_lon ?? (r as any).from_lon ?? (r as any).source_lon ?? (r as any).origin?.lon ?? (r as any).origin?.longitude ?? (r as any).origin?.lng,
          r.originUf ?? (r as any).origin_uf ?? (r as any).o_uf ?? ''
        )
        const { lat: dLat, lon: dLon } = normalizeLatLon(
          r.destLat ?? (r as any).dest_lat ?? (r as any).d_lat ?? (r as any).to_lat ?? (r as any).destination_lat ?? (r as any).destination?.lat ?? (r as any).destination?.latitude,
          r.destLon ?? (r as any).dest_lon ?? (r as any).dest_lng ?? (r as any).d_lon ?? (r as any).to_lon ?? (r as any).destination_lon ?? (r as any).destination?.lon ?? (r as any).destination?.longitude ?? (r as any).destination?.lng,
          r.destinationUf ?? (r as any).destination_uf ?? (r as any).d_uf ?? ''
        )
        const weight = parseWeight(r.weightTon ?? (r as any).volume ?? (r as any).weight ?? 0)
        const flowName = r.flowName ?? (r as any).flow_name ?? (r as any).flow ?? 'General'
        const categoryName = r.categoryName ?? (r as any).category_name ?? (r as any).category ?? (r as any).product_category ?? 'No Category'
        const originName = r.originName ?? (r as any).origin_name ?? ''
        const destinationName = r.destinationName ?? (r as any).destination_name ?? ''
        const originCity = r.originCity ?? (r as any).origin_city ?? ''
        const destinationCity = r.destinationCity ?? (r as any).destination_city ?? ''
        const originUf = r.originUf ?? (r as any).origin_uf ?? (r as any).o_uf ?? ''
        const destinationUf = r.destinationUf ?? (r as any).destination_uf ?? (r as any).d_uf ?? ''
        return {
          ...r,
          originId,
          destinationId,
          originLat: oLat,
          originLon: oLon,
          destLat: dLat,
          destLon: dLon,
          weightTon: weight,
          flowName,
          categoryName,
          originNodeType: r.originNodeType ?? (r as any).origin_node_type ?? (r as any).o_node_type,
          destinationNodeType: r.destinationNodeType ?? (r as any).destination_node_type ?? (r as any).d_node_type,
          originName,
          destinationName,
          originCity,
          destinationCity,
          originUf,
          destinationUf,
        }
      })
      .filter((r) => r.originLat !== 0 && r.originLon !== 0 && r.destLat !== 0 && r.destLon !== 0)

    return mapped
  }, [routes])

  // Listas distintas para os selects de filtro (unindo props explícitas e rotas com .trim())
  // Definidas antes dos useEffects que dependem delas
  const availableFlows = useMemo(() => {
    const s = new Set<string>()
    explicitFlows.forEach((f) => { if (f) s.add(String(f).trim()) })
    normalizedRoutes.forEach((r) => { if (r.flowName) s.add(String(r.flowName).trim()) })
    return Array.from(s).sort()
  }, [normalizedRoutes, explicitFlows])

  const availableCategories = useMemo(() => {
    const s = new Set<string>()
    explicitCategories.forEach((c) => { if (c) s.add(String(c).trim()) })
    normalizedRoutes.forEach((r) => { if (r.categoryName) s.add(String(r.categoryName).trim()) })
    return Array.from(s).sort()
  }, [normalizedRoutes, explicitCategories])

  // Sincroniza Fluxos selecionados com availableFlows (sempre todos por padrão)
  useEffect(() => {
    if (availableFlows.length > 0 && !hasInitializedFlows) {
      setSelectedFlows(new Set(availableFlows))
      setHasInitializedFlows(true)
    }
  }, [availableFlows, hasInitializedFlows])

  // Sincroniza Categorias selecionadas com availableCategories (sempre todas por padrão)
  useEffect(() => {
    if (availableCategories.length > 0 && !hasInitializedCategories) {
      setSelectedCategories(new Set(availableCategories))
      setHasInitializedCategories(true)
    }
  }, [availableCategories, hasInitializedCategories])

  // Rotas filtradas por Fluxo, Categoria, UF e Peso (Múltipla escolha e range de peso)
  const filteredRoutes = useMemo(() => {
    const res = normalizedRoutes.filter((r) => {
      const flow = (r.flowName || 'General').toString().trim()
      const cat = (r.categoryName || 'No Category').toString().trim()
      const originUf = (r as any).originUf ?? (r as any).origin_uf ?? (r as any).o_uf ?? ''
      const destUf = (r as any).destinationUf ?? (r as any).destination_uf ?? (r as any).d_uf ?? ''

      // Se já inicializou Fluxos E há fluxos disponíveis, aplica filtro comparando com trim
      if (hasInitializedFlows && availableFlows.length > 0) {
        const normalizedFlow = flow.trim()
        const isSelected = availableFlows.some(f => f.trim() === normalizedFlow && selectedFlows.has(f))
        if (!isSelected) return false
      }
      // Se já inicializou Categorias E há categorias disponíveis, aplica filtro comparando com trim
      if (hasInitializedCategories && availableCategories.length > 0) {
        const normalizedCat = cat.trim()
        const isSelected = availableCategories.some(c => c.trim() === normalizedCat && selectedCategories.has(c))
        if (!isSelected) return false
      }
      // Se já inicializou UFs E há UFs disponíveis, rota deve ter pelo menos uma ponta na UF selecionada
      if (hasInitializedUfs && ufs.length > 0) {
        const originMatch = originUf && selectedUfs.has(originUf)
        const destMatch = destUf && selectedUfs.has(destUf)
        if (!originMatch && !destMatch) return false
      }

      const w = r.weightTon || 0
      if (w < debouncedMinWeight || w > debouncedMaxRouteWeight) return false
      return true
    })
    return res
  }, [normalizedRoutes, selectedFlows, selectedCategories, selectedUfs, debouncedMinWeight, debouncedMaxRouteWeight, hasInitializedFlows, hasInitializedCategories, hasInitializedUfs, ufs, availableFlows, availableCategories])

  // Nós filtrados dinamicamente com base nas rotas visíveis
  const filteredNodes = useMemo(() => {
    // Viewport culling: só ativa se prop enableViewportCulling e nodes > threshold
    const shouldCull = enableViewportCulling && normalizedNodes.length > (viewportCullingThreshold ?? 2000)
    let nodesToProcess = normalizedNodes
    if (shouldCull && mapBounds) {
      const [[south, west], [north, east]] = mapBounds
      nodesToProcess = normalizedNodes.filter(n =>
        n.lat >= south && n.lat <= north && n.lon >= west && n.lon <= east
      )
    }

    const nodeWeightMap = new Map<string, number>()
    const activeNodeIds = new Set<string>()
    const activeNodeCoords = new Set<string>()

    filteredRoutes.forEach((r) => {
      const oId = String(r.originId ?? '')
      const dId = String(r.destinationId ?? '')
      const oCoord = `${Number(r.originLat).toFixed(4)},${Number(r.originLon).toFixed(4)}`
      const dCoord = `${Number(r.destLat).toFixed(4)},${Number(r.destLon).toFixed(4)}`
      const w = r.weightTon || 0

      if (oId) {
        nodeWeightMap.set(oId, (nodeWeightMap.get(oId) || 0) + w)
        activeNodeIds.add(oId)
      }
      if (dId) {
        nodeWeightMap.set(dId, (nodeWeightMap.get(dId) || 0) + w)
        activeNodeIds.add(dId)
      }
      nodeWeightMap.set(oCoord, (nodeWeightMap.get(oCoord) || 0) + w)
      nodeWeightMap.set(dCoord, (nodeWeightMap.get(dCoord) || 0) + w)

      activeNodeCoords.add(oCoord)
      activeNodeCoords.add(dCoord)
    })

    const allFlowsSelected = availableFlows.length === 0 || (availableFlows.every((f) => selectedFlows.has(f)) && selectedFlows.size === availableFlows.length)
    const allCategoriesSelected = availableCategories.length === 0 || (availableCategories.every((c) => selectedCategories.has(c)) && selectedCategories.size === availableCategories.length)
    const allUfsSelected = ufs.length === 0 || (ufs.every((u) => selectedUfs.has(u)) && selectedUfs.size === ufs.length)

    // Helper function to filter nodes by UF
    const filterNodeByUf = (n: any) => {
      if (!hasInitializedUfs || ufs.length === 0) return true
      const nodeUf = (n.uf || n.state || '').toString().trim()
      if (!nodeUf) return true // If node has no UF, don't filter it out
      return selectedUfs.has(nodeUf)
    }

    if (normalizedRoutes.length === 0 || (allFlowsSelected && allCategoriesSelected && allUfsSelected)) {
      return nodesToProcess
        .filter((n) => {
          const keyId = String(n.id)
          const keyCoord = `${Number(n.lat).toFixed(4)},${Number(n.lon).toFixed(4)}`
          const w = nodeWeightMap.get(keyId) ?? nodeWeightMap.get(keyCoord) ?? (Number(n.weightTon) || 0)
          if (w < minNodeWeight) return false
          if (excludedNodeIds.has(keyId) || excludedNodeIds.has(n.id)) return false
          if (!filterNodeByUf(n)) return false
          return true
        })
        .map((n) => {
          const keyId = String(n.id)
          const keyCoord = `${Number(n.lat).toFixed(4)},${Number(n.lon).toFixed(4)}`
          const w = nodeWeightMap.get(keyId) ?? nodeWeightMap.get(keyCoord) ?? 0
          return {
            ...n,
            weightTon: w > 0 ? w : (n.weightTon || 0),
          }
        })
    }

    return nodesToProcess
      .filter((n) => {
        const keyId = String(n.id)
        const keyCoord = `${Number(n.lat).toFixed(4)},${Number(n.lon).toFixed(4)}`
        const w = nodeWeightMap.get(keyId) ?? nodeWeightMap.get(keyCoord) ?? 0
        if (w < minNodeWeight) return false
        if (excludedNodeIds.has(keyId) || excludedNodeIds.has(n.id)) return false
        if (!filterNodeByUf(n)) return false
        return activeNodeIds.has(keyId) || activeNodeCoords.has(keyCoord)
      })
      .map((n) => {
        const keyId = String(n.id)
        const keyCoord = `${Number(n.lat).toFixed(4)},${Number(n.lon).toFixed(4)}`
        const w = nodeWeightMap.get(keyId) ?? nodeWeightMap.get(keyCoord) ?? 0
        return {
          ...n,
          weightTon: w,
        }
      })
  }, [normalizedNodes, normalizedRoutes.length, filteredRoutes, selectedFlows, selectedCategories, selectedUfs, availableFlows, availableCategories, ufs, hasInitializedUfs, excludedNodeIds, enableViewportCulling, viewportCullingThreshold, mapBounds, minNodeWeight])

  const uniqueIcons = useMemo(() => {
    const map = new Map<string, { type: string; color: string; svg: string }>()
    filteredNodes.forEach(n => {
      const iconName = n.icon || 'Factory'
      const color = n.color || '#8B5CF6'
      const typeName = n.type || iconName
      if (!map.has(iconName)) {
        const svgFn = ICON_SVGS[iconName] || ICON_SVGS['Factory']
        map.set(iconName, { type: typeName, color, svg: svgFn(color) })
      }
    })
    return Array.from(map.values())
  }, [filteredNodes])

  const maxWeight = useMemo(() => {
    let mw = 1
    filteredNodes.forEach((n) => { if (n.weightTon && n.weightTon > mw) mw = n.weightTon })
    filteredRoutes.forEach((r) => { if (r.weightTon && r.weightTon > mw) mw = r.weightTon })
    return mw
  }, [filteredNodes, filteredRoutes])

  const nodeWeights = useMemo(() => {
    if (filteredNodes.length === 0) return { min: 0, max: 0 }
    let min = Infinity
    let max = 0
    filteredNodes.forEach((n) => {
      const w = n.weightTon || 0
      if (w < min) min = w
      if (w > max) max = w
    })
    return {
      min: min === Infinity ? 0 : min,
      max: max > 0 ? max : maxWeight,
    }
  }, [filteredNodes, maxWeight])

  // Heatmap data based exclusively on DESTINATIONS of filteredRoutes (respecting weight filters)
  const destinationHeatData = useMemo(() => {
    const destMap = new Map<string, { lat: number; lon: number; weight: number; name: string; city: string; uf: string }>()

    filteredRoutes.forEach((r) => {
      const destId = String(r.destinationId ?? '')
      const destCoord = `${Number(r.destLat).toFixed(4)},${Number(r.destLon).toFixed(4)}`
      const key = destId || destCoord
      const weight = r.weightTon || 0

      if (!destMap.has(key)) {
        destMap.set(key, {
          lat: r.destLat,
          lon: r.destLon,
          weight: 0,
          name: r.destinationName || '',
          city: r.destinationCity || '',
          uf: r.destinationUf || '',
        })
      }
      const entry = destMap.get(key)!
      entry.weight += weight
    })

    const points = Array.from(destMap.values())

    let minWeight = 0
    let maxWeight = 0
    if (points.length > 0) {
      minWeight = Math.min(...points.map(p => p.weight))
      maxWeight = Math.max(...points.map(p => p.weight))
    }

    return { points, minWeight, maxWeight }
  }, [filteredRoutes])

  const hasHeatmapLegend = showHeatmap && destinationHeatData.points.length > 0
  const hasRoutesLegend = showRoutes && uniqueFlows.length > 0
  const hasNodesLegend = showNodes && uniqueIcons.length > 0
  const hasVisibleLegends = hasHeatmapLegend || hasRoutesLegend || hasNodesLegend

  // Inicialização permanente do mapa + ResizeObserver
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([-14.235, -51.9253], 4)

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    if (!map.getPane('labelsPane')) {
      const labelsPane = map.createPane('labelsPane')
      labelsPane.style.zIndex = '450'
      labelsPane.style.pointerEvents = 'none'
    }

    // Nodes pane - above heatmap, below arrows
    if (!map.getPane('nodesPane')) {
      const nodesPane = map.createPane('nodesPane')
      nodesPane.style.zIndex = '500'
      nodesPane.style.pointerEvents = 'none'
    }

    // Arrow pane - on top of everything (nodes, heatmap, routes)
    if (!map.getPane('arrowsPane')) {
      const arrowsPane = map.createPane('arrowsPane')
      arrowsPane.style.zIndex = '600'
      arrowsPane.style.pointerEvents = 'none'
    }

    const nodesLayer = L.layerGroup().addTo(map)
    const routesLayer = L.layerGroup().addTo(map)

    nodesLayerRef.current = nodesLayer
    routesLayerRef.current = routesLayer
    mapInstanceRef.current = map

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize()
      }
    })
    resizeObserver.observe(mapRef.current)

    requestAnimationFrame(() => {
      map.invalidateSize()
    })

    // Viewport culling: listener para bounds do mapa
    const handleMoveEnd = () => {
      const b = map.getBounds()
      setMapBounds([[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]])
    }
    map.on('moveend', handleMoveEnd)

    return () => {
      resizeObserver.disconnect()
      map.off('moveend', handleMoveEnd)
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  // Invalida tamanho ao maximizar
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        mapInstanceRef.current.invalidateSize()
      }, 200)
    }
  }, [isMaximized, nodes.length])

  // Efeito A: TileLayer dedicado (Base + Reference com divisas e rótulos)
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (tileLayerRef.current) {
      try {
        map.removeLayer(tileLayerRef.current)
      } catch {}
      tileLayerRef.current = null
    }
    if (refLayerRef.current) {
      try {
        map.removeLayer(refLayerRef.current)
      } catch {}
      refLayerRef.current = null
    }

    const baseTileUrl = currentBaseLayer === 'dark'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'

    const refTileUrl = currentBaseLayer === 'dark'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'

    const tLayer = L.tileLayer(baseTileUrl, { maxZoom: 16, attribution: 'Esri', crossOrigin: 'anonymous' }).addTo(map)
    const rLayer = L.tileLayer(refTileUrl, { maxZoom: 16, attribution: '', pane: 'labelsPane', crossOrigin: 'anonymous' }).addTo(map)

    tileLayerRef.current = tLayer
    refLayerRef.current = rLayer
  }, [currentBaseLayer])

  // Efeito B: Nós Logísticos
  useEffect(() => {
    const nodesLayer = nodesLayerRef.current
    if (!nodesLayer) return

    nodesLayer.clearLayers()
    if (!showNodes) return

    filteredNodes.forEach((n) => {
      if (excludedNodeIds.has(n.id) || excludedNodeIds.has(String(n.id))) return
      const marker = L.marker([n.lat, n.lon], { icon: getCustomIcon(n.icon, n.color), pane: 'nodesPane' })

      marker.once('mouseover', () => {
        const nodeTypeName = n.type || 'Node'
        const formattedWeight = `${(n.weightTon || 0).toLocaleString('en-US', { maximumFractionDigits: 1 })} t`
        // Conditionally include node name in tooltip
        const nameHtml = showNodeNames !== false ? `<strong>${n.name}</strong>` : ''
        const defaultTooltip = `
          <div style="font-family: Inter, sans-serif; font-size: 12px; padding: 2px; line-height: 1.4;">
            ${nameHtml}<br/>
            <span style="color: #94a3b8; font-size: 11px;">Type: <strong>${nodeTypeName}</strong></span><br/>
            <span>${labels.weightTooltip}: <strong>${formattedWeight}</strong></span>
          </div>
        `
        const customTip = callbacksRef.current.renderNodeTooltip ? callbacksRef.current.renderNodeTooltip(n) : null
        marker.bindTooltip(customTip || defaultTooltip, { direction: 'top', offset: [0, -10] }).openTooltip()
      })

      if (callbacksRef.current.onNodeClick) {
        marker.on('click', () => callbacksRef.current.onNodeClick!(n))
      }

      nodesLayer.addLayer(marker)
    })
  }, [filteredNodes, showNodes, showNodeNames, getCustomIcon, labels])

  // Efeito C: Rotas com L.canvas() e Setas Direcionais condicionadas ao zoom / peso
  useEffect(() => {
    const map = mapInstanceRef.current
    const routesLayer = routesLayerRef.current
    if (!map || !routesLayer) return

    routesLayer.clearLayers()
    if (!showRoutes) return

    const canvasRenderer = L.canvas({ padding: 0.5 })

    const updateRouteContent = () => {
      routesLayer.eachLayer((layer: any) => {
        if (layer.isArrowMarker) routesLayer.removeLayer(layer)
      })

      const currentZoom = map.getZoom()

      filteredRoutes.forEach((r, idx) => {
        const latlngs = [[r.originLat, r.originLon], [r.destLat, r.destLon]]
        const weight = Math.max(1.5, Math.min(((r.weightTon || 1) / maxWeight) * 7, 7))
        const color = r.color || '#3B82F6'

        const polyline = L.polyline(latlngs as any, {
          color,
          weight,
          opacity: 0.65,
          renderer: canvasRenderer,
        })

        const rawTip = callbacksRef.current.renderRouteTooltip ? callbacksRef.current.renderRouteTooltip(r) : null
        const originDisplay = r.originName || r.originNodeType || '—'
        const destDisplay = r.destinationName || r.destinationNodeType || '—'
        const tooltipContent = rawTip || `Flow: ${r.flowName || 'General'}<br/>Weight: ${(r.weightTon || 0).toFixed(1)} t<br/>Origin: ${originDisplay}<br/>Destination: ${destDisplay}`

        polyline.bindTooltip(tooltipContent as any, { sticky: true })
        routesLayer.addLayer(polyline)

        const shouldRenderArrow = currentZoom >= 7 || idx < 150
        if (shouldRenderArrow) {
          try {
            const p1 = map.latLngToLayerPoint([r.originLat, r.originLon])
            const p2 = map.latLngToLayerPoint([r.destLat, r.destLon])
            const dx = p2.x - p1.x
            const dy = p2.y - p1.y
            const angle = (Math.atan2(dy, dx) * 180) / Math.PI

            // Arrow at the tip (destination) of the line
            const arrowLatLng: [number, number] = [r.destLat, r.destLon]

            const arrowHtml = `
              <div style="transform: rotate(${angle}deg); display: flex; align-items: center; justify-content: center; width: 14px; height: 14px; background: transparent;">
                <svg width="12" height="12" viewBox="0 0 12 12" style="overflow: visible;">
                  <polygon points="0,1.5 11,6 0,10.5" fill="${color}" />
                </svg>
              </div>
            `
            const arrowIcon = L.divIcon({
              className: 'direction-arrow-icon',
              html: arrowHtml,
              iconSize: [20, 20],
              iconAnchor: [10, 10],
              pane: 'arrowsPane',
            })

            const arrowMarker = L.marker(arrowLatLng, { icon: arrowIcon, interactive: false })
            ;(arrowMarker as any).isArrowMarker = true
            routesLayer.addLayer(arrowMarker)
          } catch {}
        }

        // Add destination name label at route end (zoom >= 6 or first 250 routes), controlled by showNodeNames
        const shouldRenderDestLabel = currentZoom >= 6 || idx < 250
        if (showNodeNames !== false && shouldRenderDestLabel && r.destinationName) {
          try {
            const destLabelHtml = `
              <div style="
                background: rgba(15, 23, 42, 0.85);
                color: white;
                font-size: 10px;
                padding: 2px 6px;
                border-radius: 3px;
                border: 1px solid ${color};
                white-space: nowrap;
                box-shadow: 0 1px 3px rgba(0,0,0,0.4);
                font-family: Inter, sans-serif;
                pointer-events: none;
              ">
                ${r.destinationName}
              </div>
            `
            const destLabelIcon = L.divIcon({
              className: 'dest-label-icon',
              html: destLabelHtml,
              iconSize: [Math.min(r.destinationName.length * 6 + 12, 150), 20],
              iconAnchor: [Math.min(r.destinationName.length * 3 + 6, 75), 10],
            })
            const destLabelMarker = L.marker([r.destLat, r.destLon], { icon: destLabelIcon, interactive: false })
            ;(destLabelMarker as any).isArrowMarker = true
            routesLayer.addLayer(destLabelMarker)
          } catch {}
        }
      })
    }

    updateRouteContent()
    map.on('zoomend', updateRouteContent)

    return () => {
      map.off('zoomend', updateRouteContent)
    }
  }, [filteredRoutes, showRoutes, showNodeNames, maxWeight])

  // Efeito D: Heatmap Real baseado exclusivamente nos DESTINOS de filteredRoutes (respeitando peso min/max)
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    const size = map.getSize()
    if (!size || size.x === 0 || size.y === 0) {
      return
    }

    const LAny = L as any
    if (showHeatmap && LAny.heatLayer && destinationHeatData.points.length > 0) {
      if (heatLayerRef.current) map.removeLayer(heatLayerRef.current)
      const heatPoints = destinationHeatData.points.map((d) => {
        const rawVal = d.weight || 1
        const normalized = Math.sqrt(rawVal) / Math.sqrt(destinationHeatData.maxWeight || 1)
        const intensity = Math.min(Math.max(normalized, 0.25), 1.0)
        return [d.lat, d.lon, intensity]
      })
      try {
        // Wrapper para injetar willReadFrequently no getContext do canvas criado pelo leaflet.heat
        const originalGetContext = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement,
          contextId: string,
          options?: CanvasRenderingContext2DSettings
        ): RenderingContext | null {
          if (contextId === '2d') {
            return originalGetContext.call(this, '2d', { ...(options || {}), willReadFrequently: true })
          }
          // Para outros contextos (webgl, etc), usa o original
          return originalGetContext.call(this, contextId as any, options as any)
        } as typeof HTMLCanvasElement.prototype.getContext
        try {
          const heat = LAny.heatLayer(heatPoints, {
            radius: 35,
            blur: 22,
            maxZoom: 12,
            minOpacity: 0.35,
            gradient: {
              0.15: '#3B82F6', // Blue
              0.35: '#06B6D4', // Cyan
              0.55: '#10B981', // Green
              0.70: '#FACC15', // Yellow
              0.85: '#FB923C', // Orange
              1.00: '#EF4444', // Red
            },
          })
          heat.addTo(map)
          heatLayerRef.current = heat
        } finally {
          // Restaura o getContext original
          HTMLCanvasElement.prototype.getContext = originalGetContext
        }
      } catch (err) {
        console.error('Error adding heat layer:', err)
      }
    } else if (heatLayerRef.current) {
      try {
        map.removeLayer(heatLayerRef.current)
      } catch {}
      heatLayerRef.current = null
    }
  }, [destinationHeatData, showHeatmap])

  // Ajusta bounds iniciais
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || normalizedNodes.length === 0) return
    const boundsArr = normalizedNodes.map((n) => [n.lat, n.lon])
    map.fitBounds(boundsArr, { padding: [50, 50], maxZoom: 10 })
  }, [normalizedNodes])

  const isEmpty = nodes.length === 0 && routes.length === 0

  return (
    <div ref={combinedWrapperRef} className={`relative overflow-hidden ${className}`} style={{ height, minHeight: height, width: '100%' }} data-optmap-wrapper="true">
      <style>{`
        .custom-node-clean-svg, .custom-node-circle-badge, .direction-arrow-icon {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        .direction-arrow-icon, .direction-arrow-icon * {
          background: transparent !important;
          background-color: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        /* Ensure heatmap canvas stays below nodes and arrows panes */
        .leaflet-heatmap-layer {
          z-index: 400 !important;
        }
        .leaflet-container {
          background: #0f172a !important;
          font-family: inherit;
          z-index: 1 !important;
        }
        .leaflet-tile-pane {
          opacity: 1 !important;
          visibility: visible !important;
        }
        .leaflet-container img, .leaflet-tile {
          max-width: none !important;
          max-height: none !important;
        }
      `}</style>

      {/* Painel Flutuante Translúcido (Glassmorphism) no Canto Superior Direito com Filtros de Fluxo e Categoria */}
      <div
        ref={controlsRef}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="absolute top-4 right-4 z-[400] flex flex-col gap-2 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700 p-3 shadow-2xl text-xs w-64"
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2 gap-2">
          <div className="flex flex-col">
            <span className="font-semibold text-slate-100 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-violet-400" />
              {labels.layerControls}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">
              ({filteredNodes.length} nodes / {filteredRoutes.length} routes)
            </span>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-100 transition flex items-center justify-center"
            title={isExpanded ? 'Hide content' : 'Expand content'}
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`} />
          </button>
        </div>

        {isExpanded && (
          <>
              {/* Dropdown Filters: Flows, Categories, UFs */}
              <div className="space-y-3 border-b border-slate-700 pb-3">
                {/* Fluxos Logísticos Dropdown */}
                <FilterDropdown
                  label={labels.filterFlow}
                  items={availableFlows}
                  selectedItems={selectedFlows}
                  open={openDropdown === 'flows'}
                  onToggle={() => setOpenDropdown(openDropdown === 'flows' ? null : 'flows')}
                  onSelectAll={() => { setSelectedFlows(new Set(availableFlows)); setHasInitializedFlows(true); }}
                  onSelectNone={() => { setSelectedFlows(new Set()); setHasInitializedFlows(true); }}
                  onItemChange={(item, checked) => {
                    const newSelected = new Set(selectedFlows)
                    if (checked) newSelected.add(item)
                    else newSelected.delete(item)
                    setSelectedFlows(newSelected)
                    setHasInitializedFlows(true)
                  }}
                  searchValue={flowSearch}
                  onSearchChange={setFlowSearch}
                  selectAllLabel={labels.selectAll}
                  selectNoneLabel={labels.selectNone}
                  emptyLabel={labels.noResults}
                  itemCount={availableFlows.length}
                  selectedCount={selectedFlows.size}
                  onClose={() => setOpenDropdown(null)}
                >
                  {({ item, isSelected, onChange }) => (
                    <label key={item} className="flex items-center gap-2 cursor-pointer text-slate-100 hover:text-violet-400 px-2 py-1.5 rounded hover:bg-slate-800 transition-colors">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => onChange(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500 h-3.5 w-3.5 flex-shrink-0"
                      />
                      <span className="truncate text-[11px]" title={item}>{item}</span>
                    </label>
                  )}
                </FilterDropdown>

                {/* Categorias de Produto Dropdown */}
                <FilterDropdown
                  label={labels.filterCategory}
                  items={availableCategories}
                  selectedItems={selectedCategories}
                  open={openDropdown === 'categories'}
                  onToggle={() => setOpenDropdown(openDropdown === 'categories' ? null : 'categories')}
                  onSelectAll={() => { setSelectedCategories(new Set(availableCategories)); setHasInitializedCategories(true); }}
                  onSelectNone={() => { setSelectedCategories(new Set()); setHasInitializedCategories(true); }}
                  onItemChange={(item, checked) => {
                    const newSelected = new Set(selectedCategories)
                    if (checked) newSelected.add(item)
                    else newSelected.delete(item)
                    setSelectedCategories(newSelected)
                    setHasInitializedCategories(true)
                  }}
                  searchValue={categorySearch}
                  onSearchChange={setCategorySearch}
                  selectAllLabel={labels.selectAll}
                  selectNoneLabel={labels.selectNone}
                  emptyLabel={labels.noResults}
                  itemCount={availableCategories.length}
                  selectedCount={selectedCategories.size}
                  onClose={() => setOpenDropdown(null)}
                >
                  {({ item, isSelected, onChange }) => (
                    <label key={item} className="flex items-center gap-2 cursor-pointer text-slate-100 hover:text-violet-400 px-2 py-1.5 rounded hover:bg-slate-800 transition-colors">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => onChange(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500 h-3.5 w-3.5 flex-shrink-0"
                      />
                      <span className="truncate text-[11px]" title={item}>{item}</span>
                    </label>
                  )}
                </FilterDropdown>

                {/* UF / Estados Dropdown */}
                {ufs.length > 0 && (
                  <FilterDropdown
                    label={labels.filterUf}
                    items={ufs}
                    selectedItems={selectedUfs}
                    open={openDropdown === 'ufs'}
                    onToggle={() => setOpenDropdown(openDropdown === 'ufs' ? null : 'ufs')}
                    onSelectAll={() => handleUfsChange(new Set(ufs))}
                    onSelectNone={() => handleUfsChange(new Set())}
                    onItemChange={(item, checked) => {
                      const newSelected = new Set(selectedUfs)
                      if (checked) newSelected.add(item)
                      else newSelected.delete(item)
                      handleUfsChange(newSelected)
                    }}
                    searchValue={ufSearch}
                    onSearchChange={setUfSearch}
                    selectAllLabel={labels.selectAllUfs}
                    selectNoneLabel={labels.deselectAllUfs}
                    emptyLabel={labels.noResults}
                    itemCount={ufs.length}
                    selectedCount={selectedUfs.size}
                    onClose={() => setOpenDropdown(null)}
                  >
                    {({ item, isSelected, onChange }) => (
                      <label key={item} className="flex items-center gap-2 cursor-pointer text-slate-100 hover:text-violet-400 px-2 py-1.5 rounded hover:bg-slate-800 transition-colors">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => onChange(e.target.checked)}
                          className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500 h-3.5 w-3.5 flex-shrink-0"
                        />
                        <span className="truncate text-[11px]" title={item}>{item}</span>
                      </label>
                    )}
                  </FilterDropdown>
                )}

              </div>

              <div className="space-y-1.5 border-b border-slate-700 pb-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer text-slate-400 hover:text-slate-100">
                  <span>{labels.heatmap}</span>
                  <input
                    type="checkbox"
                    checked={showHeatmap}
                    onChange={(e) => setShowHeatmap(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer text-slate-400 hover:text-slate-100">
                  <span>{labels.routes}</span>
                  <input
                    type="checkbox"
                    checked={showRoutes}
                    onChange={(e) => setShowRoutes(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer text-slate-400 hover:text-slate-100">
                  <span>{labels.nodes}</span>
                  <input
                    type="checkbox"
                    checked={showNodes}
                    onChange={(e) => setShowNodes(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-800 text-violet-500 focus:ring-violet-500"
                  />
                </label>
              </div>

              {/* Filtro de Peso (Scroller / Slider Min e Max em Toneladas) */}
              <div className="space-y-1.5 border-b border-slate-700 pb-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <span>{labels.weightLabel}</span>
                  <div className="flex items-center gap-1.5">
                    {(minWeight > absMinWeight || maxRouteWeight < absMaxWeight) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMinWeight(absMinWeight)
                          setMaxRouteWeight(absMaxWeight)
                        }}
                        className="px-1.5 py-0.5 text-[9px] font-medium text-slate-400 hover:text-violet-400 transition-colors rounded border border-slate-700 bg-slate-800"
                        title="Reset to full range"
                      >
                        ↺ Reset
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={absMinWeight}
                    max={absMaxWeight}
                    step={1}
                    value={minWeight}
                    onChange={(e) => setMinWeight(Math.min(Number(e.target.value), maxRouteWeight))}
                    className="w-full accent-violet-500 cursor-pointer h-1 bg-slate-800 rounded"
                    title="Minimum Weight"
                  />
                  <input
                    type="range"
                    min={absMinWeight}
                    max={absMaxWeight}
                    step={1}
                    value={maxRouteWeight}
                    onChange={(e) => setMaxRouteWeight(Math.max(Number(e.target.value), minWeight))}
                    className="w-full accent-violet-500 cursor-pointer h-1 bg-slate-800 rounded"
                    title="Maximum Weight"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {/* Input Mínimo com sufixo "ton" integrado */}
                  <div className="flex-1 flex items-center justify-end gap-1 px-2 py-1 bg-slate-800 border border-slate-700 rounded focus-within:ring-1 focus-within:ring-violet-500">
                    <input
                      type="number"
                      min={absMinWeight}
                      max={maxRouteWeight}
                      step={1}
                      value={Math.round(minWeight)}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        if (!isNaN(val)) setMinWeight(Math.max(absMinWeight, Math.min(val, maxRouteWeight)))
                      }}
                      aria-label="Minimum weight in tons"
                      className="w-full bg-transparent text-[11px] text-slate-100 text-right focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-[10px] text-slate-400 select-none shrink-0">ton</span>
                  </div>

                  {/* Input Máximo com sufixo "ton" integrado */}
                  <div className="flex-1 flex items-center justify-end gap-1 px-2 py-1 bg-slate-800 border border-slate-700 rounded focus-within:ring-1 focus-within:ring-violet-500">
                    <input
                      type="number"
                      min={minWeight}
                      max={absMaxWeight}
                      step={1}
                      value={Math.round(maxRouteWeight)}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        if (!isNaN(val)) setMaxRouteWeight(Math.min(absMaxWeight, Math.max(val, minWeight)))
                      }}
                      aria-label="Maximum weight in tons"
                      className="w-full bg-transparent text-[11px] text-slate-100 text-right focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-[10px] text-slate-400 select-none shrink-0">ton</span>
                  </div>
                </div>
              </div>

              {/* Botão de Snapshot do Mapa */}
              {onSnapshotCopy && (
                <button
                  type="button"
                  onClick={onSnapshotCopy}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-violet-500/10 text-violet-400 border border-violet-500/20 text-sm font-medium transition hover:bg-violet-500/20 hover:text-white"
                  title="Copy map snapshot to clipboard"
                >
                  <Camera className="h-4 w-4" />
                  <span>{labels.copySnapshot}</span>
                </button>
              )}

              {/* Switch para mostrar/ocultar nomes dos nós */}
              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">{labels.nodeNames}</span>
                <button
                  type="button"
                  onClick={() => setShowNodeNames((prev) => !prev)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    showNodeNames !== false ? 'bg-violet-500' : 'bg-slate-800'
                  }`}
                  role="switch"
                  aria-checked={showNodeNames !== false}
                  title={showNodeNames !== false ? 'Hide node names' : 'Show node names'}
                >
                  <span className="sr-only">Toggle node names display</span>
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform ring-0 transition duration-200 ease-in-out ${
                      showNodeNames !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Switch de Estilo do Mapa na parte inferior do card */}
              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">{labels.mapStyle}</span>
                <button
                  type="button"
                  onClick={() => setCurrentBaseLayer(currentBaseLayer === 'dark' ? 'light' : 'dark')}
                  className="relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-slate-800 transition-colors duration-200 ease-in-out focus:outline-none"
                  role="switch"
                  aria-checked={currentBaseLayer === 'light'}
                  title={currentBaseLayer === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
                >
                  <span className="sr-only">Toggle map theme</span>
                  <span
                    className={`pointer-events-none flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 shadow transform ring-0 transition duration-200 ease-in-out ${
                      currentBaseLayer === 'light' ? 'translate-x-5 text-amber-500' : 'translate-x-0 text-indigo-400'
                    }`}
                  >
                    {currentBaseLayer === 'light' ? <Sun className="h-2.5 w-2.5" /> : <Moon className="h-2.5 w-2.5" />}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>

      {/* Legend Box in Bottom-Left Corner */}
      {hasVisibleLegends && (
        <div data-snapshot-legend="true" className="absolute bottom-3 left-3 z-[400] bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-slate-700 shadow-lg text-[10px] text-slate-100 space-y-2 max-w-[220px] pointer-events-auto">
          {hasHeatmapLegend && (
            <div className="space-y-1">
              <div className="font-semibold text-slate-400 text-[9px] uppercase tracking-wider">
                {labels.heatDensity}
              </div>
              <div
                className="h-2 w-full rounded"
                style={{
                  background: 'linear-gradient(to right, #3B82F6, #06B6D4, #10B981, #FACC15, #FB923C, #EF4444)',
                }}
              />
              <div className="flex justify-between items-center text-[9px] text-slate-400">
                <span>Min: {Math.round(destinationHeatData.minWeight)}t</span>
                <span>Max: {Math.round(destinationHeatData.maxWeight)}t</span>
              </div>
            </div>
          )}
          {hasRoutesLegend && (
            <div className={`space-y-1 ${hasHeatmapLegend ? 'pt-1.5 border-t border-slate-700' : ''}`}>
              {uniqueFlows.map((f, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="h-2 w-3.5 rounded-sm shrink-0" style={{ backgroundColor: f.color }} />
                  <span className="truncate" title={f.name}>{f.name}</span>
                </div>
              ))}
            </div>
          )}
          {hasNodesLegend && (
            <div className={`space-y-1.5 ${hasHeatmapLegend || hasRoutesLegend ? 'pt-1.5 border-t border-slate-700' : ''}`}>
              {uniqueIcons.map((ic, idx) => (
                <div key={idx} className="flex items-center gap-2" title={ic.type}>
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 border shadow-xs"
                    style={{
                      borderColor: ic.color,
                      backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 inline-flex items-center justify-center shrink-0"
                      style={{ color: ic.color }}
                      dangerouslySetInnerHTML={{ __html: ic.svg }}
                    />
                  </span>
                  <span className="truncate text-slate-400">{ic.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Badge discreto no canto inferior esquerdo caso não haja dados, sem cobrir nem esconder o mapa */}
      {isEmpty && (
        <div className="absolute bottom-4 left-4 z-[400] rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 px-3 py-2 shadow-lg flex items-center gap-2 text-xs text-slate-400 pointer-events-none">
          <MapPin className="h-4 w-4 text-violet-400 shrink-0" />
          <span>{labels.waitingData}</span>
        </div>
      )}

      {/* Container do Mapa Leaflet SEMPRE visível no DOM */}
      <div ref={mapRef} style={{ height: '100%', width: '100%', minHeight: height }} className="z-[1]" data-optmap-container="true" />
    </div>
  )
}

// Export alias for backward compatibility
export const LogisticsMap = OptMap

// Export ICON_SVGS for external use
export { ICON_SVGS }