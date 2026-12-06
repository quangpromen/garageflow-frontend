import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { LoginPage } from './auth/LoginPage';
import { RoleGuard } from './auth/RoleGuard';
import { ROLE_HOME_ROUTE } from './config/rbac';
import { CustomersPage } from './crm/CustomersPage';
import { QuickPlateLookupPage } from './crm/QuickPlateLookupPage';
import { VehiclesPage } from './crm/VehiclesPage';
import { PartsCatalogPage } from './inventory/PartsCatalogPage';
import { PurchaseReceiptsPage } from './inventory/PurchaseReceiptsPage';
import { SuppliersPage } from './inventory/SuppliersPage';
import { WarehouseFulfillmentPage } from './inventory/WarehouseFulfillmentPage';
import { ErpLayout } from './layout/ErpLayout';
import { WorkshopSignalRProvider } from './realtime/WorkshopSignalRContext';
import { RepairOrderDetailPage } from './repair-orders/RepairOrderDetailPage';
import { RepairOrdersPage } from './repair-orders/RepairOrdersPage';
import { ServiceBaysPage } from './workshop/ServiceBaysPage';
import { TechnicianTasksPage } from './workshop/TechnicianTasksPage';
import { WorkshopKanbanPage } from './workshop/WorkshopKanbanPage';
import { AuditLogsPage } from './finance/AuditLogsPage';
import { ExecutiveDashboardPage } from './finance/ExecutiveDashboardPage';
import { InvoicesPage } from './finance/InvoicesPage';
import { MaintenanceRemindersPage } from './finance/MaintenanceRemindersPage';
import { PayablesPage } from './finance/PayablesPage';
import { ReceivablesPage } from './finance/ReceivablesPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function DefaultEntryRedirect() {
  const { isAuthenticated, user, isHydrating } = useAuth();
  if (isHydrating) {
    return null;
  }
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME_ROUTE[user.role]} replace />;
}

export default function ErpApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WorkshopSignalRProvider>
          <Toaster position="top-right" richColors closeButton />
          <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/app"
            element={
              <RoleGuard>
                <ErpLayout />
              </RoleGuard>
            }
          >
            <Route index element={<DefaultEntryRedirect />} />
            <Route
              path="lookup"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <QuickPlateLookupPage />
                </RoleGuard>
              }
            />
            <Route
              path="repair-orders"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper']}>
                  <RepairOrdersPage />
                </RoleGuard>
              }
            />
            <Route
              path="repair-orders/:id"
              element={
                <RoleGuard
                  allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper', 'Technician']}
                >
                  <RepairOrderDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="customers"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <CustomersPage />
                </RoleGuard>
              }
            />
            <Route
              path="vehicles"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <VehiclesPage />
                </RoleGuard>
              }
            />
            <Route
              path="inventory/parts"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper']}>
                  <PartsCatalogPage />
                </RoleGuard>
              }
            />
            <Route
              path="inventory/fulfillment"
              element={
                <RoleGuard allowedRoles={['Admin', 'WarehouseKeeper']}>
                  <WarehouseFulfillmentPage />
                </RoleGuard>
              }
            />
            <Route
              path="inventory/purchase-receipts"
              element={
                <RoleGuard allowedRoles={['Admin', 'WarehouseKeeper']}>
                  <PurchaseReceiptsPage />
                </RoleGuard>
              }
            />
            <Route
              path="suppliers"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper']}>
                  <SuppliersPage />
                </RoleGuard>
              }
            />
            <Route
              path="workshop/kanban"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper']}>
                  <WorkshopKanbanPage />
                </RoleGuard>
              }
            />
            <Route
              path="workshop/bays"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor', 'WarehouseKeeper']}>
                  <ServiceBaysPage />
                </RoleGuard>
              }
            />
            <Route
              path="workshop/my-tasks"
              element={
                <RoleGuard allowedRoles={['Technician', 'Admin']}>
                  <TechnicianTasksPage />
                </RoleGuard>
              }
            />
            <Route
              path="reports/dashboard"
              element={
                <RoleGuard allowedRoles={['Admin']}>
                  <ExecutiveDashboardPage />
                </RoleGuard>
              }
            />
            <Route
              path="finance/invoices"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <InvoicesPage />
                </RoleGuard>
              }
            />
            <Route
              path="finance/receivables"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <ReceivablesPage />
                </RoleGuard>
              }
            />
            <Route
              path="finance/payables"
              element={
                <RoleGuard allowedRoles={['Admin', 'WarehouseKeeper']}>
                  <PayablesPage />
                </RoleGuard>
              }
            />
            <Route
              path="reports/reminders"
              element={
                <RoleGuard allowedRoles={['Admin', 'ServiceAdvisor']}>
                  <MaintenanceRemindersPage />
                </RoleGuard>
              }
            />
            <Route
              path="audit-logs"
              element={
                <RoleGuard allowedRoles={['Admin']}>
                  <AuditLogsPage />
                </RoleGuard>
              }
            />
            <Route path="*" element={<DefaultEntryRedirect />} />
          </Route>

          <Route path="/" element={<DefaultEntryRedirect />} />
            <Route path="*" element={<DefaultEntryRedirect />} />
          </Routes>
        </WorkshopSignalRProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
