# React Supply Chain Map

[![npm version](https://img.shields.io/npm/v/react-supply-chain-map.svg)](https://www.npmjs.com/package/react-supply-chain-map)
[![npm downloads](https://img.shields.io/npm/dm/react-supply-chain-map.svg)](https://www.npmjs.com/package/react-supply-chain-map)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)

[🇺🇸 English](./README.md) | [🇧🇷 Português](./README.pt-BR.md)

![React Supply Chain Map Preview](https://raw.githubusercontent.com/marlonfp/flow-map/main/Docs/preview.png)

A high-performance React + TypeScript component for visualizing supply chain networks on interactive maps. Built with Leaflet, featuring canvas-based rendering, heatmap visualization, viewport culling, and automatic coordinate normalization.

## ✨ Features

- **🗺️ Interactive Maps** - Powered by Leaflet with free Esri tiles (no API key required)
- **🎨 Canvas Rendering** - High-performance route rendering using `L.canvas()` for thousands of routes
- **🔥 Weighted Heatmap** - Destination-based heatmap with configurable gradients (blue → cyan → green → yellow → orange → red)
- **⚡ Viewport Culling** - Automatic node filtering for large datasets (>2000 nodes)
- **📍 Auto Coordinate Normalization** - Handles inverted lat/lon, Brazilian coordinate quirks, and format variations
- **🎛️ Multi-select Filters** - Filter by flows, categories, Brazilian states (UFs), and weight ranges
- **🏷️ 14 Native Icons** - Factory, Warehouse, Ship, Store, Building2, Users, Truck, Package, Plane, Home, Building, ShoppingBag, Stethoscope, Briefcase
- **🌐 i18n Ready** - Customizable labels via `labels` prop (English defaults)
- **📱 Responsive** - Works on desktop and mobile
- **♿ Accessible** - ARIA labels, keyboard navigation, semantic HTML

## 📦 Installation

```bash
npm install react-supply-chain-map
```

### Peer Dependencies (required)

```bash
npm install react react-dom leaflet lucide-react
```

### CSS Import

```tsx
import 'leaflet/dist/leaflet.css'
import 'react-supply-chain-map/styles.css'
// OR if using the component directly:
import 'react-supply-chain-map/src/components/LogisticsMap.css'
```

## 🚀 Quick Start

```tsx
import { LogisticsMap } from 'react-supply-chain-map'
import { mockNodes, mockRoutes, mockFlows, mockCategories, mockUfs } from 'react-supply-chain-map/data/mockNetworkData'
import 'leaflet/dist/leaflet.css'
import 'react-supply-chain-map/styles.css'

function SupplyChainDashboard() {
  return (
    <div style={{ width: '100%', height: '600px' }}>
      <LogisticsMap
        nodes={mockNodes}
        routes={mockRoutes}
        flows={mockFlows}
        categories={mockCategories}
        ufs={mockUfs}
        baseLayer="dark"
        height="600px"
        showNodeNames={false}
        minNodeWeight={0}
      />
    </div>
  )
}
```

## 🏗️ Data Structures

### MapNode

```typescript
interface MapNode {
  id: string | number
  name: string
  lat: number | string
  lon: number | string
  weightTon?: number | string
  type?: string
  icon?: NodeIconName          // One of the 14 native icons
  color?: string               // Hex color for the icon
  uf?: string                  // Brazilian state (e.g., 'SP', 'RJ')
  state?: string               // Alternative to uf
  [key: string]: any           // Additional properties preserved
}
```

### MapRoute

```typescript
interface MapRoute {
  id: string | number
  originLat: number | string
  originLon: number | string
  destLat: number | string
  destLon: number | string
  weightTon?: number | string
  color?: string               // Route color (hex)
  flowName?: string            // e.g., 'Inbound', 'Outbound', 'Transfer'
  categoryName?: string        // e.g., 'Automotive', 'Electronics'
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
```

## ⚙️ Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `nodes` | `MapNode[]` | `[]` | Supply chain nodes (factories, ports, DCs, clients) |
| `routes` | `MapRoute[]` | `[]` | Routes connecting nodes |
| `flows` | `string[]` | `[]` | Available flow names for filter dropdown |
| `categories` | `string[]` | `[]` | Available product categories for filter dropdown |
| `lastFlowName` | `string` | - | Highlight destinations of this specific flow |
| `baseLayer` | `'dark' \| 'light'` | `'dark'` | Initial map theme |
| `height` | `string` | `'550px'` | Map container height |
| `className` | `string` | `''` | Additional CSS classes |
| `isMaximized` | `boolean` | `false` | Whether map is in maximized mode |
| `onToggleMaximize` | `() => void` | - | Callback when maximize toggled |
| `onNodeClick` | `(node: MapNode) => void` | - | Click handler for nodes |
| `renderNodeTooltip` | `(node: MapNode) => string` | - | Custom node tooltip renderer (HTML) |
| `renderRouteTooltip` | `(route: MapRoute) => string` | - | Custom route tooltip renderer (HTML) |
| `enableViewportCulling` | `boolean` | `false` | Enable viewport-based node culling |
| `viewportCullingThreshold` | `number` | `2000` | Node count threshold for culling |
| `ufs` | `string[]` | `[]` | Available Brazilian states for UF filter |
| `onUfsChange` | `(ufs: string[]) => void` | - | Callback when UF filter changes |
| `showNodeNames` | `boolean` | `false` | Show node names in tooltips and labels |
| `minWeight` | `number` | - | Initial minimum route weight filter (tons) |
| `minNodeWeight` | `number` | `0` | Minimum node weight to display (tons) |
| `onSnapshotCopy` | `() => Promise<void>` | - | Callback for snapshot copy button |
| `wrapperRef` | `React.Ref<HTMLDivElement>` | - | External ref for snapshot capture |
| `labels` | `Partial<MapLabels>` | `{}` | Custom labels for i18n |
| `customIcons` | `Record<string, (color) => string>` | `{}` | Custom SVG icon generators |

### MapLabels (for i18n)

```typescript
interface MapLabels {
  layerControls: string           // 'Layers & Filters'
  filterFlow: string              // 'Logistics Flows'
  filterCategory: string          // 'Product Categories'
  filterUf: string                // 'Filter by State'
  selectAll: string               // 'Select All'
  selectNone: string              // 'Select None'
  selectAllUfs: string            // 'Select All States'
  deselectAllUfs: string          // 'Deselect All States'
  noResults: string               // 'No results available'
  searchPlaceholder: string       // 'Search...'
  heatmapLegend: string           // 'Weight Heatmap'
  routesLegend: string            // 'Flow Routes'
  nodesLegend: string             // 'Logistics Nodes'
  weightTooltip: string           // 'Total moved'
  heatDensity: string             // 'Volume / Heat (t)'
  copySnapshot: string            // 'Copy Snapshot'
  heatmap: string                 // 'Heatmap'
  routes: string                  // 'Routes'
  nodes: string                   // 'Nodes'
  mapStyle: string                // 'Map Style'
  nodeNames: string               // 'Node Names'
  weightLabel: string             // 'Route Weight'
  waitingData: string             // 'Base map active (Waiting for data import in baseline)'
}
```

## 🎨 Native Icons (NodeIconName)

| Icon | Use Case | Default Color |
|------|----------|---------------|
| `Factory` | Manufacturing plants | `#8B5CF6` (violet) |
| `Warehouse` | Distribution centers | `#10B981` (emerald) |
| `Ship` | Ports/harbors | `#06B6D4` (cyan) |
| `Store` | Retail clients | `#F59E0B` (amber) |
| `Building2` | Industrial clients | `#F59E0B` (amber) |
| `Users` | B2B clients | `#F59E0B` (amber) |
| `Truck` | Logistics hubs | `#8B5CF6` (violet) |
| `Package` | Package facilities | `#8B5CF6` (violet) |
| `Plane` | Air cargo | `#8B5CF6` (violet) |
| `Home` | Residential | `#8B5CF6` (violet) |
| `Building` | Generic buildings | `#8B5CF6` (violet) |
| `ShoppingBag` | Retail | `#F59E0B` (amber) |
| `Stethoscope` | Healthcare | `#EC4899` (pink) |
| `Briefcase` | Corporate | `#6366F1` (indigo) |

### Custom Icons

```tsx
import { ICON_SVGS } from 'react-supply-chain-map'

const myCustomIcons = {
  ...ICON_SVGS,
  CustomIcon: (color) => `<svg ... stroke="${color}" ...>...</svg>`
}

<LogisticsMap
  nodes={nodes}
  routes={routes}
  customIcons={myCustomIcons}
/>
```

## 🔧 Customization

### Custom Labels (i18n)

```tsx
<LogisticsMap
  nodes={nodes}
  routes={routes}
  labels={{
    layerControls: 'Camadas e Filtros',
    filterFlow: 'Fluxos Logísticos',
    filterCategory: 'Categorias de Produto',
    filterUf: 'Filtrar por Estado',
    heatmap: 'Mapa de Calor',
    routes: 'Rotas',
    nodes: 'Nós',
    // ... other labels
  }}
/>
```

### Custom Tooltips

```tsx
<LogisticsMap
  nodes={nodes}
  routes={routes}
  renderNodeTooltip={(node) => `
    <div style="font-family: Inter, sans-serif; padding: 8px;">
      <strong>${node.name}</strong><br/>
      Type: ${node.type}<br/>
      Volume: ${node.weightTon?.toLocaleString()} tons<br/>
      State: ${node.uf}
    </div>
  `}
  renderRouteTooltip={(route) => `
    <div style="font-family: Inter, sans-serif; padding: 8px;">
      <strong>${route.flowName}</strong><br/>
      ${route.originName} → ${route.destinationName}<br/>
      Weight: ${route.weightTon} tons<br/>
      Category: ${route.categoryName}
    </div>
  `}
/>
```

### Node Click Handler

```tsx
<LogisticsMap
  nodes={nodes}
  routes={routes}
  onNodeClick={(node) => {
    console.log('Node clicked:', node)
    // Open modal, navigate to detail page, etc.
  }}
/>
```

## ⚡ Performance Tips

1. **Enable viewport culling** for datasets > 2000 nodes:
   ```tsx
   <LogisticsMap
     enableViewportCulling={true}
     viewportCullingThreshold={2000}
   />
   ```

2. **Use `minNodeWeight`** to filter out low-volume nodes:
   ```tsx
   <LogisticsMap
     minNodeWeight={100} // Only show nodes with 100+ tons
   />
   ```

3. **Debounced weight sliders** - The component automatically debounces weight filter changes (100ms)

## 🧪 Demo

Run the demo application locally:

```bash
npm run dev
```

Open http://localhost:5173 to see the interactive supply chain map with mock Brazilian network data.

## 🏗️ Building

```bash
npm run build
```

Outputs to `dist/`:
- `index.js` - CommonJS bundle
- `index.mjs` - ES Module bundle
- `index.d.ts` - TypeScript declarations
- `styles.css` - Bundled styles

## 📤 Publishing to npm

```bash
npm login
npm run build
npm publish
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm run build` to verify
5. Submit a pull request

## 💖 Support

If this project helps you, consider supporting its development:

[![PayPal](https://img.shields.io/badge/PayPal-Donate-blue.svg)](https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=marlonfantinel@gmail.com&currency_code=USD)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Donate-orange.svg)](https://ko-fi.com/marlonfp)

## 🙏 Acknowledgments

- [Leaflet](https://leafletjs.com/) - Interactive maps
- [Esri](https://www.esri.com/) - Free basemap tiles
- [Lucide](https://lucide.dev/) - Beautiful icons
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first styling