import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LangProvider } from './i18n/LangContext'
import { DataProvider } from './lib/DataContext'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Test from './pages/Test'
import MapPage from './pages/MapPage'
import Organizations from './pages/Organizations'
import Organization from './pages/Organization'
import Paths from './pages/Paths'
import PathDetail from './pages/PathDetail'
import Sources from './pages/Sources'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <LangProvider>
      <DataProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="test" element={<Test />} />
              <Route path="map" element={<MapPage />} />
              <Route path="organizations" element={<Organizations />} />
              <Route path="organizations/:id" element={<Organization />} />
              <Route path="paths" element={<Paths />} />
              <Route path="paths/:id" element={<PathDetail />} />
              <Route path="sources" element={<Sources />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </LangProvider>
  )
}
