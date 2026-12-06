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

export interface WarehouseKanbanCardDto {
  repairOrderId: string;
  roNumber: string;
  displayPlate: string;
  vehicleBrandModel: string;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  serviceBayId: string | null;
  serviceBayName: string | null;
  pendingPartsCount: number;
  shortagePartsCount: number;
  pendingBuyInCount: number;
  hasPendingSupplementalQuote: boolean;
  receivedAt: string;
}

export interface AdvisorKanbanCardDto {
  repairOrderId: string;
  roNumber: string;
  displayPlate: string;
  vehicleBrandModel: string;
  customerName: string;
  customerPhone: string;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  serviceBayId: string | null;
  serviceBayName: string | null;
  totalApprovedTasks: number;
  completedTasks: number;
  pendingPartsCount: number;
  shortagePartsCount: number;
  hasPendingSupplementalQuote: boolean;
  demoRawToken: string | null;
  grandTotalAmount: number;
  receivedAt: string;
}

export interface AdminKanbanCardDto extends AdvisorKanbanCardDto {
  netProfitPreview: number;
}

export type KanbanCardDto = AdminKanbanCardDto | AdvisorKanbanCardDto | WarehouseKanbanCardDto;

export function isAdvisorOrAdminKanbanCard(
  card: KanbanCardDto,
): card is AdvisorKanbanCardDto | AdminKanbanCardDto {
  return 'grandTotalAmount' in card && 'customerName' in card;
}

export function isAdminKanbanCard(card: KanbanCardDto): card is AdminKanbanCardDto {
  return 'netProfitPreview' in card && typeof card.netProfitPreview === 'number';
}

export function isWarehouseKanbanCard(card: KanbanCardDto): card is WarehouseKanbanCardDto {
  return 'pendingBuyInCount' in card && !('customerName' in card);
}

export interface KanbanColumnDto {
  columnKey: string;
  title: string;
  count: number;
  cards: KanbanCardDto[];
}

