export interface BudgetItemDTO {
  id: string;
  nama: string;
  harga: number;
  lama: number;
}

export interface BudgetCategoryDTO {
  id: string;
  nama: string;
  items: BudgetItemDTO[];
}

export interface CategoryPayload {
  nama: string;
}

export interface ItemPayload {
  nama: string;
  harga: number;
  lama: number;
}
