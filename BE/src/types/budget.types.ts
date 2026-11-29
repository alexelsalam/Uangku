export interface BudgetItemDTO {
  id: string;
  nama: string;
  harga: number;
  lama: number;
  createdAt: string;
}

export interface BudgetCategoryDTO {
  id: string;
  nama: string;
  items: BudgetItemDTO[];
  allocatedTotal: number;
  spentTotal: number;
  remaining: number;
}

export interface CategoryPayload {
  nama: string;
}

export interface ItemPayload {
  nama: string;
  harga: number;
  lama: number;
}
