import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LangProvider } from './i18n/LangContext'
import { DataProvider } from './lib/DataContext'
import { Layout } from './components/Layout'
import Home from './pages/Home'

// Остальные страницы грузятся отдельными файлами: первая загрузка лёгкая даже на слабом телефоне
const Mentor = lazy(() => import('./pages/Mentor'))
const RoutePage = lazy(() => import('./pages/RoutePage'))
const MapPage = lazy(() => import('./pages/MapPage'))
const Organizations = lazy(() => import('./pages/Organizations'))
const Organization = lazy(() => import('./pages/Organization'))
const Paths = lazy(() => import('./pages/Paths'))
const PathDetail = lazy(() => import('./pages/PathDetail'))
const Sources = lazy(() => import('./pages/Sources'))
const City = lazy(() => import('./pages/City'))
const Jobs = lazy(() => import('./pages/Jobs'))
const NotFound = lazy(() => import('./pages/NotFound'))

const page = (el: React.ReactNode) => <Suspense fallback={<div className="wrap page-pad"><div className="skeleton" /></div>}>{el}</Suspense>

export default function App() {
  return (
    <LangProvider>
      <DataProvider>
        <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="mentor" element={page(<Mentor />)} />
                <Route path="test" element={<Navigate to="/mentor" replace />} />
                <Route path="route" element={page(<RoutePage />)} />
                <Route path="map" element={page(<MapPage />)} />
                <Route path="organizations" element={page(<Organizations />)} />
                <Route path="organizations/:id" element={page(<Organization />)} />
                <Route path="paths" element={page(<Paths />)} />
                <Route path="paths/:id" element={page(<PathDetail />)} />
                <Route path="sources" element={page(<Sources />)} />
                <Route path="city" element={page(<City />)} />
                <Route path="jobs" element={page(<Jobs />)} />
                <Route path="*" element={page(<NotFound />)} />
              </Route>
            </Routes>
        </BrowserRouter>
      </DataProvider>
    </LangProvider>
  )
}
