import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import FloatingContact from './components/FloatingContact';
import { QuoteProvider } from './context/QuoteContext';
import Home from './pages/Home';
import Products from './pages/Products';
import Advise from './pages/Advise';
import Catalog from './pages/Catalog';
import CatalogDetail from './pages/CatalogDetail';
import ProductDetail from './pages/ProductDetail';
import Quote from './pages/Quote';
import HowTo from './pages/HowTo';
import NotFound from './pages/NotFound';
import Admin from './pages/Admin';
import ToolsIndex from './pages/ToolsIndex';
import NewsIndex from './pages/NewsIndex';
import ArticlePage from './pages/ArticlePage';
import AreaCalc from './tools/AreaCalc';
import QuoteCompare from './tools/QuoteCompare';
import Picker from './tools/Picker';
import Converter from './tools/Converter';
import Installers from './tools/Installers';
import Supplies from './tools/Supplies';
import PhotoSearch from './tools/PhotoSearch';
import ShipEstimate from './tools/ShipEstimate';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <QuoteProvider>
        <ScrollTop />
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/san-pham" element={<Products />} />
              <Route path="/tu-van" element={<Advise />} />
              <Route path="/mau-tham" element={<Catalog />} />
              <Route path="/mau-tham/:slug" element={<CatalogDetail />} />
              <Route path="/san-pham/:id" element={<ProductDetail />} />
              <Route path="/bao-gia" element={<Quote />} />
              <Route path="/hoi-dap" element={<HowTo />} />
              <Route path="/cong-cu" element={<ToolsIndex />} />
              <Route path="/cong-cu/tinh-m2" element={<AreaCalc />} />
              <Route path="/cong-cu/so-sanh-bao-gia" element={<QuoteCompare />} />
              <Route path="/cong-cu/chon-tham" element={<Picker />} />
              <Route path="/cong-cu/quy-doi" element={<Converter />} />
              <Route path="/cong-cu/tho-tham" element={<Installers />} />
              <Route path="/cong-cu/vat-tu" element={<Supplies />} />
              <Route path="/cong-cu/tim-tham-theo-anh" element={<PhotoSearch />} />
              <Route path="/cong-cu/uoc-tinh-xe" element={<ShipEstimate />} />
              <Route path="/tin-tuc" element={<NewsIndex />} />
              <Route path="/tin-tuc/:slug" element={<ArticlePage />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
          {/* Nút liên hệ và khung chat chỉ có trên trình duyệt, không nằm trong HTML dựng sẵn. */}
          {typeof window !== 'undefined' && <><FloatingContact /><ChatWidget /></>}
        </div>
    </QuoteProvider>
  );
}
