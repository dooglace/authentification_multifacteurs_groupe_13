import { Navigate, Route, Routes } from 'react-router-dom'
import { NeedPending, Private, Public } from './components/Guards.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import VerifyOtp from './pages/VerifyOtp.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Home from './pages/Home.jsx'
import History from './pages/History.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Public><Login /></Public>} />
      <Route path="/register" element={<Public><Register /></Public>} />
      <Route path="/verify" element={<NeedPending purpose="login"><VerifyOtp /></NeedPending>} />
      <Route path="/forgot-password" element={<Public><ForgotPassword /></Public>} />
      <Route path="/reset-password" element={<NeedPending purpose="reset"><ResetPassword /></NeedPending>} />
      <Route path="/home" element={<Private><Home /></Private>} />
      <Route path="/history" element={<Private><History /></Private>} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
