import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './toast'
import { Layout } from './components/Layout'
import { Feed } from './pages/Feed'
import { Login } from './pages/Login'
import { Profile } from './pages/Profile'
import { Shorts } from './pages/Shorts'
import { VideoPage } from './pages/VideoPage'
import { Videos } from './pages/Videos'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Feed />} />
              <Route path="shorts" element={<Shorts />} />
              <Route path="videolar" element={<Videos />} />
              <Route path="videolar/:id" element={<VideoPage />} />
              <Route path="profil" element={<Profile />} />
              <Route path="profil/:username" element={<Profile />} />
              <Route path="kirish" element={<Login />} />
              <Route path="*" element={<div className="page narrow"><div className="empty"><b>Sahifa topilmadi</b></div></div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
