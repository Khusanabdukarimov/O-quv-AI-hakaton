import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './toast'
import { Layout } from './components/Layout'
import { Assistant } from './pages/Assistant'
import { Feed } from './pages/Feed'
import { Login } from './pages/Login'
import { Profile } from './pages/Profile'
import { Shorts } from './pages/Shorts'
import { VideoPage } from './pages/VideoPage'
import { Videos } from './pages/Videos'
import { VideoMaker } from './pages/VideoMaker'
import { VideoMontage } from './pages/VideoMontage'
import { Admin } from './pages/Admin'
import { Messages } from './pages/Messages'
import { PayPage } from './pay/PayPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="tolov/:token" element={<PayPage />} />
            <Route element={<Layout />}>
              <Route index element={<Feed />} />
              <Route path="shorts" element={<Shorts />} />
              <Route path="videolar" element={<Videos />} />
              <Route path="videolar/:id" element={<VideoPage />} />
              <Route path="ai/video" element={<VideoMaker />} />
              <Route path="ai/montaj" element={<VideoMontage />} />
              <Route path="profil" element={<Profile />} />
              <Route path="profil/:username" element={<Profile />} />
              <Route path="ai" element={<Assistant />} />
              <Route path="kirish" element={<Login />} />
              <Route path="admin" element={<Admin />} />
              <Route path="xabarlar" element={<Messages />} />
              <Route path="xabarlar/:username" element={<Messages />} />
              <Route path="*" element={<div className="page narrow"><div className="card empty">Sahifa topilmadi</div></div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
