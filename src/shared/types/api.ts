// =============================================================================
// GarageFlow ERP — Swagger-Exact TypeScript Contracts (Phase 1)
// Verified directly against http://localhost:5000/swagger/v1/swagger.json
// and live API responses.
// =============================================================================

export type UserRole = 'Admin' | 'ServiceAdvisor' | 'WarehouseKeeper' | 'Technician';

export type CustomerType = 'Individual' | 'Corporate' | 'Insurance';

export type BayType = 'QuickService' | 'GeneralRepair' | 'Alignment' | 'BodyPaint';

export type BayStatus = 'Available' | 'Occupied' | 'OutOfService';

export type LineItemType = 'StockPart' | 'BuyInPart' | 'Labor';

export type DviRiskLevel = 'Red' | 'Yellow' | 'Green';

export type FulfillmentStatus =
  | 'NotApplicable'
  | 'PendingApproval'
  | 'Reserved'
  | 'Shortage'
  | 'OrderedBuyIn'
  | 'Issued'
  | 'ReceivedBuyIn'
  | 'ReturnPending'
  | 'Returned';

export type LaborTaskStatus =
  | 'NotApplicable'
  | 'Assigned'
  | 'InProgress'
  | 'Completed'
  | 'QcVerified'
  | 'Rework';

export type RepairOrderStatus =
  | 'Received'
  | 'Quoted'
  | 'Approved'
  | 'InProgress'
  | 'QC'
  | 'Completed'
  | 'Paid'
  | 'Cancelled'
  | 'Expired';

export type KanbanStage =
  | 'WaitingQuote'
  | 'WaitingApproval'
  | 'WaitingParts'
  | 'OnBay'
  | 'QualityCheck'
  | 'ReadyForPickup'
  | 'Closed';

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// -----------------------------------------------------------------------------
// Auth & Demo Personas
// -----------------------------------------------------------------------------

export interface LoginCommand {
  username: string;
  password: string;
}

export interface DemoPersonaDto {
  username: string;
  fullName: string;
  role: UserRole;
  specialty: string | null;
  defaultCommissionPercent: number;
  description: string | null;
}

export interface UserProfileDto {
  id: string;
  username: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  defaultCommissionPercent: number;
  specialty: string | null;
  isDemoAccount: boolean;
}

export interface AuthResponseDto {
  accessToken: string;
  expiresAt: string;
  user: UserProfileDto;
}

// -----------------------------------------------------------------------------
// CRM — Customers
// -----------------------------------------------------------------------------

export interface CustomerDto {
  id: string;
  code: string;
  customerType: CustomerType;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  creditLimit: number;
  paymentTermDays: number;
  currentReceivableBalance: number;
  availableCredit: number;
  notes: string | null;
  createdAt: string;
  vehicleCount: number;
}

export interface CustomerVehicleSummaryDto {
  id: string;
  licensePlate: string;
  displayPlate: string;
  brand: string;
  model: string;
  modelYear: number | null;
  latestOdo: number;
  nextMaintenanceDueDate: string | null;
}

export interface CustomerDetailDto {
  id: string;
  code: string;
  customerType: CustomerType;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  creditLimit: number;
  paymentTermDays: number;
  currentReceivableBalance: number;
  availableCredit: number;
  notes: string | null;
  createdAt: string;
  vehicles: CustomerVehicleSummaryDto[];
}

export interface CreateCustomerCommand {
  code?: string | null;
  customerType: CustomerType;
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  taxCode?: string | null;
  creditLimit: number;
  paymentTermDays: number;
  notes?: string | null;
}

export interface UpdateCustomerRequest {
  customerType: CustomerType;
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  taxCode?: string | null;
  creditLimit: number;
  paymentTermDays: number;
  notes?: string | null;
}

// -----------------------------------------------------------------------------
// CRM — Vehicles & Quick Plate Lookup
// -----------------------------------------------------------------------------

export interface VehicleDto {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerType: CustomerType;
  licensePlate: string;
  displayPlate: string;
  vin: string | null;
  brand: string;
  model: string;
  modelYear: number | null;
  color: string | null;
  engineNumber: string | null;
  latestOdo: number;
  lastServicePaidAt: string | null;
  nextMaintenanceDueDate: string | null;
  nextMaintenanceOdo: number | null;
  createdAt: string;
}

export interface CreateVehicleCommand {
  customerId: string;
  displayPlate: string;
  brand: string;
  model: string;
  latestOdo: number;
  vin?: string | null;
  modelYear?: number | null;
  color?: string | null;
  engineNumber?: string | null;
}

export interface UpdateVehicleRequest {
  customerId: string;
  displayPlate: string;
  brand: string;
  model: string;
  latestOdo: number;
  vin?: string | null;
  modelYear?: number | null;
  color?: string | null;
  engineNumber?: string | null;
}

export interface VehicleOwnerSummaryDto {
  id: string;
  code: string;
  customerType: CustomerType;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  creditLimit: number;
  currentReceivableBalance: number;
}

export interface OdoHistoryItemDto {
  id: string;
  repairOrderId: string;
  roNumber: string;
  odoReading: number;
  isMeterResetOverride: boolean;
  recordedAt: string;
}

export interface VehicleWarrantyItemDto {
  roLineItemId: string;
  repairOrderId: string;
  roNumber: string;
  lineItemType: LineItemType;
  itemCode: string;
  itemName: string;
  quantity: number;
  unit: string;
  installOdo: number;
  installedAt: string | null;
  warrantyMonths: number;
  warrantyKm: number;
  warrantyExpiresAt: string | null;
  isUnderWarranty: boolean;
}

