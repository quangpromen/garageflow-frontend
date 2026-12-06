import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

const ErpApp = lazy(() => import('@/apps/erp/ErpApp'));
const DviPortalApp = lazy(() => import('@/apps/dvi-portal/DviPortalApp'));

function RootChunkFallback() {
  return (
    <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-6">
      <div className="flex items-center gap-3 rounded-xl bg-white border border-[#E2E6EC] px-4 py-3 shadow-xs">
        <span className="h-4 w-4 rounded-full border-2 border-[#EA580C] border-t-transparent animate-spin" />
        <span className="text-sm font-medium text-slate-700">Đang tải phân hệ...</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RootChunkFallback />}>
        <Routes>
          <Route path="/quote/:token" element={<DviPortalApp />} />
          <Route path="/*" element={<ErpApp />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
