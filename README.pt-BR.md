# React Supply Chain Map

[![npm version](https://img.shields.io/npm/v/react-supply-chain-map.svg)](https://www.npmjs.com/package/react-supply-chain-map)
[![npm downloads](https://img.shields.io/npm/dm/react-supply-chain-map.svg)](https://www.npmjs.com/package/react-supply-chain-map)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)

[🇺🇸 English](./README.md) | [🇧🇷 Português](./README.pt-BR.md)

![React Supply Chain Map Preview](https://raw.githubusercontent.com/marlonfp/flow-map/main/Docs/preview.png)

Componente React + TypeScript de alta performance para visualização de redes de supply chain em mapas interativos. Construído com Leaflet, com renderização via canvas, heatmap, viewport culling e normalização automática de coordenadas.

## ✨ Funcionalidades

- **🗺️ Mapas Interativos** - Powered by Leaflet com tiles gratuitos da Esri (sem API key)
- **🎨 Renderização Canvas** - Alta performance para rotas usando `L.canvas()` (milhares de rotas)
- **🔥 Heatmap Ponderado** - Heatmap baseado nos destinos com gradientes configuráveis (azul → ciano → verde → amarelo → laranja → vermelho)
- **⚡ Viewport Culling** - Filtragem automática de nós para grandes datasets (>2000 nós)
- **📍 Normalização Automática de Coordenadas** - Trata lat/lon invertidos, particularidades brasileiras e variações de formato
- **🎛️ Filtros Multi-seleção** - Filtre por fluxos, categorias, estados brasileiros (UFs) e faixas de peso
- **🏷️ 14 Ícones Nativos** - Factory, Warehouse, Ship, Store, Building2, Users, Truck, Package, Plane, Home, Building, ShoppingBag, Stethoscope, Briefcase
- **🌐 Pronto para i18n** - Labels customizáveis via prop `labels` (padrão em inglês)
- **📱 Responsivo** - Funciona em desktop e mobile
- **♿ Acessível** - Labels ARIA, navegação por teclado, HTML semântico

## 📦 Instalação

```bash
npm install react-supply-chain-map
```

### Peer Dependencies (obrigatórios)

```bash
npm install react react-dom leaflet lucide-react
```

### Importação do CSS

```tsx
import 'leaflet/dist/leaflet.css'
import 'react-supply-chain-map/styles.css'
// OU se usando o componente diretamente:
import 'react-supply-chain-map/src/components/LogisticsMap.css'
```

## 🚀 Início Rápido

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

## 🏗️ Estruturas de Dados

### MapNode

```typescript
interface MapNode {
  id: string | number
  name: string
  lat: number | string
  lon: number | string
  weightTon?: number | string
  type?: string
  icon?: NodeIconName          // Um dos 14 ícones nativos
  color?: string               // Cor hex para o ícone
  uf?: string                  // Estado brasileiro (ex: 'SP', 'RJ')
  state?: string               // Alternativa a uf
  [key: string]: any           // Propriedades adicionais preservadas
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
  color?: string               // Cor da rota (hex)
  flowName?: string            // ex: 'Inbound', 'Outbound', 'Transfer'
  categoryName?: string        // ex: 'Automotive', 'Electronics'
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

## ⚙️ Referência de Props

| Prop | Tipo | Padrão | Descrição |
|------|------|---------|-------------|
| `nodes` | `MapNode[]` | `[]` | Nós da supply chain (fábricas, portos, CDs, clientes) |
| `routes` | `MapRoute[]` | `[]` | Rotas conectando os nós |
| `flows` | `string[]` | `[]` | Nomes de fluxos disponíveis para o dropdown |
| `categories` | `string[]` | `[]` | Categorias de produto disponíveis para o dropdown |
| `lastFlowName` | `string` | - | Destaca destinos deste fluxo específico |
| `baseLayer` | `'dark' \| 'light'` | `'dark'` | Tema inicial do mapa |
| `height` | `string` | `'550px'` | Altura do container do mapa |
| `className` | `string` | `''` | Classes CSS adicionais |
| `isMaximized` | `boolean` | `false` | Se o mapa está em modo maximizado |
| `onToggleMaximize` | `() => void` | - | Callback ao alternar maximizado |
| `onNodeClick` | `(node: MapNode) => void` | - | Handler de clique nos nós |
| `renderNodeTooltip` | `(node: MapNode) => string` | - | Renderizador customizado de tooltip do nó (HTML) |
| `renderRouteTooltip` | `(route: MapRoute) => string` | - | Renderizador customizado de tooltip da rota (HTML) |
| `enableViewportCulling` | `boolean` | `false` | Habilita culling baseado no viewport |
| `viewportCullingThreshold` | `number` | `2000` | Limite de nós para ativar culling |
| `ufs` | `string[]` | `[]` | Estados brasileiros disponíveis para filtro UF |
| `onUfsChange` | `(ufs: string[]) => void` | - | Callback quando filtro UF muda |
| `showNodeNames` | `boolean` | `false` | Mostra nomes dos nós em tooltips e labels |
| `minWeight` | `number` | - | Filtro inicial de peso mínimo das rotas (toneladas) |
| `minNodeWeight` | `number` | `0` | Peso mínimo do nó para exibição (toneladas) |
| `onSnapshotCopy` | `() => Promise<void>` | - | Callback do botão de copiar snapshot |
| `wrapperRef` | `React.Ref<HTMLDivElement>` | - | Ref externa para captura de snapshot |
| `labels` | `Partial<MapLabels>` | `{}` | Labels customizados para i18n |
| `customIcons` | `Record<string, (color) => string>` | `{}` | Geradores customizados de ícones SVG |

### MapLabels (para i18n)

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

## 🎨 Ícones Nativos (NodeIconName)

| Ícone | Caso de Uso | Cor Padrão |
|-------|-------------|------------|
| `Factory` | Fábricas/Plantas | `#8B5CF6` (violeta) |
| `Warehouse` | Centros de distribuição | `#10B981` (esmeralda) |
| `Ship` | Portos | `#06B6D4` (ciano) |
| `Store` | Clientes varejo | `#F59E0B` (âmbar) |
| `Building2` | Clientes industriais | `#F59E0B` (âmbar) |
| `Users` | Clientes B2B | `#F59E0B` (âmbar) |
| `Truck` | Hubs logísticos | `#8B5CF6` (violeta) |
| `Package` | Facilidades de pacotes | `#8B5CF6` (violeta) |
| `Plane` | Carga aérea | `#8B5CF6` (violeta) |
| `Home` | Residencial | `#8B5CF6` (violeta) |
| `Building` | Prédios genéricos | `#8B5CF6` (violeta) |
| `ShoppingBag` | Varejo | `#F59E0B` (âmbar) |
| `Stethoscope` | Saúde | `#EC4899` (rosa) |
| `Briefcase` | Corporativo | `#6366F1` (índigo) |

### Ícones Customizados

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

## 🔧 Personalização

### Labels Customizados (i18n)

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
    // ... outros labels
  }}
/>
```

### Tooltips Customizados

```tsx
<LogisticsMap
  nodes={nodes}
  routes={routes}
  renderNodeTooltip={(node) => `
    <div style="font-family: Inter, sans-serif; padding: 8px;">
      <strong>${node.name}</strong><br/>
      Tipo: ${node.type}<br/>
      Volume: ${node.weightTon?.toLocaleString()} toneladas<br/>
      Estado: ${node.uf}
    </div>
  `}
  renderRouteTooltip={(route) => `
    <div style="font-family: Inter, sans-serif; padding: 8px;">
      <strong>${route.flowName}</strong><br/>
      ${route.originName} → ${route.destinationName}<br/>
      Peso: ${route.weightTon} toneladas<br/>
      Categoria: ${route.categoryName}
    </div>
  `}
/>
```

### Handler de Clique no Nó

```tsx
<LogisticsMap
  nodes={nodes}
  routes={routes}
  onNodeClick={(node) => {
    console.log('Nó clicado:', node)
    // Abrir modal, navegar para página de detalhes, etc.
  }}
/>
```

## ⚡ Dicas de Performance

1. **Habilite viewport culling** para datasets > 2000 nós:
   ```tsx
   <LogisticsMap
     enableViewportCulling={true}
     viewportCullingThreshold={2000}
   />
   ```

2. **Use `minNodeWeight`** para filtrar nós de baixo volume:
   ```tsx
   <LogisticsMap
     minNodeWeight={100} // Só mostra nós com 100+ toneladas
   />
   ```

3. **Sliders debounced** - O componente faz debounce automático das mudanças de filtro de peso (100ms)

## 🧪 Demo

Execute a aplicação demo localmente:

```bash
npm run dev
```

Abra http://localhost:5173 para ver o mapa interativo de supply chain com dados mock da rede brasileira.

## 🏗️ Build

```bash
npm run build
```

Gera em `dist/`:
- `index.js` - Bundle CommonJS
- `index.mjs` - Bundle ES Module
- `index.d.ts` - Declarações TypeScript
- `styles.css` - Estilos compilados

## 📤 Publicando no npm

```bash
npm login
npm run build
npm publish
```

## 📄 Licença

Licença MIT - veja arquivo LICENSE para detalhes.

## 🤝 Contribuindo

1. Faça fork do repositório
2. Crie uma branch de feature
3. Faça suas alterações
4. Execute `npm run build` para verificar
5. Envie um pull request

## 💖 Apoie o Projeto

Se este projeto te ajuda, considere apoiar seu desenvolvimento:

[![PayPal](https://img.shields.io/badge/PayPal-Doar-blue.svg)](https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=marlonfantinel@gmail.com&currency_code=USD)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Doar-orange.svg)](https://ko-fi.com/marlonfp)

## 🙏 Agradecimentos

- [Leaflet](https://leafletjs.com/) - Mapas interativos
- [Esri](https://www.esri.com/) - Tiles de basemap gratuitos
- [Lucide](https://lucide.dev/) - Ícones bonitos
- [Tailwind CSS](https://tailwindcss.com/) - Estilização utility-first