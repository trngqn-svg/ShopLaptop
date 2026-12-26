export const LOW_STOCK = 5

export const isLowStock = (stock: number) => stock > 0 && stock <= LOW_STOCK
