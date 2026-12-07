import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AuthProvider from './context/AuthProvider'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AdminQuickAdd from './components/AdminQuickAdd'
import Listings from './pages/Listings'
import ItemPage from './pages/ItemPage'
import About from './pages/About'
import Contact from './pages/Contact'
import AdminNewListing from './pages/AdminNewListing'
import AdminItems from './pages/AdminItems'
import AdminEditListing from './pages/AdminEditListing'
import AdminInquiries from './pages/AdminInquiries'
import NotFound from './pages/NotFound'
import AdminDrafts from './pages/AdminDrafts'
import AdminEditDraft from './pages/AdminEditDraft'
import AdminBatch from './pages/AdminBatch'

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <div className="app">
                    <a href="#main-content" className="skip-link">Skip to main content</a>
                    <Navbar />
                    <Routes>
                        <Route path="/" element={<Listings />} />
                        <Route path="/listings" element={<Listings />} />
                        <Route path="/item/:id" element={<ItemPage />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/admin" element={<AdminItems />} />
                        <Route path="/admin/items" element={<AdminItems />} />
                        <Route path="/admin/items/:id/edit" element={<AdminEditListing />} />
                        <Route path="/admin/new" element={<AdminNewListing />} />
                        <Route path="/admin/inquiries" element={<AdminInquiries />} />
                        <Route path="/admin/drafts" element={<AdminDrafts />} />
                        <Route path="/admin/drafts/:id" element={<AdminEditDraft />} />
                        <Route path="/admin/batch" element={<AdminBatch />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                    <Footer />
                    <AdminQuickAdd />
                </div>
            </BrowserRouter>
        </AuthProvider>
    )
}

export default App
