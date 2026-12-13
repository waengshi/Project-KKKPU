import { Suspense } from 'react'
import { lazyRetry } from './lib/recover'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LangProvider } from './i18n/LangContext'
import { DataProvider } from './lib/DataContext'
import { Layout } from './components/Layout'
import Home from './pages/Home'

// Остальные страницы грузятся отдельными файлами: первая загрузка лёгкая даже на слабом телефоне
const Mentor = lazyRetry(() => import('./pages/Mentor'))
const RoutePage = lazyRetry(() => import('./pages/RoutePage'))
const MapPage = lazyRetry(() => import('./pages/MapPage'))
const Organizations = lazyRetry(() => import('./pages/Organizations'))
const Organization = lazyRetry(() => import('./pages/Organization'))
const Paths = lazyRetry(() => import('./pages/Paths'))
const PathDetail = lazyRetry(() => import('./pages/PathDetail'))
const Sources = lazyRetry(() => import('./pages/Sources'))
const City = lazyRetry(() => import('./pages/City'))
const Jobs = lazyRetry(() => import('./pages/Jobs'))
const NotFound = lazyRetry(() => import('./pages/NotFound'))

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
