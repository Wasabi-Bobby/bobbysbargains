import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AuthProvider from './context/AuthProvider'
import Navbar from './components/Navbar'
import Listings from './pages/Listings'
import ItemPage from './pages/ItemPage'
import AdminNewListing from './pages/AdminNewListing'
import AdminItems from './pages/AdminItems'
import AdminEditListing from './pages/AdminEditListing'
import AdminInquiries from './pages/AdminInquiries'

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <a href="#main-content" className="skip-link">Skip to main content</a>
                <Navbar />
                <Routes>
                    <Route path="/" element={<Listings />} />
                    <Route path="/listings" element={<Listings />} />
                    <Route path="/item/:id" element={<ItemPage />} />
                    <Route path="/admin" element={<AdminItems />} />
                    <Route path="/admin/items" element={<AdminItems />} />
                    <Route path="/admin/items/:id/edit" element={<AdminEditListing />} />
                    <Route path="/admin/new" element={<AdminNewListing />} />
                    <Route path="/admin/inquiries" element={<AdminInquiries />} />
                    {/* Add Home / About / Contact once those files export a component */}
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}

export default App