export interface VehicleLookupDto {
  id: string;
  licensePlate: string;
  displayPlate: string;
  vin: string | null;
  brand: string;
  model: string;
  modelYear: number | null;
  color: string | null;
  engineNumber: string | null;
  latestOdo: number;
  lastServicePaidAt: string | null;
  nextMaintenanceDueDate: string | null;
  nextMaintenanceOdo: number | null;
  owner: VehicleOwnerSummaryDto;
  odoHistories: OdoHistoryItemDto[];
  servicePartHistories: VehicleWarrantyItemDto[];
  hasActiveWarranty: boolean;
  activeWarrantyCount: number;
}

// -----------------------------------------------------------------------------
// Inventory — Parts (Physical DTO Masking: AI-RULE-06)
// -----------------------------------------------------------------------------

export interface StandardPartDto {
  id: string;
  sku: string;
  oemCode: string | null;
  name: string;
  category: string;
  unit: string;
  shelfLocation: string | null;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  defaultSellPrice: number;
  defaultVatRate: number;
  minStock: number;
  isLowStock: boolean;
  defaultWarrantyMonths: number;
  defaultWarrantyKm: number;
  isActive: boolean;
}

export interface AdminPartDto extends StandardPartDto {
  weightedAvgCost: number;
}

export interface TechnicianPartDto {
  id: string;
  sku: string;
  oemCode: string | null;
  name: string;
  category: string;
  unit: string;
  shelfLocation: string | null;
  availableQty: number;
  isActive: boolean;
}

export type PartCatalogItemDto = AdminPartDto | StandardPartDto;

export function hasWeightedAvgCost(part: PartCatalogItemDto): part is AdminPartDto {
  return 'weightedAvgCost' in part && typeof part.weightedAvgCost === 'number';
}

export interface CreatePartCommand {
  sku: string;
  oemCode?: string | null;
  name: string;
  category: string;
  unit: string;
  shelfLocation?: string | null;
  defaultSellPrice: number;
  defaultVatRate: number;
  minStock: number;
  defaultWarrantyMonths: number;
  defaultWarrantyKm: number;
}

export interface UpdatePartRequest {
  oemCode?: string | null;
  name: string;
  category: string;
  unit: string;
  shelfLocation?: string | null;
  defaultSellPrice: number;
  defaultVatRate: number;
  minStock: number;
  defaultWarrantyMonths: number;
  defaultWarrantyKm: number;
  isActive: boolean;
}

// -----------------------------------------------------------------------------
// Suppliers
// -----------------------------------------------------------------------------

export interface SupplierDto {
  id: string;
  code: string;
  name: string;
  contactName: string | null;
  phone: string;
  taxCode: string | null;
  paymentTermDays: number;
  currentPayableBalance: number;
  isActive: boolean;
}

export interface CreateSupplierCommand {
  code?: string | null;
  name: string;
  contactName?: string | null;
  phone: string;
  taxCode?: string | null;
  paymentTermDays: number;
}

export interface UpdateSupplierRequest {
  name: string;
  contactName?: string | null;
  phone: string;
  taxCode?: string | null;
  paymentTermDays: number;
  isActive: boolean;
}

// -----------------------------------------------------------------------------
// Workshop — Service Bays & Technician My Tasks
// -----------------------------------------------------------------------------

export interface ServiceBayDto {
  id: string;
  code: string;
  name: string;
  bayType: BayType;
  status: BayStatus;
  currentRepairOrderId: string | null;
  sortOrder: number;
}

export interface KanbanBayDto extends ServiceBayDto {
  currentRoNumber: string | null;
  currentDisplayPlate: string | null;
}

export interface WorkshopKanbanDto {
  columns?: unknown[];
  serviceBays: KanbanBayDto[];
}

export interface CreateServiceBayCommand {
  code: string;
  name: string;
  bayType: BayType;
  sortOrder: number;
}

export interface UpdateServiceBayRequest {
  name: string;
  bayType: BayType;
  status: BayStatus;
  sortOrder: number;
}

export interface RoLineItemMediaDto {
  id: string;
  mediaType: 'Image' | 'Video';
  objectKey: string;
  url: string | null;
  contentType: string;
  caption: string | null;
  uploadedAt: string;
}

export interface TechnicianRoPartItemDto {
  id: string;
  partId: string | null;
  sku: string;
  itemName: string;
  shelfLocation: string | null;
  unit: string;
  quantity: number;
  fulfillmentStatus: FulfillmentStatus;
  media: RoLineItemMediaDto[];
}

export interface TechnicianMyTaskItemDto {
  lineItemId: string;
  repairOrderId: string;
  roNumber: string;
  repairOrderStatus: RepairOrderStatus;
  kanbanStage: KanbanStage;
  displayPlate: string;
  brand: string;
  model: string;
  intakeOdo: number;
  serviceBayId: string | null;
  serviceBayName: string | null;
  itemCode: string;
  itemName: string;
  dviRiskLevel: DviRiskLevel;
  dviFindingNote: string | null;
  qcNote: string | null;
  isWarrantyRework: boolean;
  technicianId: string | null;
  technicianName: string | null;
  laborTaskStatus: LaborTaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  media: RoLineItemMediaDto[];
  partsToInstall: TechnicianRoPartItemDto[];
}
