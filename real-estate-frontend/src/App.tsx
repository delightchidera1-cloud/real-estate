import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import PublishProperty from './pages/PublishProperty';
import AgentProperties from './pages/AgentProperties';
import EditProperty from './pages/EditProperty';
import { VerificationLayout } from './layouts/VerificationLayout';
import { PersonalDetails } from './pages/PersonalDetails';
import { IDUpload } from './pages/IDUpload';
import { FaceVerification } from './pages/FaceVerification';
import { Review } from './pages/Review';
import { Success } from './pages/Success';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/AdminDashboard';
import { AdminLayout } from './layouts/AdminLayout';
import AdminOverview from './pages/AdminOverview';
import AdminUsers from './pages/AdminUsers';
import AdminProperties from './pages/AdminProperties';
import AdminRecords from './pages/AdminRecords';
import AdminSettings from './pages/AdminSettings';

// Super Admin Pages
import { SuperAdminLayout } from './layouts/SuperAdminLayout';
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import SuperAdminUsers from './pages/super-admin/SuperAdminUsers';
import SuperAdminKYC from './pages/super-admin/SuperAdminKYC';
import SuperAdminSettings from './pages/super-admin/SuperAdminSettings';
import SuperAdminAudit from './pages/super-admin/SuperAdminAudit';

function App() {
  return (
    <BrowserRouter>
      <Toaster 
        position="bottom-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            fontFamily: 'inherit',
          },
          success: {
            style: {
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
            },
          },
          error: {
            style: {
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fecaca',
            },
          },
        }}
      />
      <div className="flex flex-col min-h-screen bg-slate-50">
        <Navbar />
        <main className="flex-grow">
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/publish" element={<PublishProperty />} />
          <Route path="/agent/properties" element={<AgentProperties />} />
          <Route path="/agent/properties/edit/:id" element={<EditProperty />} />
          
          <Route path="/verify" element={<VerificationLayout />}>
            <Route path="personal" element={<PersonalDetails />} />
            <Route path="id" element={<IDUpload />} />
            <Route path="face" element={<FaceVerification />} />
            <Route path="review" element={<Review />} />
            <Route path="success" element={<Success />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="queue" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="properties" element={<AdminProperties />} />
            <Route path="records" element={<AdminRecords />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          {/* Super Admin Routes */}
          <Route path="/super-admin" element={<SuperAdminLayout />}>
            <Route index element={<SuperAdminDashboard />} />
            <Route path="users" element={<SuperAdminUsers />} />
            <Route path="kyc" element={<SuperAdminKYC />} />
            <Route path="settings" element={<SuperAdminSettings />} />
            <Route path="audit" element={<SuperAdminAudit />} />
          </Route>
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;