export interface WorkshopKanbanDto {
  columns: KanbanColumnDto[];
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

// =============================================================================
// Phase 2 — Repair Orders (RO) & Hybrid Inventory / Stock Ledger
// =============================================================================

export type ApprovalStatus = 'Pending' | 'Approved' | 'Declined' | 'Cancelled';

export type QuoteRevisionStatus =
  | 'Draft'
  | 'Sent'
  | 'Approved'
  | 'Declined'
  | 'Expired'
  | 'Withdrawn';

export type IntakeMediaSlot =
  | 'FrontLeft'
  | 'FrontRight'
  | 'RearLeft'
  | 'RearRight'
  | 'OdoCluster'
  | 'DamageExtra';

export type RoMediaTargetCategory = 'Intake' | 'LineItem';

export type StockMovementType =
  | 'PurchaseIn'
  | 'ReserveForRO'
  | 'ReleaseReserve'
  | 'IssueToRO'
  | 'ReturnFromRO'
  | 'AdjustmentIn'
  | 'AdjustmentOut';

export type StockReferenceType = 'PurchaseReceipt' | 'RepairOrder' | 'ManualAdjustment';

// -----------------------------------------------------------------------------
// Repair Order List DTOs (Physically Shaped by Role — AI-RULE-06)
// -----------------------------------------------------------------------------

export interface AdvisorRoListItemDto {
  id: string;
  roNumber: string;
  displayPlate: string;
  vehicleBrandModel: string;
  customerName: string;
  customerPhone: string;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  intakeOdo: number;
  grandTotalAmount: number;
  receivedAt: string;
}

export interface AdminRoListItemDto extends AdvisorRoListItemDto {
  netProfitPreview: number;
}

export interface WarehouseRoListItemDto {
  id: string;
  roNumber: string;
  displayPlate: string;
  vehicleBrandModel: string;
  serviceBayName: string | null;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  pendingPartsCount: number;
  receivedAt: string;
}

export interface TechnicianRoListItemDto {
  id: string;
  roNumber: string;
  displayPlate: string;
  vehicleBrandModel: string;
  serviceBayName: string | null;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  laborTaskCount: number;
  receivedAt: string;
}

export type RoListItemDto =
  | AdminRoListItemDto
  | AdvisorRoListItemDto
  | WarehouseRoListItemDto
  | TechnicianRoListItemDto;

export function hasRoNetProfitPreview(ro: RoListItemDto): ro is AdminRoListItemDto {
  return 'netProfitPreview' in ro && typeof ro.netProfitPreview === 'number';
}

export function hasRoGrandTotal(
  ro: RoListItemDto,
): ro is AdminRoListItemDto | AdvisorRoListItemDto {
  return 'grandTotalAmount' in ro && typeof ro.grandTotalAmount === 'number';
}

export function isWarehouseRoListItem(ro: RoListItemDto): ro is WarehouseRoListItemDto {
  return 'pendingPartsCount' in ro && typeof ro.pendingPartsCount === 'number';
}

export function isTechnicianRoListItem(ro: RoListItemDto): ro is TechnicianRoListItemDto {
  return 'laborTaskCount' in ro && typeof ro.laborTaskCount === 'number';
}

// -----------------------------------------------------------------------------
// Repair Order Detail DTOs (4-Role Physical DTO Masking — AI-RULE-06)
// -----------------------------------------------------------------------------

export interface RoIntakeMediaDto {
  id: string;
  slot: IntakeMediaSlot;
  objectKey: string;
  url: string | null;
  contentType: string;
  fileSizeBytes: number;
  caption: string | null;
  uploadedAt: string;
}

export interface RoQuoteRevisionDto {
  id: string;
  revisionNumber: number;
  isSupplemental: boolean;
  status: QuoteRevisionStatus;
  sentAt: string | null;
  expiresAt: string | null;
  respondedAt: string | null;
  verifiedPhoneLast4: string | null;
  customerFeedback: string | null;
  demoMagicLinkPath: string | null;
}

export interface AdvisorRoLineItemDto {
  id: string;
  quoteRevisionId: string;
  lineItemType: LineItemType;
  dviRiskLevel: DviRiskLevel;
  isMandatory: boolean;
  isWarrantyRework: boolean;
  approvalStatus: ApprovalStatus;
  partId: string | null;
  supplierId: string | null;
  supplierName: string | null;
  technicianId: string | null;
  technicianName: string | null;
  itemCode: string;
  itemName: string;
  dviFindingNote: string | null;
  unit: string;
  quantity: number;
  reservedQty: number;
  issuedQty: number;
  unitPriceSnapshot: number;
  discountPercent: number;
  discountAmount: number;
  netAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  fulfillmentStatus: FulfillmentStatus;
  laborTaskStatus: LaborTaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  warrantyMonths: number;
  warrantyKm: number;
  warrantyExpiresAt: string | null;
  media: RoLineItemMediaDto[];
}

export interface AdminRoLineItemDto extends AdvisorRoLineItemDto {
  estimatedUnitCost: number;
  unitCostSnapshot: number;
  commissionPercentSnapshot: number;
  commissionAmountSnapshot: number;
}

interface BaseFinancialRoDetailDto {
  id: string;
  roNumber: string;
  vehicleId: string;
  displayPlate: string;
  vehicleBrandModel: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerType: CustomerType;
  serviceAdvisorId: string;
  serviceAdvisorName: string;
  qcInspectorId: string | null;
  serviceBayId: string | null;
  serviceBayName: string | null;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  intakeOdo: number;
  fuelLevelPercent: number;
  customerSymptoms: string;
  exteriorConditionNote: string | null;
  personalBelongingsNote: string | null;
  diagnosticSummary: string | null;
  qcNote: string | null;
  subtotalAmount: number;
  orderDiscountPercent: number;
  orderDiscountAmount: number;
  totalDiscountAmount: number;
  effectiveDiscountPercent: number;
  discountApprovedByAdminId: string | null;
  vatAmount: number;
  grandTotalAmount: number;
  receivedAt: string;
  quotedAt: string | null;
  approvedAt: string | null;
  inProgressAt: string | null;
  qcSubmittedAt: string | null;
  completedAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  cancelReason: string | null;
  intakeMedia: RoIntakeMediaDto[];
  quoteRevisions: RoQuoteRevisionDto[];
}

export interface AdvisorRoDetailDto extends BaseFinancialRoDetailDto {
  lineItems: AdvisorRoLineItemDto[];
}

export interface AdminRoDetailDto extends BaseFinancialRoDetailDto {
  netProfitPreview: number;
  lineItems: AdminRoLineItemDto[];
}

export interface WarehouseRoPartDto {
  id: string;
  quoteRevisionId: string;
  lineItemType: LineItemType;
  approvalStatus: ApprovalStatus;
  partId: string | null;
  sku: string;
  itemName: string;
  shelfLocation: string | null;
  unit: string;
  quantity: number;
  reservedQty: number;
  issuedQty: number;
  supplierId: string | null;
  supplierName: string | null;
  fulfillmentStatus: FulfillmentStatus;
}

export interface WarehouseRoDetailDto {
  id: string;
  roNumber: string;
  vehicleId: string;
  displayPlate: string;
  vehicleBrandModel: string;
  serviceAdvisorId: string;
  serviceAdvisorName: string;
  serviceBayId: string | null;
  serviceBayName: string | null;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  receivedAt: string;
  approvedAt: string | null;
  parts: WarehouseRoPartDto[];
}

export interface TechnicianRoLaborTaskDto {
  id: string;
  itemCode: string;
  itemName: string;
  dviRiskLevel: DviRiskLevel;
  dviFindingNote: string | null;
  isWarrantyRework: boolean;
  technicianId: string | null;
  technicianName: string | null;
  laborTaskStatus: LaborTaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  media: RoLineItemMediaDto[];
}

export interface TechnicianRoDetailDto {
  id: string;
  roNumber: string;
  displayPlate: string;
  brand: string;
  model: string;
  intakeOdo: number;
  serviceBayId: string | null;
  serviceBayName: string | null;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  customerSymptoms: string;
  diagnosticSummary: string | null;
  qcNote: string | null;
  receivedAt: string;
  inProgressAt: string | null;
  intakeMedia: RoIntakeMediaDto[];
  laborTasks: TechnicianRoLaborTaskDto[];
  partsToInstall: TechnicianRoPartItemDto[];
}

export type RoDetailDto =
  | AdminRoDetailDto
  | AdvisorRoDetailDto
  | WarehouseRoDetailDto
  | TechnicianRoDetailDto;

export function isAdminRoDetail(ro: RoDetailDto): ro is AdminRoDetailDto {
  return 'netProfitPreview' in ro && typeof ro.netProfitPreview === 'number';
}

export function isAdvisorOrAdminRoDetail(
  ro: RoDetailDto,
): ro is AdminRoDetailDto | AdvisorRoDetailDto {
  return 'lineItems' in ro && Array.isArray(ro.lineItems);
}

export function isWarehouseRoDetail(ro: RoDetailDto): ro is WarehouseRoDetailDto {
  return 'parts' in ro && Array.isArray(ro.parts);
}

export function isTechnicianRoDetail(ro: RoDetailDto): ro is TechnicianRoDetailDto {
  return 'laborTasks' in ro && Array.isArray(ro.laborTasks);
}

export function hasAdminLineCosts(
  item: AdvisorRoLineItemDto | AdminRoLineItemDto,
): item is AdminRoLineItemDto {
  return 'unitCostSnapshot' in item && typeof item.unitCostSnapshot === 'number';
}

// -----------------------------------------------------------------------------
// Repair Order Commands & Responses
// -----------------------------------------------------------------------------

export interface CreateRepairOrderCommand {
  vehicleId: string;
  intakeOdo: number;
  fuelLevelPercent: number;
  customerSymptoms: string;
  exteriorConditionNote?: string | null;
  personalBelongingsNote?: string | null;
  isMeterResetOverride: boolean;
}

export interface PresignRoMediaUploadRequest {
  category: RoMediaTargetCategory;
  slot: IntakeMediaSlot;
  roLineItemId?: string | null;
  mediaType: 'Image' | 'Video';
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
}

export interface PresignRoMediaUploadResponseDto {
  objectKey: string;
  uploadUrl: string;
  contentType: string;
  expiresAt: string;
}

export interface ConfirmRoMediaUploadRequest {
  category: RoMediaTargetCategory;
  slot: IntakeMediaSlot;
  roLineItemId?: string | null;
  mediaType: 'Image' | 'Video';
  objectKey: string;
  contentType: string;
  fileSizeBytes: number;
  caption?: string | null;
}

export interface ConfirmedRoMediaDto {
  id: string;
  repairOrderId: string;
  category: RoMediaTargetCategory;
  slot: IntakeMediaSlot;
  roLineItemId: string | null;
  mediaType: 'Image' | 'Video';
  objectKey: string;
  url: string | null;
  contentType: string;
  fileSizeBytes: number;
  caption: string | null;
  uploadedAt: string;
}

export interface QuoteLineItemInput {
  lineItemType: LineItemType;
  dviRiskLevel: DviRiskLevel;
  isMandatory: boolean;
  isWarrantyRework: boolean;
  partId?: string | null;
  supplierId?: string | null;
  technicianId?: string | null;
  itemCode?: string | null;
  itemName: string;
  dviFindingNote?: string | null;
  unit: string;
  quantity: number;
  estimatedUnitCost?: number | null;
  unitPrice?: number | null;
  discountPercent: number;
  vatRate?: number | null;
  commissionPercent?: number | null;
  warrantyMonths?: number | null;
  warrantyKm?: number | null;
}

export interface SaveQuoteDraftRequest {
  diagnosticSummary?: string | null;
  orderDiscountPercent: number;
  items: QuoteLineItemInput[];
}

export interface ApproveDiscountOverrideRequest {
  reason?: string | null;
}

export interface SendQuoteResponseDto {
  repairOrderId: string;
  roNumber: string;
  quoteRevisionId: string;
  revisionNumber: number;
  isSupplemental: boolean;
  status: RepairOrderStatus;
  kanbanStage: KanbanStage;
  rawToken: string;
  magicLinkPath: string;
  sentAt: string;
  expiresAt: string;
  grandTotalAmount: number;
  effectiveDiscountPercent: number;
}

export interface CreateSupplementalQuoteRequest {
  items: QuoteLineItemInput[];
}

export interface ApproveByAdvisorRequest {
  advisorNote?: string | null;
  quoteRevisionId?: string | null;
  selectedLineItemIds?: string[] | null;
  declineAll: boolean;
}

export interface AssignBayAndStartRequest {
  serviceBayId: string;
}

export interface QcReviewRequest {
  passed: boolean;
  qcNote?: string | null;
  reworkLaborLineItemIds?: string[] | null;
  serviceBayId?: string | null;
}

export interface CancelRepairOrderRequest {
  cancelReason: string;
}

// -----------------------------------------------------------------------------
// Hybrid Inventory, Purchase Receipts & Immutable Stock Ledger
// -----------------------------------------------------------------------------

export interface StockLedgerDto {
  id: number;
  partId: string;
  movementType: StockMovementType;
  referenceType: StockReferenceType;
  referenceId: string;
  referenceCode: string;
  roLineItemId: string | null;
  onHandDelta: number;
  reservedDelta: number;
  onHandBalanceAfter: number;
  reservedBalanceAfter: number;
  unitCost: number;
  performedByUserId: string | null;
  performedByName: string | null;
  notes: string | null;
  createdAt: string;
}

export interface AdjustPartStockRequest {
  delta: number;
  reason: string;
}

export interface CreatePurchaseReceiptItemInput {
  partId: string;
  quantity: number;
  importUnitCost: number;
}

export interface CreatePurchaseReceiptCommand {
  supplierId: string;
  supplierInvoiceNo?: string | null;
  notes?: string | null;
  items: CreatePurchaseReceiptItemInput[];
}

export interface PurchaseReceiptItemDto {
  id: string;
  partId: string;
  sku: string;
  partName: string;
  quantity: number;
  importUnitCost: number;
  lineTotal: number;
  newOnHandQty: number;
  newWeightedAvgCost: number;
}

export interface PurchaseReceiptDto {
  id: string;
  receiptNumber: string;
  supplierId: string;
  supplierName: string;
  supplierInvoiceNo: string | null;
  totalAmount: number;
  receivedByUserId: string;
  receivedAt: string;
  notes: string | null;
  accountsPayableId: string | null;
  apNumber: string | null;
  items: PurchaseReceiptItemDto[];
}

export interface IssuePartsForRoRequest {
  lineItemIds?: string[] | null;
  notes?: string | null;
}

export interface IssuedPartLineDto {
  lineItemId: string;
  partId: string;
  sku: string;
  issuedQty: number;
  unitCostSnapshot: number;
  fulfillmentStatus: FulfillmentStatus;
}

export interface IssuePartsResultDto {
  repairOrderId: string;
  roNumber: string;
  kanbanStage: KanbanStage;
  issuedLines: IssuedPartLineDto[];
}

export interface ReceiveBuyInPartRequest {
  actualUnitCost?: number | null;
}

export interface ReceiveBuyInResultDto {
  repairOrderId: string;
  roNumber: string;
  lineItemId: string;
  itemName: string;
  supplierId: string;
  quantity: number;
  unitCostSnapshot: number;
  fulfillmentStatus: FulfillmentStatus;
  kanbanStage: KanbanStage;
  accountsPayableId: string | null;
  apNumber: string | null;
}

export interface RequestPartReturnRequest {
  reason?: string | null;
}

export interface RequestPartReturnResultDto {
  repairOrderId: string;
  roNumber: string;
  lineItemId: string;
  approvalStatus: ApprovalStatus;
  fulfillmentStatus: FulfillmentStatus;
  releasedReservedQty: number;
  kanbanStage: KanbanStage;
  grandTotalAmount: number;
}

export interface ConfirmPartReturnRequest {
  notes?: string | null;
}

export interface ConfirmPartReturnResultDto {
  repairOrderId: string;
  roNumber: string;
  lineItemId: string;
  partId: string;
  returnedQty: number;
  returnUnitCost: number;
  newOnHandQty: number;
  newWeightedAvgCost: number;
  approvalStatus: ApprovalStatus;
  fulfillmentStatus: FulfillmentStatus;
  kanbanStage: KanbanStage;
  grandTotalAmount: number;
}

// =============================================================================
// Phase 3 — DVI Customer Portal & Technician Interactive Task Actions
// =============================================================================

export interface TechnicianTaskActionResultDto {
  lineItemId: string;
  repairOrderId: string;
  roNumber: string;
  itemCode: string;
  itemName: string;
  laborTaskStatus: LaborTaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  kanbanStage: KanbanStage;
}

export interface DviQuoteLineItemDto {
  id: string;
  lineItemType: LineItemType;
  dviRiskLevel: DviRiskLevel;
  isMandatory: boolean;
  approvalStatus: ApprovalStatus;
  fulfillmentStatus: FulfillmentStatus;
  itemCode: string;
  itemName: string;
  dviFindingNote: string | null;
  unit: string;
  quantity: number;
  unitPriceSnapshot: number;
  discountPercent: number;
  discountAmount: number;
  netAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  warrantyMonths: number;
  warrantyKm: number;
  media: RoLineItemMediaDto[];
}

export interface DviRiskGroupsDto {
  red: DviQuoteLineItemDto[];
  yellow: DviQuoteLineItemDto[];
  green: DviQuoteLineItemDto[];
}

export interface DviQuoteViewDto {
  repairOrderId: string;
  roNumber: string;
  quoteRevisionId: string;
  revisionNumber: number;
  isSupplemental: boolean;
  repairOrderStatus: RepairOrderStatus;
  quoteStatus: QuoteRevisionStatus;
  isExpired: boolean;
  canRespond: boolean;
  sentAt: string | null;
  expiresAt: string | null;
  respondedAt: string | null;
  displayPlate: string;
  brand: string;
  model: string;
  modelYear: number | null;
  color: string | null;
  intakeOdo: number;
  fuelLevelPercent: number;
  customerName: string;
  maskedCustomerPhone: string;
  customerSymptoms: string;
  exteriorConditionNote: string | null;
  diagnosticSummary: string | null;
  subtotalAmount: number;
  orderDiscountPercent: number;
  orderDiscountAmount: number;
  totalDiscountAmount: number;
  vatAmount: number;
  grandTotalAmount: number;
  intakeMedia: RoIntakeMediaDto[];
  groups: DviRiskGroupsDto;
  lineItems: DviQuoteLineItemDto[];
}

export interface DviApproveRequest {
  phoneLast4: string;
  selectedLineItemIds: string[];
  customerFeedback?: string | null;
}

export interface DviApprovedLineSummaryDto {
  id: string;
  itemCode: string;
  itemName: string;
  approvalStatus: ApprovalStatus;
  fulfillmentStatus: FulfillmentStatus;
  quantity: number;
  reservedQty: number;
  totalAmount: number;
}

export interface DviApproveResponseDto {
  repairOrderId: string;
  roNumber: string;
  quoteRevisionId: string;
  revisionNumber: number;
  isSupplemental: boolean;
  repairOrderStatus: RepairOrderStatus;
  kanbanStage: KanbanStage;
  quoteStatus: QuoteRevisionStatus;
  respondedAt: string;
  isIdempotentReplay: boolean;
  grandTotalAmount: number;
  approvedLineCount: number;
  declinedLineCount: number;
  shortageLineCount: number;
  lines: DviApprovedLineSummaryDto[];
}

export interface DviDeclineRequest {
  phoneLast4: string;
  reason?: string | null;
}

export interface DviDeclineResponseDto {
  repairOrderId: string;
  roNumber: string;
  quoteRevisionId: string;
  revisionNumber: number;
  isSupplemental: boolean;
  repairOrderStatus: RepairOrderStatus;
  kanbanStage: KanbanStage;
  quoteStatus: QuoteRevisionStatus;
  respondedAt: string;
  isIdempotentReplay: boolean;
}

// =============================================================================
// Phase 4 — Finance (Split Payment, Invoices, AR/AP), Reports & Audit Logs
// =============================================================================

export type InvoiceStatus = 'Issued' | 'Voided';

export type PayerType = 'VehicleOwner' | 'InsuranceCompany' | 'CorporateAccount';

export type PaymentMethod = 'Cash' | 'BankTransfer' | 'Card' | 'ReceivableCredit';

export type DebtStatus = 'Unpaid' | 'Partial' | 'Paid';

export type PayableSourceType = 'PurchaseReceipt' | 'BuyInPart';

export type SettlementType = 'AR_Collection' | 'AP_Payment' | 'AR_ClaimWriteOff';

export type ReminderStatus = 'Pending' | 'Sent' | 'ConvertedToRO' | 'Dismissed';

export type ReminderTriggerReason = 'SixMonthCycle' | 'MileageDue';

export interface PaymentAllocationInput {
  payerType: PayerType;
  payerCustomerId?: string | null;
  paymentMethod: PaymentMethod;
  amount: number;
  transactionRef?: string | null;
}

export interface CheckoutRoRequest {
  allocations: PaymentAllocationInput[];
}

export interface PaymentAllocationDto {
  id: string;
  payerType: PayerType;
  payerCustomerId: string;
  payerCustomerName: string;
  paymentMethod: PaymentMethod;
  amount: number;
  transactionRef: string | null;
  receivableId: string | null;
  arNumber: string | null;
  paidAt: string;
}

export interface AdvisorInvoiceDto {
  id: string;
  invoiceNumber: string;
  repairOrderId: string;
  roNumber: string;
  customerId: string;
  customerName: string;
  displayPlate: string;
  status: InvoiceStatus;
  subtotalExclVat: number;
  discountTotal: number;
  netRevenueExclVat: number;
  vatTotal: number;
  grandTotalInclVat: number;
  claimAdjustmentAmount: number;
  issuedByUserId: string;
  issuedByName: string;
  issuedAt: string;
  voidedByAdminId: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  paymentAllocations: PaymentAllocationDto[];
}

export interface AdminInvoiceDto extends AdvisorInvoiceDto {
  stockPartsCostTotal: number;
  buyInPartsCostTotal: number;
  technicianCommissionTotal: number;
  netProfitSnapshot: number;
}

export type InvoiceDto = AdminInvoiceDto | AdvisorInvoiceDto;

export function isAdminInvoice(inv: InvoiceDto): inv is AdminInvoiceDto {
  return 'netProfitSnapshot' in inv && typeof inv.netProfitSnapshot === 'number';
}

export interface VoidInvoiceRequest {
  reason: string;
}

export interface AccountsReceivableDto {
  id: string;
  arNumber: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerType: CustomerType;
  repairOrderId: string;
  roNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  originalAmount: number;
  paidAmount: number;
  writeOffAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: DebtStatus;
  isOverdue: boolean;
  daysOverdue: number;
  createdAt: string;
}

export interface DebtPaymentRequest {
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNo?: string | null;
  notes?: string | null;
}

export interface ReceivableSettlementResultDto {
  settlementId: string;
  settlementType: SettlementType;
  receivableId: string;
  arNumber: string;
  settledAmount: number;
  paidAmount: number;
  writeOffAmount: number;
  remainingAmount: number;
  status: DebtStatus;
  customerCurrentReceivableBalance: number;
  processedAt: string;
}

export interface WriteOffReceivableRequest {
  amount: number;
  reason: string;
  referenceNo?: string | null;
}

export interface WriteOffReceivableResultDto {
  settlementId: string;
  receivableId: string;
  arNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  writeOffAmountAdded: number;
  receivableRemainingAmount: number;
  receivableStatus: DebtStatus;
  customerCurrentReceivableBalance: number;
  invoiceClaimAdjustmentAmount: number;
  invoiceNetProfitSnapshot: number;
  reason: string;
  processedAt: string;
}

export interface AccountsPayableDto {
  id: string;
  apNumber: string;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  sourceType: PayableSourceType;
  purchaseReceiptId: string | null;
  purchaseReceiptNumber: string | null;
  repairOrderId: string | null;
  roNumber: string | null;
  roLineItemId: string | null;
  originalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: DebtStatus;
  isOverdue: boolean;
  daysOverdue: number;
  createdAt: string;
}

export interface PayableSettlementResultDto {
  settlementId: string;
  payableId: string;
  apNumber: string;
  settledAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: DebtStatus;
  supplierCurrentPayableBalance: number;
  processedAt: string;
}

export interface DashboardSummaryDto {
  fromDate: string;
  toDate: string;
  issuedInvoiceCount: number;
  grossBilledInclVat: number;
  actualNetRevenueExclVat: number;
  vatCollectedTotal: number;
  claimAdjustmentTotal: number;
  stockPartsCostTotal: number;
  buyInPartsCostTotal: number;
  technicianCommissionTotal: number;
  netProfitTotal: number;
  netProfitMarginPercent: number;
}

export interface RevenueProfitPointDto {
  periodKey: string;
  invoiceCount: number;
  actualNetRevenueExclVat: number;
  netProfitTotal: number;
  vatCollectedTotal: number;
}

export interface TechnicianPerformanceDto {
  technicianId: string;
  technicianName: string;
  specialty: string | null;
  completedTaskCount: number;
  warrantyReworkCount: number;
  laborRevenueExclVat: number;
  commissionEarnedTotal: number;
}

export interface LowStockPartDto {
  partId: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  shelfLocation: string | null;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  minStock: number;
}

export interface DebtAgingSummaryDto {
  openCount: number;
  totalRemainingAmount: number;
  overdueCount: number;
  overdueRemainingAmount: number;
}

export interface OverdueReceivableItemDto {
  id: string;
  arNumber: string;
  customerName: string;
  customerType: CustomerType;
  roNumber: string;
  remainingAmount: number;
  dueDate: string;
  daysOverdue: number;
}

export interface OverduePayableItemDto {
  id: string;
  apNumber: string;
  supplierName: string;
  sourceType: PayableSourceType;
  remainingAmount: number;
  dueDate: string;
  daysOverdue: number;
}

export interface ExecutiveDashboardDto {
  summary: DashboardSummaryDto;
  revenueProfitSeries: RevenueProfitPointDto[];
  technicianPerformance: TechnicianPerformanceDto[];
  lowStockParts: LowStockPartDto[];
  receivablesSummary: DebtAgingSummaryDto;
  payablesSummary: DebtAgingSummaryDto;
  overdueReceivables: OverdueReceivableItemDto[];
  overduePayables: OverduePayableItemDto[];
}

export interface MaintenanceReminderDto {
  id: string;
  vehicleId: string;
  displayPlate: string;
  vehicleBrandModel: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  lastRepairOrderId: string;
  lastRoNumber: string;
  lastServicePaidAt: string | null;
  triggerReason: ReminderTriggerReason;
  dueDate: string;
  status: ReminderStatus;
  createdAt: string;
  sentAt: string | null;
}

export interface UpdateMaintenanceReminderStatusRequest {
  status: ReminderStatus;
}

export interface AuditLogDto {
  id: number;
  userId: string | null;
  actorName: string;
  actorRole: string;
  ipAddress: string | null;
  action: string;
  entityName: string;
  entityId: string;
  oldValues: string | null;
  newValues: string | null;
  reason: string | null;
  createdAt: string;
}
