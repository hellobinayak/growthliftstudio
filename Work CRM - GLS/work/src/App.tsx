import { StrictMode } from 'react'
import './index.css'
import { AppProviders } from '@/app/providers'
import { RouterProvider } from 'react-router-dom'
import { router } from '@/app/router'

export default function App() {
  return (
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>
  )
}