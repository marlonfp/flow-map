import React from 'react'
import ReactDOM from 'react-dom/client'
import { LogisticsMap, mockNodes, mockRoutes, mockFlows, mockCategories, mockUfs } from '../src'
import './index.css'
import 'leaflet/dist/leaflet.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0f172a' }}>
      <LogisticsMap
        nodes={mockNodes}
        routes={mockRoutes}
        flows={mockFlows}
        categories={mockCategories}
        ufs={mockUfs}
        baseLayer="dark"
        height="100vh"
        showNodeNames={false}
        minNodeWeight={0}
      />
    </div>
  )
}